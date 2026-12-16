#include "history_flash.h"
#include <cassert>
#include <iostream>
using namespace thermostat;
struct Room {
  RoomControl c;
  HeatRates rates{78,18,10};
  HeatProfile profile{90,10,0};
  HeatMap map{};
  HeatResponse delay{};
  uint32_t now=UINT32_MAX-300000u;
  int pos=0,starts=0;
  Room(){c.resume(now);}
  void step(int f10, int n=1) {
    for(int i=0;i<n;i++){
      now+=1000;
      c.observe(f10,now);
      auto command=c.heat_decide(profile,map,70,pos,2400,now,nullptr,&rates,&delay);
      if(command){ if(*command>pos)++starts;pos=*command; }
    }
  }
};
int main(){
  TemperatureLog log{};
  constexpr uint32_t t=1797388564u;
  HistoryFlash checkpoint;
  checkpoint.restore(log,t);
  log.record({t,689,631,70,0x10,9,10});
  log.record({t+60,702,560,70,0x41,9,10});
  log.record({t+300,700,560,70,0xfe,9,10});
  HeatCycle boot;
  boot.restart(10);
  log.restore_heat_wait(boot,t+480,10);
  assert(boot.wait_seconds(10)==420 && boot.wait_seconds(420010)==0);
  log.record({t+360,700,560,70,5,20,11});
  checkpoint.checkpoint(log,true,t+360);
  TemperatureLog restored{};
  HistoryFlash flash;
  flash.restore(restored,t+480);
  assert(restored.recent.end==4 && restored.recent.get(3).trim==20);
  Room cold;
  restored.restore_heat_wait(cold.c.heat,t+480,cold.now);
  cold.step(680,419);
  assert(!cold.starts && cold.c.heat.wait_seconds(cold.now)==1);
  cold.step(680);
  assert(cold.starts==1);
  HeatCycle expired;
  restored.restore_heat_wait(expired,t+910,31000);
  assert(expired.wait_seconds(31000)==0);
  TemperatureLog long_call{};
  long_call.record({t,701,560,70,0xf1,9,10});
  HeatCycle recent_release;
  long_call.restore_heat_wait(recent_release,t+60,10);
  assert(recent_release.wait_seconds(10)==220);
  HeatTrend signal;
  HeatResponse response{60,2};
  signal.response=&response;
  signal.rate=-60;
  signal.slope=-30;
  assert(signal.forecast(6970,6980)==6945 && signal.forecast(6970,6960)==6970);
  response[0]=10;
  assert(signal.forecast(6970,6980)==6965);
  Room slow;
  slow.step(710,180);
  slow.step(690,65);
  assert(!slow.starts);
  slow.step(690,115);
  assert(slow.starts==1);
  Room r;
  r.step(694,29);
  assert(!r.starts);
  r.step(694);
  assert(r.starts==1 && r.pos>0);
  const auto requested=r.now;
  r.step(694,25);
  assert(r.pos>0);
  r.step(699,16);
  assert(r.pos==0 && r.profile[2]==0);
  r.step(717,120);
  r.step(702,200);
  assert(r.profile[0]>90 && r.profile[0]<=120 && r.profile[1]==11);
  assert(r.delay[1]==1 && r.delay[0]>=25 && r.delay[0]<=41);
  while (r.now-requested<899000) r.step(680);
  assert(r.starts==1 && r.pos==0 && r.c.heat.wait_seconds(r.now)==1);
  r.step(680);
  assert(r.starts==2 && r.pos>0);
  r.step(701,20);
  assert(!r.pos);
  r.now+=4000;
  r.step(705,380);
  assert(r.delay[1]==1 && r.profile[1]==11);
  std::cout<<"Start filtering, 15-minute spacing across clock wrap, heating delay, coast learning and gap invalidation passed\n";
}
