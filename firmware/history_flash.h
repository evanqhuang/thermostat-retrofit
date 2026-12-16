#pragma once

#include "temperature_log.h"
#include <cstring>
#include <nvs.h>

namespace thermostat {

// New seven-day keys use a separate prefix. The old three-day ring stays
// readable during migration and is left intact until normal NVS reuse.
class HistoryFlash {
 public:
  // Optional first-install migration. Never replace a saved graph on reboot.
  template<size_t N> void migrate(const Reading (&rows)[N]) {
    seed_ = rows;
    seed_count_ = N;
  }

  void restore(TemperatureLog &log, uint32_t now) {
    if (nvs_open("tempchart1", NVS_READWRITE, &handle_) != ESP_OK) {
      failed_ = true;
      return;
    }
    const uint32_t current = now / block_seconds;
    for (uint32_t bucket = current - slots + 1; bucket <= current; ++bucket) {
      Block block{};
      if (!read_current(bucket, block)) {
        failed_ = true;
        continue;
      }
      // Keep consulting the untouched three-day ring throughout the new
      // seven-day horizon. This covers reboots days after the upgrade too.
      if (block.bucket != bucket && !read_legacy(bucket, block)) {
        failed_ = true;
        continue;
      }
      if (block.bucket != bucket) continue;
      for (unsigned i = 0; i < minutes; ++i) {
        const Reading &r = block.rows[i];
        if (r.stamp && r.stamp/60 == bucket*minutes+i && r.stamp <= now &&
            now-r.stamp < horizon && valid(r)) log.record(r);
      }
    }
    saved_ = log.latest;
    if (!saved_ && !failed_) {
      for (size_t i = 0; i < seed_count_; ++i) {
        const auto &r = seed_[i];
        if (r.stamp <= now && now-r.stamp < horizon && valid(r)) log.record(r);
      }
    }
  }

  void request() { requested_ = true; }

  std::string report(uint32_t latest) const {
    const char *status = failed_ ? "error" : !latest ? "waiting" :
                         saved_ == latest ? "saved" : "pending";
    return std::string(status) + "," + std::to_string(saved_) + "," + std::to_string(latest);
  }

  // Main loop only. Do not block HTTP, interrupt a move, or write an unchanged graph.
  void checkpoint(const TemperatureLog &log, bool idle, uint32_t now) {
    if (!log.latest || saved_ == log.latest) {
      requested_ = false;
      return;
    }
    if (!idle || !handle_ || (failed_ && now < retry_at_)) return;
    if (!requested_ && saved_ && log.latest/60 < saved_/60 + 5) return;
    requested_ = false;
    failed_ = !flush(log.recent);
    if (failed_) retry_at_ = now + 60;
  }

 private:
  static constexpr uint32_t minutes = 15, block_seconds = minutes*60;
  static constexpr uint32_t horizon = 7*24*3600, slots = horizon/block_seconds+1;
  static constexpr uint32_t legacy_horizon = 72*3600;
  static constexpr uint32_t legacy_slots = legacy_horizon/block_seconds+1;
  struct Block {
    uint32_t bucket;
    Reading rows[minutes];
  };
  static_assert(sizeof(Block) == 184);

  static bool valid(const Reading &r) {
    return (r.room == -1 || (r.room >= 50 && r.room <= 1250)) &&
           (r.dial == -1 || (r.dial >= low_f*10 && r.dial <= high_f*10)) &&
           (!r.target || in_range(r.target)) && (r.mode <= 5 || (r.mode>>4) > (r.mode&15)) &&
           (r.mode < 4 || (r.target && r.trim >= 0 && r.trim <= 20)) &&
           r.trim >= -40 && r.trim <= 40 && r.count <= 99;
  }
  static void key_for(char (&key)[12], char prefix, uint32_t ring_slots,
                      uint32_t bucket) {
    snprintf(key, sizeof(key), "%c%03u", prefix, unsigned(bucket % ring_slots));
  }
  bool read_key(char prefix, uint32_t ring_slots, uint32_t bucket, Block &block) const {
    char key[12];
    key_for(key, prefix, ring_slots, bucket);
    size_t length = sizeof(block);
    auto result = nvs_get_blob(handle_, key, &block, &length);
    if (result == ESP_ERR_NVS_NOT_FOUND) return true;
    return result == ESP_OK && length == sizeof(block);
  }
  bool read_current(uint32_t bucket, Block &block) const {
    return read_key('n', slots, bucket, block);
  }
  bool read_legacy(uint32_t bucket, Block &block) const {
    return read_key('h', legacy_slots, bucket, block);
  }
  bool write(const Block &block, uint32_t last) {
    // Reserve headroom for preferences, including interrupted-motion markers.
    nvs_stats_t stats{};
    if (nvs_get_stats(nullptr, &stats) != ESP_OK || stats.available_entries < 512) return false;
    char key[12];
    key_for(key, 'n', slots, block.bucket);
    if (nvs_set_blob(handle_, key, &block, sizeof(block)) != ESP_OK ||
        nvs_commit(handle_) != ESP_OK) return false;
    Block check{};
    if (!read_current(block.bucket, check) || std::memcmp(&check, &block, sizeof(check))) return false;
    saved_ = last;
    return true;
  }

  bool flush(const ReadingRing<60> &recent) {
    Block block{};
    uint32_t last = 0;
    for (uint32_t i = recent.begin(); i < recent.end; ++i) {
      auto row = recent.get(i);
      if (row.stamp <= saved_) continue;
      const uint32_t bucket = row.stamp / block_seconds;
      if (block.bucket != bucket) {
        if (last && !write(block, last)) return false;
        block = {};
        if (!read_current(bucket, block)) return false;
        if (block.bucket != bucket) {
          // The first new-format write may share a quarter-hour block with
          // older legacy rows. Carry them forward before replacing that key.
          if (!read_legacy(bucket, block)) return false;
          if (block.bucket != bucket) block = Block{bucket, {}};
        }
      }
      block.rows[row.stamp/60 % minutes] = row;
      last = row.stamp;
    }
    return last && write(block, last);
  }

  nvs_handle_t handle_ = 0;
  uint32_t saved_ = 0, retry_at_ = 0;
  const Reading *seed_ = nullptr;
  size_t seed_count_ = 0;
  bool requested_ = false, failed_ = false;
};

}  // namespace thermostat
