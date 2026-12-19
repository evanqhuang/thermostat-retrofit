#pragma once

#include "daily_schedule.h"
#include <array>
#include <string>

namespace thermostat {

// Separate from the original Heat/Cool trim table. Hundredths of a degree,
// number of clean observations, and either zero, the fallback release dial
// during an outstanding request, or a negative latched fault.
using HeatProfile = std::array<int16_t, 3>;

// A separate restoring global keeps the existing profile and seven-day log
// binary compatible. Each row describes the ROOM at the time of a command.
using HeatMap = std::array<std::array<uint8_t, 5>, high_f-low_f+1>;
static_assert(sizeof(HeatMap) == 125);
struct HeatDials {
  uint8_t call = 0, calls = 0, release = 0, releases = 0, extra_drop = 0;
  static HeatDials read(const HeatMap &map, int f) {
    if (!in_range(f)) return {};
    const auto &r = map[f-low_f];
    HeatDials value{r[0],r[1],r[2],r[3],r[4]};
    return value.valid() ? value : HeatDials{};
  }
  void write(HeatMap &map, int f) const {
    if (in_range(f) && valid())
      map[f-low_f] = {call, calls, release, releases, extra_drop};
  }
  bool valid() const {
    return calls <= 99 && releases <= 99 && extra_drop <= 2 &&
           (calls ? call >= low_f+1 && call <= high_f : !call) &&
           (releases ? release >= low_f && release <= high_f-1 : !release);
  }
};

inline std::string heat_map_report(const HeatMap &map) {
  std::string text = "v1";
  for (int f=low_f; f<=high_f; ++f) {
    const auto row = HeatDials::read(map, f);
    if (!row.calls && !row.releases) continue;
    text += ";" + std::to_string(f) + "," + std::to_string(row.call) + "," +
            std::to_string(row.calls) + "," + std::to_string(row.release) + "," +
            std::to_string(row.releases);
  }
  return text;
}

// Hundredths F per minute. Keep rate history separate from the existing NVS keys.
using HeatRates = std::array<int16_t, 3>;  // warming, cooling magnitude, observations
// Seconds until a sustained warming response, then number of observations.
// Use a separate preference so existing rate and heat records retain their size.
using HeatResponse = std::array<int16_t, 2>;
struct HeatTrend {
  static constexpr int unknown = -10000;
  int rate = unknown, slope = unknown;
  bool warming = false;
  HeatRates *rates = nullptr;
  HeatResponse *response = nullptr;

  int observations() const {
    return response && (*response)[0]>=10 && (*response)[0]<=180 &&
           (*response)[1]>0 && (*response)[1]<=99 ? (*response)[1] : 0;
  }
  int delay() const { return observations() ? (*response)[0] : 30; }
  void learn_delay(int seconds) const {
    if (!response || seconds<=0 || seconds>180) return;
    const int n=observations(), weight=std::min(n,4);
    (*response)[0]=(weight*delay()+std::max(10,seconds)+weight/2)/(weight+1);
    (*response)[1]=std::min(99,n+1);
  }

  // Only project a fall confirmed by the current minute and the full
  // three-minute window. Bound the forecast to 0.25 F below the fast signal.
  int forecast(int fast, int mean) const {
    if (fast>=mean || rate==unknown || slope==unknown || rate>=0 || slope>=0) return fast;
    int drop=std::min(-rate,-slope);
    if (rates && (*rates)[2]>=3) drop=(2*drop+std::clamp<int>((*rates)[1],0,drop*2))/3;
    return fast-std::min(25,drop*delay()/60);
  }

  void learn(int warm, int cool) const {
    if (!rates || warm <= 0 || warm > 400 || cool < -15 || cool > 200) return;
    auto &r = *rates;
    // Bound surprises before blending. A single unusual cycle cannot dominate.
    const int weight = std::min<int>(r[2], 7);
    for (int i=0;i<2;++i) {
      const int value = i ? std::max(0,cool) : warm;
      const int limit = i ? 30 : 75;
      const int change = weight ? std::clamp(value-r[i],-limit,limit) : value-r[i];
      r[i] += change/(weight+1);
    }
    r[2] = std::min<int>(99,r[2]+1);
  }
};

class HeatCycle {
 public:
  // Degrees F for the dial, hundredths F for the averaged room measurements.
  static constexpr int release_f = low_f, maximum = high_f;
  // On upgrade, retire only the old no-warming latch at the calibrated low stop.
  // Preserve interrupted requests, mechanical faults and all learned values.
  static void migrate_profile(HeatProfile &p, int pos, int span) {
    constexpr int legacy_no_warming = -1;
    if (span > 0 && pos == 0 && p[2] == legacy_no_warming) p[2] = 0;
  }
  static int bucket(int room) { return (room+50)/100; }
  static HeatDials lookup(const HeatMap &map, int room) {
    return HeatDials::read(map, bucket(room));
  }
  static int request_f(const HeatMap &map, int goal, int room, int wall_delta = 0) {
    if (goal <= 61) return release_f;  // These targets only lower the dial.
    const int deficit = std::clamp((goal*100 - room + 49)/100, 0, 3);
    const int base = std::min(maximum, goal + 5 + deficit);
    const auto row = lookup(map, room + wall_delta);
    // A learned request can add up to two degrees within calibrated travel.
    return std::clamp<int>(row.call, base, std::min(maximum, base+2));
  }
  static int count(const HeatProfile &p) {
    return p[0] >= 0 && p[0] <= 200 && p[1] >= 1 && p[1] <= 99 ? p[1] : 0;
  }
  static int lead10(const HeatProfile &p) { return count(p) ? (p[0]+5)/10 : 0; }
  struct Rise { int tenths, samples; };
  Rise rise(const HeatProfile &p) const {
    if (window_open_) return {(window_rise_[0]+5)/10, count(window_rise_)};
    return {lead10(p),count(p)};
  }
  // Historical rise and predicted temperature are for display only.
  static constexpr int half_band = 50;  // hundredths of a degree F
  static constexpr int restart_at(int goal) { return goal*100 - half_band; }
  static constexpr int cutoff(int goal) {
    return goal <= 61 ? goal*100 : std::min(high_f*100, goal*100 + half_band);
  }
  std::string report(const HeatProfile &p, const HeatMap &map, int goal) const {
    const int start = restart_at(goal);
    const int room = latest_ ? std::min(latest_, start) : start;
    const int on = requesting_ ? dial_ : request_f(map, goal, room, wall_delta_);
    return std::to_string(in_range(goal) ? on : 0) + "," +
           std::to_string(in_range(goal) ? release_f : 0) + "," +
           std::to_string(rise(p).tenths) + "," + std::to_string(rise(p).samples);
  }

  static constexpr uint32_t startup = 30000;
  uint32_t wait_seconds(uint32_t now) const {
    const uint32_t elapsed = now - armed_at_;
    return arming_ && elapsed < startup ? (startup-elapsed+999)/1000 : 0;
  }
  // The historical row has room for the most recent request in 20-second bins.
  uint8_t interval(uint32_t now) const {
    if (!has_call_) return 5;
    const uint32_t end = requesting_ ? 0 : (now-released_)/20000;
    if (end >= 15) return 5;
    const auto start = std::clamp<uint32_t>((now-started_)/20000+1,end+1,15);
    return uint8_t(start*16+end);
  }
  const char *status() const { return status_; }
  bool can_start_window(const HeatProfile &p, int goal) const {
    if (!in_range(goal) || interrupted_) return false;
    // A restored marker without a live request still has to park on boot.
    const std::string_view state(status_);
    if (requesting_) return state == "heat_request" && p[2] == release_f;
    return !p[2] && (state == "heat_hold" || state == "heat_coast" ||
                     (state == "heat_range" && goal <= 61));
  }
  bool returning(int pos, int dest) const { return dest < pos && dest == release_step_; }
  void discard_observation() { clean_ = false; }
  void reset_learning(HeatProfile &p, HeatMap &map) {
    map = {};
    p[0] = p[1] = 0;
    clean_ = false;
  }
  void restart(uint32_t now) {
    has_call_ = false;
    arming_ = startup_samples_ = true;
    armed_at_ = now;
    requesting_ = clean_ = interrupted_ = window_open_ = false;
    release_step_ = -1;
    status_ = "settling";
  }
  // A broken stream must refill the whole window before another request.
  bool samples_ready(int count, uint32_t elapsed) {
    if (count == 60 && elapsed >= minute) startup_samples_ = false;
    return startup_samples_ ? count >= 30 && elapsed >= 29000u
                            : count == 60 && elapsed >= minute;
  }
  void interrupt() {
    // Clock sync and the first ADC sample may still be pending on boot.
    if (!arming_) startup_samples_ = false;
    clean_ = false;
    if (requesting_) interrupted_ = true;
  }

  // Temperatures in hundredths F, from the last 15 and up to 60 fresh ADC readings.
  // Only called while idle and with trusted rack coordinates. A missing reading
  // can cancel a request but must never be used to start one.
  std::optional<int> decide(HeatProfile &p, HeatMap &map, int goal, int pos, int span, uint32_t now,
                            int fast, int mean, bool ready, const char *blocked, HeatTrend trend = {},
                            bool window_open = false, int offset_tenths = 0) {
    release_step_ = -1;
    wall_delta_ = -10 * offset_tenths;
    // Compare physical warming in wall units, including across offset changes.
    const int wall = fast + wall_delta_;
    // Keep one request marker and one fault path. Only the
    // rise history is separate. Never learn across a switch in either direction.
    const bool switched = window_open != window_open_;
    if (switched) {
      clean_ = false;
      window_open_ = window_open;
      if (window_open) window_rise_ = {window_seed,0,0};
    }
    if (p[2] < 0) {
      status_ = "heat_fault";
      return {};
    }
    if (blocked) interrupt();
    if (interrupted_ || (p[2] && !requesting_)) {
      // Includes an interrupted request found on reboot. Only move down.
      return release(p, pos, span, now, fault);
    }
    if (blocked) {
      status_ = blocked;
      return {};
    }
    if (arming_ && now - armed_at_ >= startup) arming_ = false;
    if (!requesting_ && now - released_ >= 5*minute) has_call_ = false;
    if (goal != cycle_goal_) clean_ = false;
    if (ready) latest_ = fast;
    const int target = cutoff(goal);
    if (requesting_) {
      if (pos != expected_ || !ready)
        return release(p, pos, span, now, fault);
      const uint32_t elapsed=now-started_;
      if (wall < baseline_wall_+15) response_seconds_=0;
      else if (!response_seconds_) response_seconds_=int(elapsed/1000);
      if (fast >= target || goal <= 61) {
        warm_rate_ = (wall-baseline_wall_)*60000LL/std::max<uint32_t>(1,elapsed);
        clean_ = clean_ && wall - baseline_wall_ >= 20 && elapsed >= 15000u;
        at_release_ = peak_ = fast;
        return release(p, pos, span, now, 0);
      }
      status_ = "heat_request";
      if (goal != cycle_goal_ && !window_open_) {
        // Schedule events clear the window session and end the old call.
        return release(p, pos, span, now, 0);
      }
      if (goal != cycle_goal_) {
        // A manual edit with Window Open keeps this call. Only raise the
        // dial if the new target needs more heat.
        const int next = request_f(map, goal, fast, wall_delta_);
        cycle_goal_ = goal;
        if (next > dial_) {
          dial_ = next;
          expected_ = position_for(dial_, span);
          return expected_;
        }
      }
      return {};
    }
    if (arming_ || !ready) {
      status_ = "settling";
      return {};
    }
    if (clean_) {
      if (pos != expected_) {
        clean_ = false;
      } else {
        peak_ = std::max(peak_, fast);
        if (now - released_ <= 3*minute) third_minute_ = mean;
        if (now - released_ >= 5*minute) {
          if (window_open_) {
            learn(window_rise_, peak_ - at_release_, window_seed);
          } else {
            trend.learn_delay(response_seconds_);
            trend.learn(warm_rate_, (peak_-mean)/5);
            learn(p, peak_ - at_release_);
            learn_dials(map, mean);
          }
          clean_ = false;
        }
      }
    }
    const int on = request_f(map, goal, fast, wall_delta_);
    const int up = position_for(on, span);
    const int down = position_for(release_f, span);
    // The restart threshold uses the latest 15 readings.
    const bool cold = up > down && fast <= restart_at(goal) && !trend.warming;
    // Observing residual heat never delays a new call. Starting one discards
    // any incomplete observation before recording the new baseline.
    if (cold) {
      p[2] = release_f;
      response_seconds_ = 0;
      requesting_ = has_call_ = true;
      clean_ = pos < up;
      cycle_goal_ = goal;
      expected_ = up;
      dial_ = on;
      baseline_wall_ = wall;
      started_ = now;
      status_ = "heat_request";
      if (pos != up) return up;
      return {};
    }
    status_ = clean_ ? "heat_coast" : goal <= 61 ? "heat_range" : "heat_hold";
    if (pos > down) {
      has_call_ = false;
      status_ = "heat_release";
      return park(pos, down);
    }
    return {};
  }

 private:
  static constexpr uint32_t minute = 60000;
  static constexpr int fault = -2;
  void learn_dials(HeatMap &map, int mean) const {
    // Commit only after a complete uninterrupted observation after release.
    const int start_wall = baseline_wall_;
    const int end_wall = at_release_ + wall_delta_;
    if (in_range(bucket(start_wall))) {
      auto row = lookup(map, start_wall);
      row.call = dial_;
      row.calls = std::min(row.calls+1, 99);
      row.write(map, bucket(start_wall));
    }
    if (!in_range(bucket(end_wall))) return;
    auto row = lookup(map, end_wall);
    // Keep the old fifth byte for compatibility with stored observations.
    if (mean <= third_minute_+10 &&
        (mean <= cycle_goal_*100+50 || peak_-mean >= 15)) {
      row.release = release_f;
      row.releases = std::min(row.releases+1, 99);
    }
    row.write(map, bucket(end_wall));
  }
  static void learn(HeatProfile &p, int residual, int seed = 0) {
    // Smooth real post-release rise. Limit any single update to 0.3 F.
    const int n = count(p), weight = std::min(n, 3);
    const int old = n ? p[0] : seed;
    const int next = (weight*old + std::clamp(residual, 0, 200) + weight/2) / (weight+1);
    p[0] = std::clamp(next, old-30, old+30);
    p[1] = std::min(n+1, 99);
  }
  std::optional<int> park(int pos, int dest) {
    if (dest >= pos) return {};
    release_step_ = dest;
    return dest;
  }
  std::optional<int> release(HeatProfile &p, int pos, int span, uint32_t now, int reason) {
    requesting_ = interrupted_ = false;
    released_ = now;
    p[2] = reason;
    status_ = reason ? "heat_fault" : "heat_release";
    expected_ = position_for(release_f, span);
    if (reason || pos <= expected_) clean_ = false;
    return park(pos, expected_);
  }
  // The first open-window trace rose about half a degree on the filtered
  // probe after release. This starting estimate counts as zero observations.
  static constexpr int window_seed = 50;
  HeatProfile window_rise_{window_seed,0,0};
  bool window_open_ = false;
  // Dial history is indexed by the original wall reading, in hundredths F.
  int wall_delta_ = 0;
  bool has_call_ = false;
  int warm_rate_ = 0, response_seconds_ = 0;
  int latest_ = 0, dial_ = 0, third_minute_ = 0;
  uint32_t started_ = 0, released_ = 0, armed_at_ = 0;
  int cycle_goal_ = 0, expected_ = 0, release_step_ = -1;
  int baseline_wall_ = 0, at_release_ = 0, peak_ = 0;
  bool requesting_ = false, clean_ = false, interrupted_ = false;
  bool arming_ = true, startup_samples_ = false;
  const char *status_ = "settling";
};

}  // namespace thermostat
