#include "history_flash.h"
#include <cassert>
#include <cstdio>
#include <iostream>
using namespace thermostat;

constexpr uint32_t base=1797220800; // divisible by 300
struct LegacyBlock { uint32_t bucket; Reading rows[15]; };
static_assert(sizeof(LegacyBlock)==184);
Reading sample(int minute) {
  return {base+uint32_t(minute)*60, int16_t(680+minute%27), 610, 65, 2, 0, 0};
}
std::string dump(const TemperatureLog &log) {
  auto cursor=log.cursor();
  Reading row;
  char line[64];
  std::string result;
  while(log.next(cursor,row)) { row.csv(line,sizeof(line)); result+=line; }
  return result;
}
void install_legacy_ring(int minutes) {
  LegacyBlock block{};
  uint32_t last_bucket=UINT32_MAX;
  for(int m=0;m<=minutes;m+=5) {
    const auto row=sample(m);
    const uint32_t bucket=row.stamp/900;
    if(bucket!=last_bucket) {
      if(last_bucket!=UINT32_MAX) {
        char key[8]; std::snprintf(key,sizeof(key),"h%03u",unsigned(block.bucket%289));
        assert(nvs_set_blob(1,key,&block,sizeof(block))==ESP_OK);
        assert(nvs_commit(1)==ESP_OK);
      }
      block={}; block.bucket=bucket; last_bucket=bucket;
    }
    block.rows[row.stamp/60%15]=row;
  }
  char key[8]; std::snprintf(key,sizeof(key),"h%03u",unsigned(block.bucket%289));
  assert(nvs_set_blob(1,key,&block,sizeof(block))==ESP_OK);
  assert(nvs_commit(1)==ESP_OK);
}
int main() {
  durable.clear(); queue.clear(); writes=0; fail_open=fail_set=fail_commit=bad_readback=false;
  free_space=13000;
  constexpr int old_minutes=72*60;
  install_legacy_ring(old_minutes);
  assert(durable.size()==289);
  const Store old=durable;

  TemperatureLog log{};
  HistoryFlash flash;
  flash.restore(log,base+uint32_t(old_minutes)*60);
  assert(log.latest==sample(old_minutes).stamp);
  int count=0; auto cursor=log.cursor(); Reading row; uint32_t last=0;
  while(log.next(cursor,row)) { assert(row.stamp>last); last=row.stamp; ++count; }
  assert(count==old_minutes/5+1);

  auto tick=[&](int m) { const auto r=sample(old_minutes+m); log.record(r); flash.checkpoint(log,true,r.stamp); };
  auto cycle=[&](int m) {
    flash.request(); tick(m);
    const std::string expected=dump(log);
    log={}; flash={};
    flash.restore(log,sample(old_minutes+m).stamp);
    assert(dump(log)==expected);
  };
  for(int m=1;m<=9500;m++) {
    tick(m);
    // Reboot after appending just one minute to an existing partial
    // quarter hour. Reboot again when all legacy rows are older than 72h.
    if(m==1 || m==4*1440 || m%143==0) cycle(m);
    if(m==4*1440) {
      const std::string still_live = std::to_string(sample(old_minutes-30).stamp) + ",";
      assert(dump(log).find(still_live)!=std::string::npos);
    }
  }
  cycle(9500);
  assert(log.latest==sample(old_minutes+9500).stamp);
  assert(dump(log).find("1797220800,") == std::string::npos); // legacy start expired after seven days
  for(const auto &[key,value]:old) {
    assert(durable.count(key));
    assert(durable.at(key)==value); // old records were never overwritten
  }
  assert(durable.size()>=old.size());
  std::cout<<"Passed migration from 72-hour h keys, dual-ring restore, seven-day expiry and reboot continuity.\n";
}
