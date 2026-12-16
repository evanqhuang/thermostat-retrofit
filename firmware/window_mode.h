#pragma once

#include "daily_schedule.h"
#include <charconv>
#include <string>

namespace thermostat {

// Temporary Auto Heat overlay. The browser supplies one timestamped KDCA
// observation at activation. The controller owns the switch and schedule.
class WindowMode {
 public:
  static constexpr int ceiling = 72;

  // Tenths F. One open-window observation: wall 70.7, chair ~59, KDCA 46.4.
  // This estimates local comfort, not a second probe or an equipment sensor.
  static int estimate(int wall, int outside) {
    return wall - (std::max(0, wall-outside)*117 + 121)/243;
  }

  bool active() const { return target_ != 0; }
  int effective(int goal) const { return active() && goal == base_ ? target_ : goal; }
  void stop() { target_ = 0; }

  bool start(std::string_view command, int goal, int wall, const Plan &plan,
             int minute, int second, uint32_t stamp, bool dst) {
    if (active() || goal<=61 || goal>=ceiling || wall<350 || wall>1100 ||
        minute<0 || minute>=1440 || second<0 || second>=60 ||
        command.substr(0,3)!="on,") return false;
    command.remove_prefix(3);
    const auto comma = command.find(',');
    if (!comma || comma>4) return false;
    int outside=0;
    const auto result=std::from_chars(command.data(),command.data()+comma,outside);
    const auto observed=initial_time(command.substr(comma+1));
    if (result.ec!=std::errc{} || result.ptr!=command.data()+comma ||
        outside < -500 || outside > 1300 || !observed || *observed>stamp ||
        stamp-*observed>3600) return false;

    // Scale a 2 F boost at the measured draft down to one or zero for
    // milder weather. Hold that choice steady until the switch is turned off.
    const int loss=wall-estimate(wall,outside);
    const int boost=std::min(2,(2*loss+58)/117);
    if (!boost) return false;
    remaining_=0;  // No schedule means no automatic time limit.
    if (plan.enabled) {
      remaining_=86400;
      for (const int event : {plan.bed_minute,plan.wake_minute,plan.day_minute}) {
        if (event<0) continue;
        const int ahead=(event-minute+1440)%1440;
        if (ahead>0) remaining_=std::min(remaining_,uint32_t(ahead*60-second));
      }
    }
    outside_=outside;
    base_=goal;
    target_=std::min(ceiling,goal+boost);
    observed_=*observed;
    until_=plan.enabled ? local_seconds(stamp,dst)+remaining_ : 0;
    return true;
  }

  void update(int goal, bool healthy, uint32_t stamp, bool dst) {
    if (!active()) return;
    if (!healthy || base_!=goal || stamp<observed_) return stop();
    if (!until_) return;
    const auto now=local_seconds(stamp,dst);
    if (now>=until_) return stop();
    remaining_=until_-now;
  }

  std::string report(std::optional<int> wall) const {
    if (!active() || !wall) return "off";
    return "on,"+std::to_string(remaining_)+","+
           std::to_string(outside_)+","+std::to_string(estimate(*wall,outside_))+","+
           std::to_string(target_);
  }
 private:
  // Relative local time in New York. Follow the schedule through clock changes.
  static uint32_t local_seconds(uint32_t stamp, bool dst) {
    return stamp+(dst ? 3600u : 0u);
  }
  int base_=0, target_=0, outside_=0;
  uint32_t remaining_=0, observed_=0, until_=0;
};

}  // namespace thermostat
