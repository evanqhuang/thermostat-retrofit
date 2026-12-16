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
           (calls ? call >= low_f+1 && call <= high_f-2 : !call) &&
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
  int rate = unknown, average = unknown, slope = unknown;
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

  // A faster-than-usual rise may carry more heat beyond release.
  // Cooling and time to the next start only affect when to call for heat.
  int lead(int residual, bool rising) const {
    const bool learned = rates && (*rates)[2]>=3;
    const int typical = learned ? std::clamp<int>((*rates)[0],0,400) : 0;
    const int extra = learned && rising ? std::clamp((rate-typical)/4,0,30) : 0;
    return std::clamp(residual+extra,0,200);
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
  // Keep a larger margin at the upper end where this fork has slipped before.
  static constexpr int release_f = low_f, maximum = high_f-2;
  static int bucket(int room) { return (room+50)/100; }
  static HeatDials lookup(const HeatMap &map, int room) {
    return HeatDials::read(map, bucket(room));
  }
  static int request_f(const HeatMap &map, int goal, int room) {
    if (goal <= 61) return release_f;  // These targets only lower the dial.
    const int deficit = std::clamp((goal*100 - room + 49)/100, 0, 3);
    const int base = std::min(maximum, goal + 5 + deficit);
    const auto row = lookup(map, room);
    // A successful retry may raise the next starting request at this room
    // temperature, but a different schedule target still bounds its influence.
    return std::clamp<int>(row.call, base, std::min(maximum, base+2));
  }
  static int count(const HeatProfile &p) {
    return p[0] >= 0 && p[0] <= 200 && p[1] >= 1 && p[1] <= 99 ? p[1] : 0;
  }
  static int lead10(const HeatProfile &p) { return count(p) ? (p[0]+5)/10 : 0; }
  static int start_gap(const HeatProfile &p) {
    // Leave room for the observed rise after the shortest calls.
    return std::clamp(lead10(p)*5+10,50,100);
  }
  std::string report(const HeatProfile &p, const HeatMap &map, int goal) const {
    const int start = goal*100-start_gap(p);
    const int room = latest_ ? std::min(latest_, start) : start;
    const int on = requesting_ ? dial_ : request_f(map, goal, room);
    return std::to_string(in_range(goal) ? on : 0) + "," +
           std::to_string(in_range(goal) ? release_f : 0) + "," +
           std::to_string(lead10(p)) + "," + std::to_string(count(p));
  }

  static constexpr uint32_t spacing = 900000, recovery = 300000, startup = 30000;
  // Restore timers only. A historical request must never start a new one.
  void restore_wait(uint32_t now, uint32_t start_age, uint32_t end_age) {
    if (!lockout_ && start_age < spacing) {
      started_ = now-start_age;
      lockout_ = true;
    }
    if (!cooldown_ && end_age < recovery) {
      released_ = now-end_age;
      cooldown_ = true;
    }
  }
  uint32_t wait_seconds(uint32_t now) const {
    auto left = [now](bool active, uint32_t since, uint32_t duration) {
      return active && now-since < duration ? duration-(now-since) : 0u;
    };
    return (std::max({left(lockout_,started_,spacing),left(cooldown_,released_,recovery),
                      left(arming_,armed_at_,startup)})+999)/1000;
  }
  // At most one request intersects the past five minutes. Store the older
  // and newer ages in 20-second bins, so short requests survive downsampling.
  uint8_t interval(uint32_t now) const {
    if (!has_call_ || (!requesting_ && !cooldown_)) return 5;
    const uint32_t end = requesting_ ? 0 : (now-released_)/20000;
    if (end >= 15) return 5;
    const auto start = std::clamp<uint32_t>((now-started_)/20000+1,end+1,15);
    return uint8_t(start*16+end);
  }
  int cutoff(int goal, const HeatProfile &p) const {
    return goal*100 - (requesting_ ? lead_ : lead10(p)*10);
  }
  const char *status() const { return status_; }
  bool returning(int pos, int dest) const { return dest < pos && dest == release_step_; }
  void discard_observation() { clean_ = false; }
  void reset_learning(HeatProfile &p, HeatMap &map) {
    map = {};
    p[0] = p[1] = 0;
    clean_ = false;
  }
  void restart(uint32_t now) {
    // Retain request spacing even if Auto is toggled during a cycle.
    has_call_ = false;
    arming_ = startup_samples_ = true;
    armed_at_ = now;
    requesting_ = clean_ = interrupted_ = false;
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
                            int fast, int mean, bool ready, const char *blocked, HeatTrend trend = {}) {
    release_step_ = -1;
    if (p[2] < 0) {
      status_ = p[2] == no_response ? "heat_no_response" : "heat_fault";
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
    if (lockout_ && now - started_ >= spacing) lockout_ = false;
    if (cooldown_ && now - released_ >= recovery) cooldown_ = false;
    if (goal != cycle_goal_) clean_ = false;
    if (ready) latest_ = fast;
    const int target = goal*100;
    if (requesting_) {
      if (pos != expected_ || !ready)
        return release(p, pos, span, now, fault);
      const uint32_t elapsed=now-attempt_;
      if (fast < baseline_+15) response_seconds_=0;
      else if (!response_seconds_) response_seconds_=int(elapsed/1000);
      const bool rising=elapsed>=15000u && fast>=baseline_+20 && fast>mean;
      lead_=release_lead(p,trend,target,rising);
      if (fast >= cutoff(goal,p) || goal <= 61) {
        warm_rate_ = (fast-baseline_)*60000LL/std::max<uint32_t>(1,now-attempt_);
        clean_ = clean_ && fast - baseline_ >= 20 && now - attempt_ >= 15000u;
        at_release_ = peak_ = fast;
        return release(p, pos, span, now, 0);
      }
      // Hold each request steady so noise or a changing error can't ratchet
      // the dial. A target change invalidates evidence and cannot extend time.
      status_ = "heat_request";
      if (now - started_ >= 30*minute)
        return release(p, pos, span, now, no_response);
      if (goal != cycle_goal_) {
        // End the old call before starting a different one. Never raise the
        // lever during a release, even for an upward schedule change.
        return release(p, pos, span, now, 0);
      }
      if (now - attempt_ >= 12*minute && fast - baseline_ < 30) {
        const int next = std::min(maximum, dial_+2);
        if (retried_ || next <= dial_ || now - started_ > 18*minute ||
            position_for(next, span) <= pos)
          return release(p, pos, span, now, no_response);
        retried_ = true;
        dial_ = next;
        baseline_ = fast;
        response_seconds_ = 0;
        attempt_ = now;
        expected_ = position_for(dial_, span);
        return expected_;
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
          trend.learn_delay(response_seconds_);
          trend.learn(warm_rate_, (peak_-mean)/5);
          learn(p, peak_ - at_release_);
          learn_dials(map, mean);
          clean_ = false;
        } else {
          status_ = "heat_coast";
          return {};
        }
      }
    }
    const int on = request_f(map, goal, fast);
    const int up = position_for(on, span);
    const int down = position_for(release_f, span);
    // Require a sustained deficit and a current low reading. A rapid
    // cooling trend can advance the call by at most a quarter degree.
    const int average = trend.average==HeatTrend::unknown ? mean : trend.average;
    const bool cold = up > down && average <= target-30 && mean <= target-25 &&
                      fast <= mean+10 && trend.forecast(fast,mean) <= target-start_gap(p);
    if (cold && !lockout_ && !cooldown_) {
      p[2] = release_f;
      response_seconds_ = 0;
      requesting_ = lockout_ = has_call_ = true;
      clean_ = pos < up;
      retried_ = false;
      cycle_goal_ = goal;
      expected_ = up;
      dial_ = on;
      baseline_ = fast;
      started_ = attempt_ = now;
      lead_=release_lead(p,trend,target,false);
      status_ = "heat_request";
      if (pos != up) return up;
      return {};
    }
    status_ = cold ? "heat_lockout" : goal <= 61 ? "heat_range" : "heat_hold";
    // A goal increase during lockout must not raise the lever until a call.
    if (pos > down) {
      has_call_ = false;
      status_ = "heat_release";
      released_ = now;
      cooldown_ = true;
      return park(pos, down);
    }
    return {};
  }

 private:
  static constexpr uint32_t minute = 60000;
  static constexpr int fault = -2, no_response = -1;
  int release_lead(const HeatProfile &p, const HeatTrend &trend, int target, bool rising) const {
    // A new call may start closer to target than the expected residual rise.
    // Require a measurable response, but always release at the room target.
    return std::min(std::max(0,target-baseline_-20),
                    trend.lead(lead10(p)*10,rising));
  }
  void learn_dials(HeatMap &map, int mean) const {
    // Only the final successful attempt gets credit. No data is committed
    // until we have a complete uninterrupted observation after release.
    if (in_range(bucket(baseline_))) {
      auto row = lookup(map, baseline_);
      row.call = dial_;
      row.calls = std::min(row.calls+1, 99);
      row.write(map, bucket(baseline_));
    }
    if (!in_range(bucket(at_release_))) return;
    auto row = lookup(map, at_release_);
    // Keep the old fifth byte for compatibility with stored observations.
    if (mean <= third_minute_+10 &&
        (mean <= cycle_goal_*100+50 || peak_-mean >= 15)) {
      row.release = release_f;
      row.releases = std::min(row.releases+1, 99);
    }
    row.write(map, bucket(at_release_));
  }
  static void learn(HeatProfile &p, int residual) {
    // Smooth real post-release rise. Limit any single update to 0.3 F.
    const int n = count(p), weight = std::min(n, 3);
    const int old = n ? p[0] : 0;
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
    cooldown_ = true;
    released_ = now;
    p[2] = reason;
    status_ = reason == no_response ? "heat_no_response" : reason ? "heat_fault" : "heat_release";
    expected_ = position_for(release_f, span);
    if (reason || pos <= expected_) clean_ = false;
    return park(pos, expected_);
  }
  bool has_call_ = false;
  int lead_ = 0, warm_rate_ = 0, response_seconds_ = 0;
  int latest_ = 0, dial_ = 0, third_minute_ = 0;
  bool retried_ = false;
  uint32_t attempt_ = 0, started_ = 0, released_ = 0, armed_at_ = 0;
  int cycle_goal_ = 0, expected_ = 0, release_step_ = -1;
  int baseline_ = 0, at_release_ = 0, peak_ = 0;
  bool requesting_ = false, clean_ = false, interrupted_ = false;
  bool cooldown_ = false, lockout_ = false, arming_ = true, startup_samples_ = false;
  const char *status_ = "settling";
};

}  // namespace thermostat
