#pragma once
#include <array>
#include <cassert>
#include <cstdint>
#include <cstring>

// Model the distinction between a pending preference and committed NVS.
namespace esphome {
using Blob = std::array<unsigned char, 16>;
inline Blob flash{}, queued{};
inline int writes = 0;
inline bool present = false, fail_sync = false, fail_save = false;
struct ESPPreferenceObject {
  template<typename T> bool load(T *dest) {
    static_assert(sizeof(T) == sizeof(flash));
    if (!present) return false;
    std::memcpy(dest, flash.data(), sizeof(T));
    return true;
  }
  template<typename T> bool save(const T *src) {
    static_assert(sizeof(T) == sizeof(queued));
    if (fail_save) return false;
    std::memcpy(queued.data(), src, sizeof(T));
    return true;
  }
};
struct Preferences {
  template<typename T> ESPPreferenceObject make_preference(uint32_t key, bool permanent) {
    assert(permanent && key == 0x52434B31u);
    return {};
  }
  bool sync() {
    if (fail_sync) return false;
    flash = queued;
    present = true;
    ++writes;
    return true;
  }
} prefs;
inline auto *global_preferences = &prefs;
}  // namespace esphome
