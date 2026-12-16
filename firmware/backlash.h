#pragma once

#include "daily_schedule.h"
#include <string>

namespace thermostat {

struct BacklashCurve {
  int low = 42, mid = 31, high = 36;  // half-steps at 56, 65 and 76 F
  static constexpr int maximum = 96;
  static BacklashCurve flat(int value) { return {value, value, value}; }
  bool operator==(const BacklashCurve &b) const {
    return low==b.low && mid==b.mid && high==b.high;
  }
  // A widening gap needs more motor steps on the warm face. A narrowing
  // gap needs them on the cool face. Each is counted exactly once.
  int reserve() const { return std::max(low,mid) + std::max(0,high-mid); }
  bool valid(int travel) const {
    return std::min({low,mid,high})>=0 && std::max({low,mid,high})<=maximum &&
           (!travel || reserve()<=std::max(0,travel-(high_f-low_f)));
  }
  static std::optional<BacklashCurve> parse(std::string_view value) {
    int n[3]={};
    for (int i=0;i<3;i++) {
      if (i && (value.empty() || value.front()!=',')) return {};
      if (i) value.remove_prefix(1);
      int digits=0;
      while (!value.empty() && value.front()>='0' && value.front()<='9') {
        if (++digits>2) return {};
        n[i]=10*n[i]+value.front()-'0';
        value.remove_prefix(1);
      }
      if (!digits || n[i]>maximum) return {};
    }
    if (!value.empty()) return {};
    return BacklashCurve{n[0],n[1],n[2]};
  }
};

// Map a pointer position p to the two motor counts at which the fork
// contacts it. Between these counts the motor can move without the dial.
class Backlash {
 public:
  struct Band {
    int cool, warm;
    int gap() const { return warm-cool; }
    int at(int part, int whole) const {
      return cool+(whole ? int(std::lround(double(gap())*part/whole)) : 0);
    }
  };

  BacklashCurve curve() const { return curve_; }
  int span() const { return span_; }
  int start_position() const { return anchor_; }

  Band band(int p) const {
    if (!span_) return {p,p};
    const int a = position_for(65,span_), b = position_for(76,span_);
    const int g = p<=a ? interpolate(p,a,curve_.low,curve_.mid)
                       : p<b ? interpolate(p-a,b-a,curve_.mid,curve_.high) : curve_.high;
    // Advance both faces at least one count per pointer step. Otherwise
    // rounding a shrinking gap can map two targets to the same motor count.
    const int extra = p<=a ? std::max(0,curve_.low-g)
        : std::max(0,curve_.low-curve_.mid)+std::max(0,curve_.mid-g);
    return {p+extra,p+extra+g};
  }

  int position(int motor) const {
    if (!span_) return motor;
    const auto current=band(anchor_);
    if (motor>current.warm) return inverse(motor,1,1);
    if (motor<current.cool) return inverse(motor,0,1);
    return anchor_;
  }
  int offset(int motor) const { return motor-position(motor); }
  int dial(int motor) const { return span_ ? temperature_at(position(motor),span_) : low_f; }
  void settle(int motor) { anchor_=position(motor); }

  int target(int motor, int desired) const {
    if (!span_) return desired;
    const int goal=std::clamp(desired,0,span_);
    const int now=position(motor);
    if (goal==now) return motor;
    return goal>now ? band(goal).warm : band(goal).cool;
  }

  int corrected_motor(int motor, int dial) const {
    if (dial==low_f) return 0;
    if (dial==high_f) return travel_;
    const auto from=band(position(motor));
    return band(position_for(dial,span_)).at(motor-from.cool,from.gap());
  }

  void restore(int travel, int motor, BacklashCurve curve, int offset) {
    travel_=travel;
    curve_=curve;
    span_=travel ? travel-curve.reserve() : 0;
    anchor_=motor-offset;
  }

  // Reproject an idle count when changing the curve. Preserve the loaded
  // face or fractional take-up, including after a stopped reversal.
  void retune(int motor, BacklashCurve curve) {
    const auto old=band(position(motor));
    restore(travel_,motor,curve,0);
    if (!span_) return;
    anchor_=old.gap() ? inverse(motor,motor-old.cool,old.gap())
                      : inverse(motor,motor,travel_);
  }

  std::string report(int motor) const {
    const int active=span_ ? band(position(motor)).gap() : -1;
    return std::to_string(curve_.low)+","+std::to_string(curve_.mid)+","+
           std::to_string(curve_.high)+","+std::to_string(active);
  }

 private:
  static int interpolate(int p, int length, int start, int end) {
    return length ? int(std::lround(start+double(end-start)*p/length)) : start;
  }
  // Search at most 193 possible offsets. At a skipped integer choose the
  // neighboring pointer position whose band contains the motor count.
  int inverse(int motor, int part, int whole) const {
    int lo=std::max(0,motor-curve_.reserve()), hi=std::min(motor,span_);
    while (lo<hi) {
      const int p=lo+(hi-lo)/2;
      if (band(p).at(part,whole)<motor) lo=p+1;
      else hi=p;
    }
    return band(lo).cool>motor ? lo-1 : lo;
  }
  BacklashCurve curve_{};
  int travel_=0, span_=0, anchor_=0;
};

}  // namespace thermostat
