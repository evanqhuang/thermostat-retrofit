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
static void check_target_control() {
  // Replay the 72 F call that returned the dial to 56 at 70.44 F.
  HeatCycle cycle;
  HeatMap map{};
  HeatProfile profile{140,19,0};
  HeatRates rates{68,18,19};
  HeatTrend trend;
  trend.rate=136;
  trend.rates=&rates;
  cycle.restart(0);
  auto call=cycle.decide(profile,map,72,0,2768,30000,6975,6975,true,nullptr,trend);
  assert(call && *call>0);
  assert(!cycle.decide(profile,map,72,*call,2768,96000,7044,7000,true,nullptr,trend));
  assert(!cycle.decide(profile,map,72,*call,2768,150000,7150,7100,true,nullptr,trend));
  assert(!cycle.decide(profile,map,72,*call,2768,179000,7199,7100,true,nullptr,trend));
  assert(!cycle.decide(profile,map,72,*call,2768,180000,7200,7100,true,nullptr,trend));
  assert(!cycle.decide(profile,map,72,*call,2768,190000,7249,7200,true,nullptr,trend));
  assert(cycle.decide(profile,map,72,*call,2768,191000,7250,7200,true,nullptr,trend)==0);
  assert(profile[0]==140 && profile[1]==19 && profile[2]==0);
  assert(cycle.cutoff(72)==7250);

  // The observed rise and the cooling forecast cannot shift either boundary.
  for (int goal=62; goal<=80; ++goal) {
    for (int rise : {0,20,50,140,200}) {
      HeatCycle c;
      HeatProfile p{static_cast<int16_t>(rise),10,0};
      c.restart(0);
      const int target=goal*100;
      trend.rate=trend.slope=-90;
      assert(!c.decide(p,map,goal,0,2768,30000,target-49,target-30,true,nullptr,trend));
      auto up=c.decide(p,map,goal,0,2768,31000,target-50,target-30,true,nullptr,trend);
      assert(up && *up>0);
      trend.rate=trend.slope=180;
      const int release=std::min(8000,target+50);
      assert(c.cutoff(goal)==release);
      assert(!c.decide(p,map,goal,*up,2768,90000,release-1,target-20,true,nullptr,trend));
      assert(c.decide(p,map,goal,*up,2768,91000,release,target-20,true,nullptr,trend)==0);
      assert(!c.decide(p,map,goal,0,2768,160000,target-49,target-40,true,nullptr,trend));
      assert(c.decide(p,map,goal,0,2768,161000,target-50,target-40,true,nullptr,trend)==*up);
    }
  }
}
int main(){
  check_target_control();
  TemperatureLog log{};
  constexpr uint32_t t=1797388564u;
  HistoryFlash checkpoint;
  checkpoint.restore(log,t);
  log.record({t,689,631,70,0x10,9,10});
  log.record({t+60,702,560,70,0x41,9,10});
  log.record({t+300,700,560,70,0xfe,9,10});
  log.record({t+360,700,560,70,5,20,11});
  checkpoint.checkpoint(log,true,t+360);
  TemperatureLog restored{};
  HistoryFlash flash;
  flash.restore(restored,t+480);
  assert(restored.recent.end==4 && restored.recent.get(3).trim==20);
  Room cold;
  // Saved intervals remain display data. Only fresh samples arm a cold start.
  assert(restored.recent.get(0).mode==0x10 && restored.recent.get(2).mode==0xfe);
  cold.step(680,29);
  assert(!cold.starts && cold.c.heat.wait_seconds(cold.now)==1);
  cold.step(680);
  assert(cold.starts==1);
  assert(cold.c.heat.wait_seconds(cold.now)==0);
  // Rising readings must not reverse the rack. Renewed cooling can.
  HeatCycle residual;
  HeatProfile learned{90,10,0};
  HeatMap history{};
  residual.restart(0);
  auto up=residual.decide(learned,history,70,0,2400,30000,6890,6890,true,nullptr);
  assert(up && *up>0);
  assert(residual.decide(learned,history,70,*up,2400,41000,7050,6913,true,nullptr)==0);
  HeatTrend rebound_signal;
  rebound_signal.warming=true;
  assert(!residual.decide(learned,history,70,0,2400,42000,6950,6944,true,nullptr,rebound_signal));
  assert(!residual.decide(learned,history,70,0,2400,43000,6944,6913,true,nullptr,rebound_signal));
  assert(residual.decide(learned,history,70,0,2400,44000,6900,6910,true,nullptr).value_or(0)>0);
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
  slow.step(695,12);
  assert(!slow.starts);
  slow.step(695,3);
  assert(slow.starts==1);
  // Reversal uses fresh readings even with warm one- and three-minute histories.
  slow.step(704,60);
  assert(slow.pos>0);
  slow.step(705,15);
  assert(!slow.pos);
  slow.step(710,180);
  slow.step(689,2);
  assert(slow.starts==1);
  slow.step(695,15);
  assert(slow.starts==2);
  // A falling sample followed by a rebound should not trigger heat.
  Room rebound;
  rebound.pos=0;
  rebound.step(700,15);
  rebound.step(690,10);
  rebound.step(695,5);
  assert(!rebound.starts);
  rebound.step(695,15);
  assert(rebound.starts==1);
  Room r;
  r.step(694,29);
  assert(!r.starts);
  r.step(694);
  assert(r.starts==1 && r.pos>0);
  const auto requested=r.now;
  r.step(694,25);
  assert(r.pos>0);
  r.step(699,16);
  assert(r.pos>0);
  r.step(700,15);
  assert(r.pos>0);
  r.step(705,15);
  assert(r.pos==0 && r.profile[2]==0);
  r.step(717,120);
  r.step(702,200);
  assert(r.profile[0]>90 && r.profile[0]<=120 && r.profile[1]==11);
  assert(r.delay[1]==1 && r.delay[0]>=25 && r.delay[0]<=41);
  r.step(680,15);
  assert(r.starts==2 && r.pos>0 && r.now-requested<450000);
  assert(r.c.heat.wait_seconds(r.now)==0);
  r.step(706,20);
  assert(!r.pos);
  r.now+=4000;
  r.step(705,380);
  assert(r.delay[1]==1 && r.profile[1]==11);
  std::cout<<"Start filtering, renewed demand across clock wrap, heating delay, coast learning and gap invalidation passed\n";
}
