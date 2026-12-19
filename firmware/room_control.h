#pragma once

#include "heat_cycle.h"
#include "room_probe.h"
#include "window_mode.h"
#include <array>
#include <string>

namespace thermostat {

// Stored as one ESPHome restoring global. Byte 0 is the physical selector
// reported by the user. Each (selector, target) has a trim in tenths and count.
using RoomHistory = std::array<int8_t, 101>;
static_assert(1 + 2 * 2 * (high_f - low_f + 1) == RoomHistory{}.size());

// Each minute average is a sum of 60 readings in tenths of a degree.
// Retain the sum to avoid rounding errors at the edges of the quiet band.
constexpr int per_degree = 600;
constexpr int quiet = per_degree / 2;
constexpr int meaningful_change = 3 * per_degree / 10;
constexpr uint32_t correction_ms = 300000;

inline int demand_direction(const RoomHistory &h) {
  return h[0] == 1 ? 1 : h[0] == 2 ? -1 : 0;
}

// Sample the rolling mean once a minute. Require movement over three
// minutes and reject a reversal in the latest minute.
class RoomTrend {
 public:
  void sample(int mean, uint32_t now) {
    if (used_ && now - last_ < 60000u) return;
    last_ = now;
    for (size_t i = 1; i < sums_.size(); ++i) sums_[i-1] = sums_[i];
    sums_.back() = mean;
    if (used_ < sums_.size()) ++used_;
  }

  bool moving(int dir) const {
    return used_ == sums_.size() && dir * (sums_[3] - sums_[0]) >= meaningful_change &&
           dir * (sums_[3] - sums_[2]) >= 0;
  }

 private:
  std::array<int,4> sums_{};
  size_t used_ = 0;
  uint32_t last_ = 0;
};

class RoomLearning {
 public:
  void clear(RoomHistory &h) {
    std::fill(h.begin() + 1, h.end(), 0);
    restart();
  }

  void command(RoomHistory &h, std::string_view value) {
    if (value == "reset") return clear(h);
    const int mode = value == "heat" ? 1 : value == "cool" ? 2 : 0;
    if ((mode || value == "none") && h[0] != mode) {
      h[0] = mode;
      restart();
    }
  }

  int observations(const RoomHistory &h, int goal) const {
    const int i = index(h, goal);
    return i && h[i+1] >= 0 && h[i+1] <= 99 ? h[i+1] : 0;
  }

  int trim(const RoomHistory &h, int goal) const {
    const int i = index(h, goal);
    if (!i || h[i+1] < 2 || h[i+1] > 99 || std::abs(h[i]) > 40) return 0;
    return std::clamp<int>(h[i], (low_f-goal)*10, (high_f-goal)*10);
  }

  std::string report(const RoomHistory &h, int goal) const {
    const char *mode = h[0] == 1 ? "heat" : h[0] == 2 ? "cool" : "none";
    return std::string(mode) + "," + std::to_string(trim(h, goal)) + "," +
           std::to_string(observations(h, goal));
  }

  void restart() { direction_ = 0; stable_ = false; }

  // Only a command in the selected demand direction can start an observation.
  // The motor reports steps, so require a room response as well. This still
  // cannot prove that the HVAC switched or that the lever followed the rack.
  void moved(const RoomHistory &h, int goal, int pos, int next, int error, uint32_t now) {
    restart();
    const int dir = demand_direction(h);
    if (!dir || (dir > 0 ? next <= pos : next >= pos)) return;
    direction_ = dir;
    goal_ = goal;
    expected_ = next;
    demand_ = std::max(0, dir * error);
    moved_at_ = now;
  }

  void track(RoomHistory &h, int goal, int pos, int span, int error, uint32_t now) {
    if (!direction_) return;
    const int remaining = direction_ * error;
    if (goal != goal_ || direction_ != demand_direction(h) || pos != expected_ ||
        remaining < -quiet || now - moved_at_ > 3600000u) return restart();
    if (remaining > quiet) {
      demand_ = std::max(demand_, remaining);
      stable_ = false;
      return;
    }
    if (demand_ <= quiet || demand_ - remaining < meaningful_change) {
      stable_ = false;
      return;
    }
    if (!stable_) {
      stable_ = true;
      since_ = now;
    }
    if (now - since_ < 1800000u) return;
    restart();  // A longer stay in band cannot count as another recovery.
    const int i = index(h, goal);
    if (!i) return;
    const int observation = std::lround((low_f-goal)*10.0 + double(pos)*10*(high_f-low_f)/span);
    if (std::abs(observation) > 40) return;
    // Give recent windows more weight as the thermostat drifts.
    const int count = std::clamp<int>(h[i+1], 0, 99);
    const int weight = std::min(count, 3);
    h[i] = std::lround((weight * h[i] + observation) / double(weight + 1));
    h[i+1] = std::min(count+1, 99);
  }

 private:
  static int index(const RoomHistory &h, int goal) {
    if (!in_range(goal) || (h[0] != 1 && h[0] != 2)) return 0;
    return 1 + 2 * ((h[0]-1)*(high_f-low_f+1) + goal-low_f);
  }
  bool stable_ = false;
  int direction_ = 0, goal_ = 0, expected_ = 0, demand_ = 0;
  uint32_t moved_at_ = 0, since_ = 0;
};

inline int active_target(const Plan &plan, int minute) {
  if (plan.day_minute >= 0 && (minute-plan.day_minute+1440)%1440 <
      (plan.bed_minute-plan.day_minute+1440)%1440) return plan.day_f;
  return (minute - plan.bed_minute + 1440) % 1440 < (minute - plan.wake_minute + 1440) % 1440
      ? plan.bed_f : plan.wake_f;
}

// Local date and start minute identify a scheduled period even across midnight.
// This lets an override survive a restart until the next scheduled event.
inline int period_key(const Plan &plan, int year, int day_of_year, int minute) {
  if (!plan.enabled || minute < 0) return 0;
  const int y = year - 1;
  const int day = y * 365 + y / 4 - y / 100 + y / 400 + day_of_year;
  int age = std::min((minute - plan.bed_minute + 1440) % 1440,
                           (minute - plan.wake_minute + 1440) % 1440);
  if (plan.day_minute>=0) age = std::min(age,(minute-plan.day_minute+1440)%1440);
  return day * 1440 + minute - age;
}

class RoomControl {
 public:
  explicit RoomControl(DeskOffsets offsets = {}) : offsets_(offsets) {}

  RoomLearning learning;
  HeatCycle heat;
  WindowMode window_mode;

  // The filters and learned dial map use wall units, so apply the combined
  // desk correction once at the boundary between wall and desk readings.
  int offset_tenths() const {
    return offsets_.from_wall(window_mode.active());
  }

  std::string report(int goal) const {
    if (!goal) return "off,0,off";
    return "on," + std::to_string(goal) + "," + status_;
  }

  void resume(uint32_t now) {
    // Never replay a scheduled jump or assume how long power was off.
    sync_needed_ = true;
    rest(now);
    heat.restart(now);
    pause("settling");
  }

  void plan_changed() { window_mode.stop(); sync_needed_ = true; }

  void set_goal(int &goal, int target, bool heat_active = false) {
    // Keep the probe samples available for an immediate cutoff check.
    const bool keep_samples = heat_active && goal && target;
    if (keep_samples && goal != target) {
      heat.discard_observation();
      window_mode.retarget(target);
    }
    goal = target;
    sync_needed_ = false;
    if (!keep_samples) pause("settling");
  }

  void set_scheduled_goal(int &goal, int target, bool heat_active) {
    window_mode.stop();
    set_goal(goal, target, heat_active);
  }

  void sync(int &goal, const Plan &plan, int minute, int period, int &saved_period, bool heat_active = false) {
    if (!sync_needed_) return;
    if (plan.enabled && saved_period != period) set_scheduled_goal(goal, active_target(plan, minute), heat_active);
    saved_period = period;
    sync_needed_ = false;
  }

  void change_mode(RoomHistory &h, std::string_view command) {
    const int old_mode = h[0];
    learning.command(h, command);
    if (h[0] != old_mode) pause("settling");
  }

  void pause(const char *reason) {
    window_mode.stop();
    status_ = reason;
    used_ = cursor_ = total_ = 0;
    trend_ = {};
    available_ = 0;
    watching_ = 0;
    learning.restart();
  }

  static bool valid(std::optional<int> reading) {
    return reading && *reading >= 350 && *reading <= 1100;
  }

  bool valid_wall(std::optional<int> wall) const {
    return valid(wall) && valid(*wall+offset_tenths());
  }

  // Called by the ADC, once per actual measurement. A stalled ADC cannot
  // fill the rolling window by repeating its last good sample.
  // Keep the entire buffer in wall units. A switch must not create a trend.
  void observe(std::optional<int> reading, uint32_t now) {
    const bool good = valid_wall(reading);
    if (!good || (used_ && now - last_sample_ > 2500u)) {
      heat.interrupt();
      pause(good ? "settling" : "probe");
      if (!good) return;
    }
    last_sample_ = now;
    if (!used_) start_ = now;
    if (used_ == 60) total_ -= ago(60);
    else ++used_;
    samples_[cursor_] = *reading;
    total_ += *reading;
    cursor_ = (cursor_ + 1) % window;
    available_ = std::min(available_+1,window);
    if (used_ == 60) trend_.sample(total_, now);
  }

  HeatTrend trend(uint32_t now, HeatRates *rates, HeatResponse *response) const {
    HeatTrend out;
    out.rates = rates;
    out.response = response;
    if (!available_ || now-last_sample_ > 2500u) return out;
    // Compare the first and last five samples of the same 15-second
    // window as fast_mean(). Allow 0.1 F of variation in a level room.
    if (available_ >= 15) {
      int gain = 0;
      for (int i=1; i<=5; ++i) gain += ago(i)-ago(i+10);
      out.warming = gain > 5;
    }
    // The long trend is for the displayed forecast only.
    if (available_==window) {
      int first=0;
      for (int i=window-59; i<=window; ++i) first+=ago(i);
      out.slope=(total_-first)/12;
    }
    if (used_ < 60) return out;
    // Compare two 30-second means. Require both recent halves to agree
    // with the direction before using the slope for actuation.
    int recent = 0;
    for (int i=1;i<=30;++i) recent += ago(i);
    out.rate = (2*recent-total_)*2/3;
    return out;
  }
  std::string diagnostics(uint32_t now, int goal, HeatRates &rates,
                          HeatResponse *response=nullptr) {
    const auto t = trend(now,&rates,response ? response : &local_response_);
    const int predicted = used_>=30 && now-last_sample_<=2500u
        ? t.forecast(fast_mean(),minute_mean()) : HeatTrend::unknown;
    return std::to_string(heat.wait_seconds(now))+","+std::to_string(t.rate)+","+
      std::to_string(heat.cutoff(goal))+","+std::to_string(rates[0])+","+
      std::to_string(rates[1])+","+std::to_string(rates[2])+","+
      std::to_string(t.delay())+","+std::to_string(predicted)+","+std::to_string(t.observations());
  }

  std::optional<int> heat_decide(HeatProfile &profile, HeatMap &map, int goal, int pos, int span,
                                 uint32_t now, const char *blocked = nullptr, HeatRates *rates = nullptr,
                                 HeatResponse *response = nullptr) {
    if (used_ && now - last_sample_ > 2500u) {
      pause("probe");
      heat.interrupt();
      blocked = "probe";
    }
    const bool ready = heat.samples_ready(used_, now - start_);
    const auto signal = trend(now,rates,response ? response : &local_response_);
    if (blocked || profile[2]<0) window_mode.stop();
    const int fast = ready ? fast_mean() : 0;
    const int mean = ready ? minute_mean() : 0;
    const auto next = heat.decide(profile, map, goal, pos, span, now,
                                  fast, mean, ready, blocked, signal, window_mode.active(), offset_tenths());
    if (profile[2]<0) window_mode.stop();
    status_ = heat.status();
    if (next) rest(now);
    return next;
  }

  // Only a real schedule edge can bypass the 1 F / 5 minute correction limit.
  // The caller consumes that edge even when blocked, so there's no delayed jump.
  std::optional<int> decide(int goal, RoomHistory &history, int pos, int span,
                            bool scheduled, uint32_t now) {
    if (resting_ && now - last_move_ >= correction_ms) resting_ = false;
    const int neutral = position_for(goal + learning.trim(history, goal) / 10.0f, span);
    if (scheduled) {
      // No pre-change samples count toward learning for the new target.
      return move(history, goal, pos, neutral, 0, now);
    }
    if (used_ < 60 || now - start_ < 60000u || now - last_sample_ > 2500u) {
      status_ = "settling";
      return {};
    }
    const int error = goal * per_degree - (total_ + used_*offset_tenths());
    learning.track(history, goal, pos, span, error, now);
    if (std::abs(error) <= quiet) {
      watching_ = 0;
      status_ = "stable";
      return {};
    }

    const int dir = error > 0 ? 1 : -1;
    const int bound = position_for(std::clamp(goal + dir * 4, low_f, high_f), span);
    const int mode = demand_direction(history);
    const bool reducing = dir == -mode;
    const bool backed_off = reducing && (mode > 0 ? pos <= neutral : pos >= neutral);
    const bool at_limit = dir > 0 ? pos >= bound : pos <= bound;
    const double dial = low_f + double(pos) * (high_f-low_f) / span;
    // Unwind a boost before waiting for passive cooling (or warming).
    // If the room keeps drifting away even at the learned setting, permit
    // one extra backoff. Never chase passive drift all the way to the cap.
    const bool satisfied = mode * (total_ - dial * per_degree) >= quiet;
    const bool worsening = pos == neutral && trend_.moving(-dir);
    if (backed_off && (at_limit || (satisfied && !worsening))) {
      watching_ = 0;
      status_ = mode > 0 ? "passive_cool" : "passive_warm";
      return {};
    }
    if (resting_) {
      status_ = "waiting";
      return {};
    }
    if (watching_ != dir || now - watch_start_ >= correction_ms) {
      watching_ = trend_.moving(dir) ? dir : 0;
      watch_start_ = now;
    }
    if (watching_) {
      status_ = "recovering";
      return {};
    }
    if (at_limit) {
      status_ = "limit";
      return {};
    }
    const int step = std::max(1, int(std::lround(double(span) / (high_f-low_f))));
    const int proposed = jog_target(2, span, pos, dir * step);
    // Stop at the learned setting first when removing an earlier boost.
    const int stop = reducing && !backed_off ? neutral : bound;
    const int next = dir > 0 ? std::min(proposed, stop) : std::max(proposed, stop);
    return move(history, goal, pos, next, error, now);
  }

 private:
  std::optional<int> move(const RoomHistory &h, int goal, int pos, int next,
                          int error, uint32_t now) {
    rest(now);
    pause(next == pos ? "waiting" : next > pos ? "warmer" : "cooler");
    if (next == pos) return {};
    learning.moved(h, goal, pos, next, error, now);
    return next;
  }

  void rest(uint32_t now) {
    resting_ = true;
    last_move_ = now;
  }
  int ago(int seconds) const { return samples_[(cursor_+window-seconds)%window]; }
  int minute_mean() const { return (total_*10+used_/2)/used_ + offset_tenths()*10; }
  int fast_mean() const {
    std::array<int16_t,15> values{};
    for (int i=0;i<15;++i) values[i]=ago(i+1);
    std::sort(values.begin(),values.end());
    int sum=0;
    for (int i=2;i<13;++i) sum+=values[i];
    return (sum*10+5)/11 + offset_tenths()*10;
  }
  DeskOffsets offsets_;
  HeatResponse local_response_{};
  static constexpr int window=180;
  int available_=0;
  RoomTrend trend_;
  int watching_ = 0;
  uint32_t watch_start_ = 0;
  const char *status_ = "settling";
  std::array<int16_t, window> samples_{};
  int used_ = 0, cursor_ = 0, total_ = 0;
  uint32_t start_ = 0, last_sample_ = 0, last_move_ = 0;
  bool sync_needed_ = true, resting_ = false;
};

inline RoomControl regulator{desk_offsets};

}  // namespace thermostat
