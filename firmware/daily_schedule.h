#pragma once

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <optional>
#include <string_view>
#include <sys/time.h>

namespace thermostat {

constexpr int low_f = 56;
constexpr int high_f = 80;

inline bool in_range(float f) { return f >= low_f && f <= high_f; }

// While teaching, only the stepper's signed counter constrains relative moves.
inline int32_t jog_target(int stage, int span, int32_t position, int delta) {
  const int64_t next = int64_t(position) + delta;
  if (stage == 0 || stage == 1) return std::clamp<int64_t>(next, INT32_MIN, INT32_MAX);
  if (stage == 2 && span > 0) return std::clamp<int64_t>(next, 0, span);
  return position;
}

inline int32_t hold_target(int stage, int span, int32_t position, int direction) {
  if (stage == 2 && span > 0) return direction > 0 ? span : 0;
  // At 400 steps/s this gives half a second of motion, refreshed every 100 ms.
  constexpr int lookahead = 200;
  return jog_target(stage, span, position, direction * lookahead);
}

// Both manual and scheduled commands use the same two taught endpoints.
inline int position_for(float f, int span) {
  return std::lround((double(f) - low_f) * span / (high_f - low_f));
}

inline int temperature_at(int position, int span) {
  return std::lround(low_f + float(high_f - low_f) * position / span);
}

// Accept UTC seconds from a browser only during initial clock setup.
inline std::optional<uint32_t> initial_time(std::string_view value) {
  if (value.size() != 10) return {};
  uint64_t epoch = 0;
  for (char c : value) {
    if (c < '0' || c > '9') return {};
    epoch = epoch * 10 + (c - '0');
  }
  if (epoch < 1767225600ULL || epoch >= 4102444800ULL) return {};  // 2026 through 2099
  return static_cast<uint32_t>(epoch);
}

struct Plan {
  bool enabled;
  int bed_minute, bed_f, wake_minute, wake_f;
  int day_minute = -1, day_f = 0;
};

// One validated write keeps the optional daytime and other time/temperature pairs together in flash.
inline std::optional<Plan> parse_plan(std::string_view value) {
  if (value.size() < 11 || value.size() > 25) return {};
  int fields[7]{};
  int index = 0, digits = 0;
  for (char c : value) {
    if (c == ',' && digits && index < 6) {
      ++index;
      digits = 0;
    } else if (c >= '0' && c <= '9' && digits < 4) {
      fields[index] = fields[index] * 10 + (c - '0');
      ++digits;
    } else {
      return {};
    }
  }
  if ((index != 4 && index != 6) || !digits || fields[0] > 1 ||
      fields[1] >= 1440 || fields[3] >= 1440 || fields[1] == fields[3] ||
      !in_range(fields[2]) || !in_range(fields[4]))
    return {};
  Plan plan{fields[0] == 1, fields[1], fields[2], fields[3], fields[4]};
  if (index == 6) {
    const int after_wake = (fields[5]-plan.wake_minute+1440)%1440;
    const int until_bed = (plan.bed_minute-plan.wake_minute+1440)%1440;
    if (fields[5]>=1440 || !in_range(fields[6]) || !after_wake || after_wake>=until_bed) return {};
    plan.day_minute=fields[5];
    plan.day_f=fields[6];
  }
  return plan;
}

class DailySchedule {
 public:
  // Return a setpoint only on a new local minute. Consume the minute even if
  // disabled or busy so a manual move or Stop is never followed by a retry.
  std::optional<int> tick(std::string_view settings, int day, int minute,
                          bool dst, bool ready) {
    if (minute < 0 || minute >= 1440 || day < day_ ||
        (day == day_ && minute <= latest_)) return {};

    const bool first = day_ == 0;
    const bool spring_gap = day == day_ && dst && !dst_ && minute - latest_ == 61;
    const int after = spring_gap ? latest_ : minute - 1;
    day_ = day;
    latest_ = minute;
    dst_ = dst;
    if (first || !ready) return {};

    const auto plan = parse_plan(settings);
    if (!plan || !plan->enabled) return {};
    // At spring-forward, apply only the last change skipped by the jump.
    const bool bed = after < plan->bed_minute && plan->bed_minute <= minute;
    const bool wake = after < plan->wake_minute && plan->wake_minute <= minute;
    if (after < plan->day_minute && plan->day_minute <= minute &&
        (!bed || plan->day_minute > plan->bed_minute) &&
        (!wake || plan->day_minute > plan->wake_minute)) return plan->day_f;
    if (bed && (!wake || plan->bed_minute > plan->wake_minute)) return plan->bed_f;
    if (wake) return plan->wake_f;
    return {};
  }

 private:
  // Retain the latest wall-clock minute through a repeated fall-back hour.
  int day_ = 0, latest_ = -1;
  bool dst_ = false;
};

}  // namespace thermostat
