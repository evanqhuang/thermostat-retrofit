#include "history_flash.h"
#include <iostream>
using namespace thermostat;
constexpr uint32_t base=1797220800; // minute boundary
Reading sample(int minute) {
  return {base+uint32_t(minute)*60, int16_t(680+minute%27), 710, 70, 2, 10, 3};
}
std::string dump(const TemperatureLog &log) {
  auto cursor=log.cursor();
  Reading r;
  std::string out;
  char buf[64];
  while(log.next(cursor,r)) {r.csv(buf,sizeof(buf));out+=buf;}
  return out;
}
int main(){
  TemperatureLog l{};
  HistoryFlash flash;
  constexpr Reading migration[]={{base-60,692,695,70,2,0,0}};
  flash.migrate(migration);
  flash.restore(l,base);
  assert(l.latest==base-60);
  auto tick=[&](int m,bool idle=true) {
    auto r=sample(m);l.record(r);flash.checkpoint(l,idle,r.stamp);
  };
  tick(0);assert(flash.report(base).find("saved,")==0);
  const int initial=writes;
  for (int i=1;i<=4;i++) tick(i);
  assert(int(writes)==initial && flash.report(l.latest).find("pending,")==0);
  TemperatureLog reload{};
  HistoryFlash second;
  second.restore(reload,base+240);
  assert(reload.latest==base && reload.recent.end==2);
  tick(5,false);assert(int(writes)==initial);
  tick(5);assert(int(writes)>initial);
  tick(6);flash.request(); tick(6);
  const auto before=writes;
  flash.request(); tick(6);
  assert(writes==before);
  auto cycle=[&](int m){
    queue.clear();
    auto need=dump(l);
    l={};flash={};
    flash.migrate(migration);
    flash.restore(l,sample(m).stamp);
    assert(dump(l)==need);
  };
  cycle(6);
  for(int i=7;i<=11000;i++){
    tick(i);
    if(i%143==0){
      flash.request();tick(i);
      cycle(i);
    }
  }
  flash.request();tick(11000);cycle(11000);
  assert(durable.size()==673 && writes<3000);
  const auto last_good=l.latest;
  auto checkpoint=dump(l);
  fail_commit=true; tick(11005);
  assert(flash.report(l.latest).find("error,")==0);
  queue.clear();fail_commit=false;
  reload={};second={};
  second.restore(reload,l.latest);
  // During the outage the oldest point reached seven days and expired. The
  // next five-minute sample becomes the leading point. All subsequent
  // rows, including the last committed one, must be byte-identical.
  assert(reload.latest==last_good);
  assert(reload.archive.get(reload.archive.begin()).stamp==sample(11005-10080+5).stamp);
  const auto restored=dump(reload);
  assert(restored==checkpoint.substr(checkpoint.find('\n')+1));
  tick(11006);cycle(11006);
  free_space=510;tick(11011);assert(flash.report(l.latest).find("error,")==0);
  free_space=13000;tick(11012);cycle(11012);
  fail_set=true;tick(11017);assert(flash.report(l.latest).find("error,")==0);
  fail_set=false;tick(11018);cycle(11018);
  bad_readback=true;tick(11023);assert(flash.report(l.latest).find("error,")==0);
  bad_readback=false;tick(11024);cycle(11024);
  fail_open=true;second={};reload={};
  second.restore(reload,l.latest);
  assert(second.report(0).find("error,")==0);
  fail_open=false;second={};reload={};
  second.migrate(migration);
  second.restore(reload,l.latest+8*86400);
  assert(reload.latest==0);
  std::cout<<"Passed 11,000+ simulated minutes, repeated power cycles, cadence, manual save, migration, stale rows, wrap, rollback and storage fault tests.\n";
}
