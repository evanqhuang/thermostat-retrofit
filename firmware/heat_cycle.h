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
           (releases ? release >= low_f+1 && release <= high_f-1 : !release);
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

class HeatCycle {
 public:
  // Degrees F for the dial, hundredths F for the averaged room measurements.
  // Keep a larger margin at the upper end where this fork has slipped before.
  static constexpr int minimum = low_f+1, maximum = high_f-2;
  static int bucket(int room) { return (room+50)/100; }
  static HeatDials lookup(const HeatMap &map, int room) {
    return HeatDials::read(map, bucket(room));
  }
  static int request_f(const HeatMap &map, int goal, int room) {
    if (goal <= 61) return minimum;  // No verified lower release setting.
    const int deficit = std::clamp((goal*100 - room + 49)/100, 0, 3);
    const int base = std::min(maximum, goal + 5 + deficit);
    const auto row = lookup(map, room);
    // A successful retry may raise the next starting request at this room
    // temperature, but a different schedule target still bounds its influence.
    return std::clamp<int>(row.call, base, std::min(maximum, base+2));
  }
  // Historical observations must never override the tested release dial.
  static constexpr int release_f = minimum;
  static int count(const HeatProfile &p) {
    return p[0] >= 0 && p[0] <= 100 && p[1] >= 1 && p[1] <= 99 ? p[1] : 0;
  }
  static int lead10(const HeatProfile &p) { return count(p) ? (p[0]+5)/10 : 0; }
  std::string report(const HeatProfile &p, const HeatMap &map, int goal) const {
    const int cutoff = goal*100 - lead10(p)*10;
    const int start = std::min(goal*100-50, cutoff-30);
    const int room = latest_ ? std::min(latest_, start) : start;
    const int on = requesting_ ? dial_ : request_f(map, goal, room);
    return std::to_string(in_range(goal) ? on : 0) + "," +
           std::to_string(in_range(goal) ? release_f : 0) + "," +
           std::to_string(lead10(p)) + "," + std::to_string(count(p));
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
                            int fast, int mean, bool ready, const char *blocked) {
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
    if (arming_ && now - armed_at_ >= 30000u) arming_ = false;
    if (lockout_ && now - started_ >= 8*minute) lockout_ = false;
    if (cooldown_ && now - released_ >= 5*minute) cooldown_ = false;
    if (goal != cycle_goal_) clean_ = false;
    if (ready) latest_ = fast;
    const int cutoff = goal*100 - lead10(p)*10;
    const int start = std::min(goal*100 - 50, cutoff - 30);
    if (requesting_) {
      if (pos != expected_ || !ready)
        return release(p, pos, span, now, fault);
      if (fast >= cutoff || goal <= 61) {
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
    const bool cold = up > down && mean <= start && fast <= start && fast <= mean + 10;
    if (cold && !lockout_ && !cooldown_) {
      p[2] = release_f;
      requesting_ = lockout_ = true;
      clean_ = pos < up;
      retried_ = false;
      cycle_goal_ = goal;
      expected_ = up;
      dial_ = on;
      baseline_ = fast;
      started_ = attempt_ = now;
      status_ = "heat_request";
      if (pos != up) return up;
      return {};
    }
    status_ = cold ? "heat_lockout" : goal <= 61 ? "heat_range" : "heat_hold";
    // A goal increase during lockout must not raise the lever until a call.
    if (pos > down) {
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
    const int next = (weight*old + std::clamp(residual, 0, 100) + weight/2) / (weight+1);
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
