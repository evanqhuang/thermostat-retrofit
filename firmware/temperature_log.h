#pragma once

#include "room_control.h"
#include <cstdio>

namespace thermostat {

// A zero target and negative temperatures mean no usable value. Modes are
// schedule/manual, Auto without learning, legacy Auto Heat, Auto Cool, and adaptive Heat.
// Mode 4 reuses the trim/count bytes for early shutoff tenths and cycles.
struct Reading {
  uint32_t stamp;
  int16_t room, dial;
  uint8_t target, mode;
  int8_t trim;
  uint8_t count;

  int csv(char *out, size_t capacity) const {
    char r[8]{}, t[8]{}, d[8]{}, delta[8]{};
    if (room >= 0) snprintf(r, sizeof(r), "%d", int(room));
    if (target) snprintf(t, sizeof(t), "%d", int(target));
    if (dial >= 0) snprintf(d, sizeof(d), "%d", int(dial));
    if (mode >= 4 || count >= 2) snprintf(delta, sizeof(delta), "%d", int(trim));
    if (mode >= 5)
      return snprintf(out,capacity,"%lu,%s,%s,%s,4,%s,%d,%d,%d\n",
                      static_cast<unsigned long>(stamp),r,t,d,delta,int(count),20*(mode>>4),mode==5 ? 0 : 20*(mode&15));
    return snprintf(out, capacity, "%lu,%s,%s,%s,%d,%s,%d\n",
                    static_cast<unsigned long>(stamp), r, t, d, int(mode), delta, int(count));
  }
};
static_assert(sizeof(Reading) == 12);

inline Reading reading_at(uint32_t stamp, std::optional<int> room, int goal,
                          const RoomHistory &history, int scheduled, int position, int span,
                          const HeatProfile *profile = nullptr, uint8_t interval = 4) {
  Reading row{stamp, int16_t(room.value_or(-1)), -1, 0, 0, 0, 0};
  if (span > 0 && position >= 0 && position <= span)
    row.dial = std::lround(10.0 * (low_f + double(position) * (high_f-low_f) / span));
  if (in_range(goal)) {
    row.target = goal;
    if (history[0] == 1 && profile) {
      row.mode = interval;
      row.count = HeatCycle::count(*profile);
      row.trim = HeatCycle::lead10(*profile);
      return row;
    }
    row.mode = history[0] == 1 ? 2 : history[0] == 2 ? 3 : 1;
    row.count = regulator.learning.observations(history, goal);
    row.trim = regulator.learning.trim(history, goal);
  } else if (in_range(scheduled)) {
    row.target = scheduled;
  }
  return row;
}

// Sequence numbers let the HTTP task stream bounded chunks without holding
// a lock while waiting on the network. An overwritten row is simply skipped.
template<size_t N> struct ReadingRing {
  std::array<Reading, N> rows{};
  uint32_t end = 0;
  uint32_t begin() const { return end > N ? end - N : 0; }
  void add(const Reading &row) { rows[end++ % N] = row; }
  Reading get(uint32_t index) const {
    return index >= begin() && index < end ? rows[index % N] : Reading{};
  }
};

struct TemperatureLog {
  ReadingRing<2016> archive;
  ReadingRing<60> recent;
  uint32_t latest = 0;

  // Use the youngest possible age in each 20-second bin. The top bin
  // clips older starts, so infer starts only from untruncated records.
  void restore_heat_wait(HeatCycle &heat, uint32_t stamp, uint32_t ms) const {
    uint32_t start = HeatCycle::spacing, end = HeatCycle::recovery;
    for (auto i = recent.begin(); i < recent.end; ++i) {
      const auto r = recent.get(i);
      if (r.mode < 16 || r.stamp > stamp || stamp-r.stamp >= HeatCycle::spacing/1000) continue;
      const uint32_t elapsed = (stamp-r.stamp)*1000;
      const uint32_t older = r.mode >> 4, newer = r.mode & 15;
      if (older < 15) start = std::min(start,elapsed+(older-1)*20000);
      end = std::min(end,elapsed+newer*20000);
    }
    heat.restore_wait(ms,start,end);
  }

  bool due(uint32_t stamp) const { return stamp / 60 > latest / 60; }
  void record(const Reading &row) {
    if (!due(row.stamp)) return;
    // Use the same five-minute boundaries on a live run and on flash replay.
    if (row.stamp / 60 % 5 == 0) archive.add(row);
    recent.add(row);
    latest = row.stamp;
  }

  struct Cursor {
    uint32_t old_pos, old_end, new_pos, new_end, latest;
  };
  Cursor cursor() const { return {archive.begin(),archive.end,recent.begin(),recent.end,latest}; }

  bool next(Cursor &c, Reading &out) const {
    while (c.old_pos < c.old_end) {
      auto row = archive.get(c.old_pos++);
      if (row.stamp && c.latest - row.stamp < 7 * 24 * 3600 &&
          c.latest/60 - row.stamp/60 >= 60) {
        out = row;
        return true;
      }
    }
    while (c.new_pos < c.new_end) {
      auto row = recent.get(c.new_pos++);
      if (row.stamp && c.latest/60 - row.stamp/60 < 60) {
        out = row;
        return true;
      }
    }
    return false;
  }
};
}  // namespace thermostat
