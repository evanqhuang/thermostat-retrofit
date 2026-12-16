#pragma once

#include "backlash.h"
#include "esphome/core/preferences.h"
#include <cstring>

namespace thermostat {

struct RackState {
  int32_t stage, span, position;
  float dial;

  bool valid() const {
    if (stage == 0 || stage == 1) return span == 0 && dial == low_f;
    return stage == 2 && span > 0 && position >= 0 && position <= span && in_range(dial);
  }
};

// The original 16-byte NVS blob stored a float in its final four bytes.
// Version 3 stores the dial in hundredths and uses two bytes for additional
// curve points. Position, curve and partial take-up are still one commit.
struct RackRecord {
  int8_t stage;
  uint8_t low, offset, version;
  int32_t span, position;
  uint8_t mid, high;
  uint16_t dial100;
};
static_assert(sizeof(RackRecord)==16 && sizeof(RackState)==16);

class RackMemory {
 public:
  const Backlash &drive() const { return drive_; }

  std::optional<RackState> load() {
    RackRecord record{};
    if (!storage().load(&record)) {
      status_ = "empty";
      return {};
    }
    if (record.stage == moving) {
      status_ = "interrupted";
      return {};
    }
    status_ = "invalid";
    RackState state{record.stage,record.span,record.position,record.dial100/100.0f};
    Backlash restored;
    if (record.version==version) {
      if (!restore(restored,state,{record.low,record.mid,record.high},record.offset)) return {};
    } else {
      // Version 0 had no direction. Version 2 used one fixed gap. Keep
      // customized settings (including zero) flat until explicitly edited.
      RackState original{};
      std::memcpy(&original,&record,sizeof(original));
      state.dial=original.dial;
      if (!state.valid()) return {};
      if (record.version==0 && !record.low && !record.offset) {
        restored.restore(state.span,state.position,BacklashCurve::flat(0),0);
      } else if (record.version==2) {
        if (!restore(restored,state,BacklashCurve::flat(record.low),record.offset)) return {};
      } else return {};
      const BacklashCurve defaults{};
      if ((record.version==0 || record.low==36) && defaults.valid(state.span)) {
        restored.retune(state.position,defaults);
        if (state.span) state.dial=restored.dial(state.position);
      }
    }
    drive_=restored;
    status_ = "restored";
    return state;
  }

  bool before_move(int motor) {
    drive_.settle(motor);
    if (pending_) return true;
    if (!write({moving,0,0,version,0,0,0,0,0})) return false;
    pending_ = true;
    status_ = "moving";
    return true;
  }

  bool save_idle(const RackState &state) {
    auto curve=drive_.curve();
    if (!curve.valid(state.span)) curve=BacklashCurve::flat(0);
    // The first taught high mark is on the warm face.
    const int offset = !state.span ? 0 : !drive_.span() ? curve.reserve() : drive_.offset(state.position);
    return commit(state,curve,offset);
  }

  bool tune(int motor, int travel, BacklashCurve curve) {
    if (pending_ || !drive_.span() || !curve.valid(travel)) return false;
    auto next=drive_;
    next.retune(motor,curve);
    return commit({2,travel,motor,float(next.dial(motor))},curve,next.offset(motor));
  }

  bool correct(int motor, int travel, int dial, int corrected) {
    if (pending_ || !drive_.span() || !in_range(dial) ||
        corrected != drive_.corrected_motor(motor,dial)) return false;
    const int offset = corrected-position_for(dial,drive_.span());
    return commit({2,travel,corrected,float(dial)},drive_.curve(),offset);
  }

  bool pending() const { return pending_; }
  const char *status() const { return status_; }

 private:
  static constexpr int8_t moving = -1;
  static constexpr uint8_t version = 3;
  static bool restore(Backlash &result, const RackState &s, BacklashCurve curve, int offset) {
    if (!s.valid() || !curve.valid(s.span) || offset<0 || offset>curve.reserve()) return false;
    if (!s.span && offset) return false;
    result.restore(s.span,s.position,curve,offset);
    if (!s.span) return true;
    const int p=s.position-offset;
    return p>=0 && p<=result.span() && result.position(s.position)==p;
  }
  bool commit(const RackState &s, BacklashCurve curve, int offset) {
    pending_=false;
    Backlash next;
    if (!restore(next,s,curve,offset)) {
      status_="write failed";
      return false;
    }
    if (!write({int8_t(s.stage),uint8_t(curve.low),uint8_t(offset),version,s.span,s.position,
                uint8_t(curve.mid),uint8_t(curve.high),uint16_t(std::lround(s.dial*100))})) return false;
    drive_=next;
    status_="saved";
    return true;
  }

  static esphome::ESPPreferenceObject &storage() {
    static auto pref = esphome::global_preferences->make_preference<RackRecord>(0x52434B31u, true);
    return pref;
  }
  bool write(const RackRecord &state) {
    if (storage().save(&state) && esphome::global_preferences->sync()) return true;
    status_ = "write failed";
    return false;
  }

  Backlash drive_;
  bool pending_ = false;
  const char *status_ = "starting";
};

inline RackMemory rack;
}  // namespace thermostat
