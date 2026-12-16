#include "history_flash.h"
#include <cassert>
#include <iostream>
using namespace thermostat;

struct Loop {
  RoomControl c;
  HeatProfile p{};
  HeatMap map{};
  uint32_t now=UINT32_MAX-320000u;
  int goal=70, pos=600, moves=0;
  Loop(){c.resume(now);}
  void seconds(int n,int tenths) {
    while(n--) {
      now+=1000;
      c.observe(tenths,now);
      if(auto step=c.heat_decide(p,map,goal,pos,2400,now)) {
        assert(*step!=pos && (*step==0 || (*step>=1100 && *step<=2200)));
        pos=*step;
        ++moves;
      }
    }
  }
  std::string status() const { return c.report(goal).substr(6); }
  void start() {
    seconds(29,693);assert(moves==0);
    seconds(1,693);assert(pos==2000 && status()=="heat_request" && p[2]>0);
  }
};
int main(){
  Loop syncing;
  assert(!syncing.c.heat_decide(syncing.p,syncing.map,70,600,2400,syncing.now,"clock"));
  syncing.start();
  // Start on the old release mark. Parking must be a single move to zero.
  Loop previous;
  previous.pos=100;
  previous.map[70-low_f]={0,0,57,1,0};
  previous.seconds(29,720);
  assert(!previous.moves && previous.pos==100);
  previous.seconds(1,720);
  assert(previous.moves==1 && previous.pos==0 && previous.status()=="heat_release");
  assert(previous.c.heat.returning(100,0));
  assert(previous.c.heat.report(previous.p,previous.map,70)=="75,56,0,0");
  assert(heat_map_report(previous.map)=="v1;70,0,0,57,1");
  previous.seconds(360,720);
  assert(previous.moves==1 && previous.status()=="heat_hold");
  previous.seconds(143,690);
  assert(previous.pos>0 && previous.p[2]==56);
  previous.seconds(30,700);
  previous.seconds(300,700);
  assert(previous.pos==0 && previous.moves==3);
  assert(HeatDials::read(previous.map,70).release==56 && HeatDials::read(previous.map,70).releases==2);
  assert((!HeatDials{56,1,0,0,0}.valid() && !HeatDials{0,0,55,1,0}.valid()));
  Loop partial;
  partial.pos=0;
  partial.seconds(15,720);partial.seconds(15,690);
  assert(!partial.moves && partial.status()=="heat_hold");
  partial.seconds(30,690);assert(!partial.moves);
  partial.seconds(5,690);assert(partial.status()=="heat_request");
  Loop refill;
  refill.pos=0;refill.seconds(90,700);refill.now+=4000;
  refill.seconds(60,690);assert(!refill.moves && refill.status()=="settling");
  refill.seconds(1,690);assert(refill.status()=="heat_request");
  Loop longCall;
  longCall.start();longCall.seconds(300,697);longCall.seconds(15,700);
  assert(longCall.moves==2);
  longCall.c.set_goal(longCall.goal,71,true);
  longCall.seconds(584,690);assert(longCall.status()=="heat_lockout" && longCall.moves==2);
  longCall.seconds(1,690);assert(longCall.status()=="heat_request" && longCall.moves==3);
  Loop run;
  run.start();run.seconds(30,697);assert(run.moves==1);
  run.seconds(12,700);assert(run.moves==1);
  run.seconds(1,700);assert(run.moves==2 && run.pos==0 && run.p[2]==0);
  run.seconds(299,703);assert(run.status()=="heat_coast" && !run.p[1]);
  run.seconds(1,703);assert(run.p[0]==30 && run.p[1]==1);
  run.seconds(556,693);assert(run.moves==2 && run.status()=="heat_lockout");
  run.seconds(1,693);assert(run.moves==3 && run.pos==2000);
  run.seconds(45,696);assert(run.moves==3);
  run.seconds(13,697);assert(run.moves==4 && run.pos==0);
  std::cout<<"Release at 70.0 F, observed 70.3 F, next release 69.7 F, across uint32 wrap.\n";
  run.seconds(300,699);assert(run.p[0]==25 && run.p[1]==2);
  run.seconds(900,696);assert(run.moves==4);
  run.seconds(90,690);assert(run.moves==5);
  run.c.set_goal(run.goal,65,true);run.seconds(1,690);
  assert(run.pos==0 && run.moves==6);
  run.seconds(800,707);assert(run.p[1]==2 && run.moves==6);
  Loop sustained;
  sustained.start();sustained.seconds(719,693);assert(sustained.moves==1);
  sustained.seconds(1,693);assert(sustained.moves==2 && sustained.pos==2200);
  sustained.seconds(719,693);assert(sustained.moves==2);
  sustained.seconds(1,693);assert(sustained.moves==3 && sustained.pos==0);
  assert(heat_map_report(sustained.map)=="v1" && !sustained.p[1]);
  sustained.seconds(10000,690);assert(sustained.status()=="heat_no_response" && sustained.moves==3);
  Loop time_limit;
  time_limit.start();time_limit.seconds(1799,698);assert(time_limit.moves==1);
  time_limit.seconds(1,698);assert(time_limit.status()=="heat_no_response" && time_limit.moves==2);
  Loop lost;
  lost.start(); lost.now+=2600;
  auto stop=lost.c.heat_decide(lost.p,lost.map,70,lost.pos,2400,lost.now);
  assert(stop && *stop==0 && *stop<lost.pos && lost.status()=="heat_fault" && lost.c.heat.returning(900,*stop));
  assert(!lost.c.heat.returning(0,*stop) && !lost.c.heat.returning(900,*stop-1));
  RoomControl reboot;
  reboot.resume(lost.now);
  assert(!reboot.heat_decide(lost.p,lost.map,70,*stop,2400,lost.now+1000));
  assert(reboot.report(70)=="on,70,heat_fault");
  HeatProfile pending{27,5,61};
  auto park=reboot.heat_decide(pending,lost.map,70,1000,2400,lost.now+2000,"clock");
  assert(park==0 && pending[2]<0 && reboot.heat.report(pending,lost.map,70)=="75,56,3,5");
  Loop gap;
  gap.start();gap.seconds(15,693);gap.seconds(30,700);gap.seconds(120,704);
  gap.now+=4000;gap.seconds(260,705);assert(gap.p[1]==0);
  Loop clipped;
  clipped.goal=56;clipped.seconds(900,500);
  assert(clipped.status()=="heat_range" && clipped.pos==0 && clipped.moves==1);
  Loop capped;
  capped.start();capped.seconds(15,693);capped.seconds(15,700);capped.seconds(300,720);
  assert(capped.p[0]==30);
  for (int i=0;i<110;++i) {
    capped.seconds(420,720);capped.seconds(300,680);assert(capped.pos==2100);
    capped.seconds(15,700);assert(capped.pos==0);
    capped.seconds(300,720);assert(capped.p[0]<=200);
  }
  std::cout<<"Learned hundredths "<<capped.p[0]<<" @ count "<<capped.p[1]<<"\n";assert(HeatCycle::lead10(capped.p)==20 && capped.p[1]==99);
  capped.c.heat.reset_learning(capped.p,capped.map);assert(capped.p==HeatProfile{} && heat_map_report(capped.map)=="v1");
  assert(reboot.heat.report({100,2,0},lost.map,0)=="0,0,10,2");
  assert(reboot.heat.report({201,2,0},lost.map,70)=="75,56,0,0");
  std::cout<<"Passed hysteresis, retarget, fault parking, stale probe, boot, lockout, limit and 110 learning cycles.\n";

  assert(heat_map_report(gap.map)=="v1" && heat_map_report(lost.map)=="v1");
  assert(heat_map_report(run.map)=="v1;69,76,2,0,0;70,0,0,56,2");
  assert(HeatCycle::request_f({},70,6950)==75);
  assert(HeatCycle::request_f({},70,6900)==76);
  assert(HeatCycle::request_f({},70,6800)==77);
  assert(HeatCycle::request_f({},70,6600)==78);
  Loop legacy;
  legacy.map[70-low_f]={0,0,60,1,2};
  legacy.start();legacy.seconds(15,693);
  legacy.seconds(30,700);
  assert(legacy.pos==0 && legacy.c.heat.report(legacy.p,legacy.map,70)=="75,56,0,0");
  legacy.seconds(300,700);
  assert(heat_map_report(legacy.map)=="v1;69,76,1,0,0;70,0,0,56,2");
  Loop retry;
  retry.start();
  retry.seconds(721,693);
  assert(retry.pos==2200 && retry.status()=="heat_request");
  retry.seconds(45,698);retry.seconds(15,700);
  assert(retry.pos==0 && !retry.p[1]);
  retry.seconds(300,700);
  assert(heat_map_report(retry.map)=="v1;69,78,1,0,0;70,0,0,56,1");
  Loop boot;
  boot.map=retry.map;boot.p=retry.p;boot.seconds(30,693);
  assert(boot.pos==2200);
  assert(HeatCycle::request_f(boot.map,70,6800)==77);
  boot.seconds(720,693);
  assert(boot.status()=="heat_no_response" && boot.moves==2);
  assert(heat_map_report(boot.map)==heat_map_report(retry.map));
  Loop rising;
  rising.start();rising.seconds(15,693);rising.seconds(30,700);
  rising.seconds(180,701);rising.seconds(120,706);
  assert(rising.p[1]==1 && rising.pos==0);
  assert(heat_map_report(rising.map)=="v1;69,76,1,0,0");
  Loop reset;
  reset.start();reset.seconds(15,693);reset.seconds(30,700);reset.seconds(100,700);
  reset.c.heat.reset_learning(reset.p,reset.map);
  reset.seconds(300,700);assert(!reset.p[1] && heat_map_report(reset.map)=="v1");
  Loop changed;
  changed.start();changed.seconds(719,693);changed.c.set_goal(changed.goal,74,true);
  changed.seconds(1,693);assert(changed.pos==0 && changed.moves==2 && !changed.p[2]);
  changed.seconds(300,693);assert(heat_map_report(changed.map)=="v1");
  Loop hard;
  hard.start();hard.seconds(720,693);hard.seconds(1079,698);
  assert(hard.moves==2 && hard.status()=="heat_request");
  hard.seconds(1,698);assert(hard.status()=="heat_no_response" && hard.moves==3);
  HeatMap invalid{};
  invalid[69-low_f]={255,255,255,255,255};
  assert(heat_map_report(invalid)=="v1" && HeatCycle::request_f(invalid,70,6900)==76);
  std::cout<<"Passed bounded retry, bin separation, learned reuse on boot, off correction, invalidation and timeout.\n";
  RoomHistory h{1};
  HeatProfile profile{};
  const uint32_t base=1797220800;
  TemperatureLog log{};
  HistoryFlash flash;
  flash.restore(log,base);
  for(int i=0;i<3;++i){
    auto r=reading_at(base+i*60,697,70,h,65,600,2400,i?&profile:nullptr);
    assert(r.mode==(i?4:2));
    char line[64];
    r.csv(line,sizeof(line));
    if(i==1)assert(std::string(line)=="1797220860,697,70,620,4,0,0\n");
    if(i==2)assert(std::string(line)=="1797220920,697,70,620,4,3,1\n");
    log.record(r);flash.request();flash.checkpoint(log,true,r.stamp);
    if(i==1) profile={30,1,0};
  }
  TemperatureLog restored{}; HistoryFlash after;
  after.restore(restored,base+140);
  assert(restored.recent.end==3);
  for(unsigned i=0;i<3;++i){
    auto r=restored.recent.get(i), before=log.recent.get(i);
    assert(!std::memcmp(&r,&before,sizeof(r)));
  }
  h[0]=2;
  assert(reading_at(base,696,70,h,65,600,2400,&profile).mode==3);
  std::cout<<"Passed mixed legacy/adaptive graph checkpoint and restart.\n";
}
