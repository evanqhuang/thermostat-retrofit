#pragma once

#include <array>
#include <cmath>
#include <cstdint>
#include <optional>
#include <string>

namespace thermostat {

// Store the reference voltage and thermometer reading together, in mV and 0.1 F.
using RoomReference = std::array<uint16_t, 2>;

class RoomProbe {
 public:
  // Location correction in tenths F. The wall match stays in its original units.
  static constexpr int desk_offset_tenths = -12;

  void sample(float volts, uint32_t now) {
    last_sample_ = now;
    const int mv = volts >= 0 && volts <= 3.6f ? std::lround(volts * 1000) : -1;
    // Drop the previous value immediately on a fault. Never average a rail
    // reading into a believable temperature after plugging the probe back in.
    filtered_ = usable(mv) && usable(filtered_) ? (3 * filtered_ + mv) / 4 : mv;
  }

  void set_reference(RoomReference &ref, float fahrenheit, uint32_t now) const {
    if (fahrenheit == 0) {
      ref = {};
    } else if (fahrenheit >= 32 && fahrenheit <= 110 && usable(read_mv(now))) {
      ref = {uint16_t(read_mv(now)), uint16_t(std::lround(fahrenheit * 10))};
    }
  }

  // The motor must never follow an estimate from an uncalibrated sensor.
  std::optional<int> calibrated_tenths(const RoomReference &ref, uint32_t now) const {
    const int mv = read_mv(now);
    if (!matched(ref) || !usable(mv)) return {};
    return temperature(mv, ref);
  }

  std::optional<int> desk_tenths(const RoomReference &ref, uint32_t now) const {
    auto wall = calibrated_tenths(ref, now);
    if (wall) *wall += desk_offset_tenths;
    return wall;
  }

  // Status, mV, adjusted room temperature (blank on fault), original reference.
  std::string report(const RoomReference &ref, uint32_t now) const {
    const int mv = read_mv(now);
    const char *status = matched(ref) ? "matched" : "estimate";
    std::string temp;
    if (mv < 0) status = "unavailable";
    else if (mv < min_mv) status = "low";
    else if (mv > max_mv) status = "high";
    else if (auto value = matched(ref) ? desk_tenths(ref, now) : temperature(mv, ref))
      temp = std::to_string(*value);
    else status = "range";
    return std::string(status) + "," + std::to_string(mv) + "," + temp + "," +
           std::to_string(matched(ref) ? ref[1] : 0);
  }

 private:
  // At the measured 70 F / ~2709 mV match, 56 F is about 2866 mV.
  // Leave headroom below the high rail for open-circuit detection.
  static constexpr int min_mv = 170, max_mv = 2950;
  static bool usable(int mv) { return mv >= min_mv && mv <= max_mv; }
  static bool matched(const RoomReference &ref) {
    return usable(ref[0]) && ref[1] >= 320 && ref[1] <= 1100;
  }
  static double divider(int mv) { return mv / (3300.0 - mv); }
  static std::optional<int> temperature(int mv, const RoomReference &ref) {
    // R_ntc / R_pullup = V / (Vcc - V). A measured reference cancels the
    // nominal pull-up and R25, but the salvaged NTC's beta is still assumed.
    constexpr double beta = 3950.0;
    const double ratio = matched(ref) ? divider(ref[0]) : 100.0 / 45.0;
    const double kelvin = matched(ref) ? (ref[1] / 10.0 - 32) / 1.8 + 273.15 : 298.15;
    const double t = 1.0 / (1.0 / kelvin + std::log(divider(mv) / ratio) / beta);
    const double f = (t - 273.15) * 1.8 + 32;
    if (!std::isfinite(f) || f < 5 || f > 125) return {};
    return int(std::lround(f * 10));
  }
  int read_mv(uint32_t now) const {
    return now - last_sample_ > 5000 ? -1 : int(std::lround(filtered_));
  }
  uint32_t last_sample_ = 0;
  float filtered_ = -1;
};

inline RoomProbe room;

}  // namespace thermostat
