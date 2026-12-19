#pragma once

#include "daily_schedule.h"
#include <string_view>
#include <string>

namespace thermostat {

// Manual desk correction until the next schedule event. A target edit
// updates the reported setpoint without restarting the session clock.
class WindowMode {
 public:
  bool active() const { return goal_ != 0; }
  void stop() { goal_ = 0; }
  void retarget(int goal) {
    if (active()) goal_ = in_range(goal) ? goal : 0;
  }

  bool start(std::string_view command, int goal, const Plan &plan, int minute,
             int second, uint32_t stamp, bool dst) {
    if (command!="on" || active() || !in_range(goal) || minute<0 || minute>=1440 ||
        second<0 || second>=60 || !stamp) return false;
    remaining_=0;  // No schedule means no automatic time limit.
    if (plan.enabled) {
      remaining_=86400;
      for (const int event : {plan.bed_minute,plan.wake_minute,plan.day_minute}) {
        if (event<0) continue;
        const int ahead=(event-minute+1440)%1440;
        if (ahead>0) remaining_=std::min(remaining_,uint32_t(ahead*60-second));
      }
    }
    goal_=goal;
    started_=stamp;
    until_=plan.enabled ? local_seconds(stamp,dst)+remaining_ : 0;
    return true;
  }

  void update(int goal, bool healthy, uint32_t stamp, bool dst) {
    if (!active()) return;
    if (!healthy || goal_!=goal || stamp<started_) return stop();
    if (!until_) return;
    const auto now=local_seconds(stamp,dst);
    if (now>=until_) return stop();
    remaining_=until_-now;
  }

  std::string report() const {
    if (!active()) return "off";
    // Retain the two empty fields in the local switch response for existing clients.
    return "on,"+std::to_string(remaining_)+",,,"+std::to_string(goal_);
  }

 private:
  // Relative local time in New York. Follow the schedule through clock changes.
  static uint32_t local_seconds(uint32_t stamp, bool dst) {
    return stamp+(dst ? 3600u : 0u);
  }
  int goal_=0;
  uint32_t remaining_=0, started_=0, until_=0;
};

}  // namespace thermostat
