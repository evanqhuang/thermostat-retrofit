#pragma once

#include "daily_schedule.h"
#include "esphome/core/preferences.h"

namespace thermostat {

// Keep each completed move in a single versioned ESP32 NVS blob. Never persist
// a queued destination or a hold as a position that can be trusted after boot.
struct RackState {
  int32_t stage, span, position;
  float dial;

  bool valid() const {
    if (stage == 0 || stage == 1) return span == 0 && dial == low_f;
    return stage == 2 && span > 0 && position >= 0 && position <= span && in_range(dial);
  }
};
static_assert(sizeof(RackState) == 16);

class RackMemory {
 public:
  std::optional<RackState> load() {
    RackState state{};
    if (!storage().load(&state)) {
      status_ = "empty";
      return {};
    }
    if (!state.valid()) {
      status_ = state.stage == moving ? "interrupted" : "invalid";
      return {};
    }
    status_ = "restored";
    return state;
  }

  // Commit the invalid marker before the first step, never per step. Consecutive
  // commands before the idle check may share the same marker.
  bool before_move() {
    if (pending_) return true;
    if (!write({moving, 0, 0, 0})) return false;
    pending_ = true;
    status_ = "moving";
    return true;
  }

  bool save_idle(const RackState &state) {
    // After a failed commit, leave the marker in place and require a fresh
    // invalidation before more motion. Do not hammer failing flash every tick.
    pending_ = false;
    if (!state.valid() || !write(state)) return false;
    status_ = "saved";
    return true;
  }

  bool pending() const { return pending_; }
  const char *status() const { return status_; }

 private:
  static constexpr int32_t moving = -1;
  static esphome::ESPPreferenceObject &storage() {
    // RCK1. Allocate the backend once, after ESPHome starts preferences.
    static auto pref = esphome::global_preferences->make_preference<RackState>(0x52434B31u, true);
    return pref;
  }
  bool write(const RackState &state) {
    if (storage().save(&state) && esphome::global_preferences->sync()) return true;
    status_ = "write failed";
    return false;
  }

  bool pending_ = false;
  const char *status_ = "starting";
};

inline RackMemory rack;

}  // namespace thermostat
