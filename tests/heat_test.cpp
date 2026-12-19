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
        assert(*step!=pos && (*step==0 || (*step>=1100 && *step<=2400)));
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
  previous.seconds(30,705);
  previous.seconds(300,700);
  assert(previous.pos==0 && previous.moves==3);
  assert(HeatDials::read(previous.map,71).release==56 && HeatDials::read(previous.map,71).releases==1);
  assert((!HeatDials{56,1,0,0,0}.valid() && !HeatDials{0,0,55,1,0}.valid()));
  Loop partial;
  partial.pos=0;
  partial.seconds(15,720);partial.seconds(15,690);
  assert(partial.moves==1 && partial.status()=="heat_request");
  Loop refill;
  refill.pos=0;refill.seconds(90,700);refill.now+=4000;
  refill.seconds(60,690);assert(!refill.moves && refill.status()=="settling");
  refill.seconds(1,690);assert(refill.status()=="heat_request");
  Loop longCall;
  longCall.start();longCall.seconds(300,697);longCall.seconds(15,705);
  assert(longCall.moves==2);
  longCall.c.set_goal(longCall.goal,71,true);
  assert(longCall.c.heat.wait_seconds(longCall.now)==0);
  longCall.seconds(15,690);
  assert(longCall.status()=="heat_request" && longCall.moves==3 && !longCall.p[1]);
  Loop run;
  run.start();run.seconds(30,697);assert(run.moves==1);
  run.seconds(12,705);assert(run.moves==1);
  run.seconds(1,705);assert(run.moves==2 && run.pos==0 && run.p[2]==0);
  run.seconds(130,708);run.seconds(169,705);assert(run.status()=="heat_coast" && !run.p[1]);
  run.seconds(1,705);assert(run.p[0]==30 && run.p[1]==1);
  run.seconds(120,693);assert(run.moves==3 && run.pos==2000);
  run.seconds(45,696);assert(run.moves==3);
  run.seconds(13,697);assert(run.moves==3);
  run.seconds(13,700);assert(run.moves==3);
  run.seconds(13,705);assert(run.moves==4 && run.pos==0);
  std::cout<<"Release at 70.5 F, observed 70.8 F, next release 70.5 F, across uint32 wrap.\n";
  run.seconds(130,707);run.seconds(170,705);assert(run.p[0]==25 && run.p[1]==2);
  run.seconds(900,696);assert(run.moves==4);
  run.seconds(90,690);assert(run.moves==5);
  run.c.set_goal(run.goal,65,true);run.seconds(1,690);
  assert(run.pos==0 && run.moves==6);
  run.seconds(800,707);assert(run.p[1]==2 && run.moves==6);
  Loop sustained;
  sustained.start();sustained.seconds(7200,693);
  assert(sustained.moves==1 && sustained.pos==2000 && sustained.status()=="heat_request");
  sustained.seconds(7200,680);
  assert(sustained.moves==1 && sustained.p[2]>0 && heat_map_report(sustained.map)=="v1");
  sustained.seconds(30,705);
  assert(sustained.moves==2 && sustained.pos==0 && !sustained.p[2]);
  // Morning recovery. A warm-up followed by a plateau below the 75.5 F
  // cutoff must not turn into a latched failure at minute 30.
  Loop morning;
  morning.goal=75;
  morning.p={170,18,0};
  morning.pos=0;
  morning.seconds(30,679);
  morning.seconds(120,699);
  morning.seconds(180,707);
  morning.seconds(1500,710);
  assert(morning.status()=="heat_request" && morning.moves==1 && morning.pos==2400);
  assert(morning.p[2]==56 && morning.c.heat.interval(morning.now)==0xf0);
  morning.seconds(1800,712);
  assert(morning.moves==1 && morning.status()=="heat_request" && morning.p[1]==18);
  Loop scheduled=morning;
  scheduled.c.set_goal(scheduled.goal,70,true);
  scheduled.seconds(1,712);
  assert(scheduled.moves==2 && scheduled.pos==0 && scheduled.p[2]==0);
  assert(scheduled.c.heat.wait_seconds(scheduled.now)==0);
  scheduled.c.set_goal(scheduled.goal,75,true);
  scheduled.seconds(1,712);
  assert(scheduled.moves==3 && scheduled.status()=="heat_request" && scheduled.pos==2400);
  Loop lost_probe=morning;
  lost_probe.now+=3000;
  lost_probe.seconds(1,712);
  assert(lost_probe.status()=="heat_fault" && lost_probe.pos==0 && lost_probe.p[2]<0);
  Loop cooled=morning;
  cooled.seconds(15,680);
  assert(cooled.status()=="heat_request" && cooled.pos==2400 && cooled.p[2]>0);
  morning.seconds(12,755);
  assert(morning.moves==1 && morning.status()=="heat_request");
  morning.seconds(1,755);
  assert(morning.status()=="heat_release" && morning.moves==2 && morning.pos==0 && morning.p[2]==0);
  Loop shortfall=morning;
  // A new deficit interrupts observation without crediting a partial cycle.
  shortfall.seconds(90,750);
  assert(shortfall.moves==2 && shortfall.status()=="heat_coast");
  shortfall.seconds(60,715);
  assert(shortfall.moves==3 && shortfall.status()=="heat_request" && shortfall.p[1]==18);
  assert(heat_map_report(shortfall.map)=="v1");
  shortfall.seconds(30,755);
  shortfall.seconds(300,751);
  assert(shortfall.moves==4 && shortfall.p[1]==19 && shortfall.pos==0);
  morning.seconds(300,750);
  assert(morning.p[1]==19 && morning.moves==2);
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
  gap.start();gap.seconds(15,693);gap.seconds(30,705);gap.seconds(120,704);
  gap.now+=4000;gap.seconds(260,705);assert(gap.p[1]==0);
  Loop clipped;
  clipped.goal=56;clipped.seconds(900,500);
  assert(clipped.status()=="heat_range" && clipped.pos==0 && clipped.moves==1);
  Loop capped;
  capped.start();capped.seconds(15,693);capped.seconds(15,705);capped.seconds(300,725);
  assert(capped.p[0]==30);
  for (int i=0;i<110;++i) {
    capped.seconds(420,720);capped.seconds(300,680);assert(capped.pos==position_for(76,2400));
    capped.seconds(15,705);assert(capped.pos==0);
    capped.seconds(300,725);assert(capped.p[0]<=200);
  }
  std::cout<<"Learned hundredths "<<capped.p[0]<<" @ count "<<capped.p[1]<<"\n";assert(HeatCycle::lead10(capped.p)==20 && capped.p[1]==99);
  capped.c.heat.reset_learning(capped.p,capped.map);assert(capped.p==HeatProfile{} && heat_map_report(capped.map)=="v1");
  assert(reboot.heat.report({100,2,0},lost.map,0)=="0,0,10,2");
  assert(reboot.heat.report({201,2,0},lost.map,70)=="75,56,0,0");
  std::cout<<"Passed morning recovery, immediate retarget, fault parking, stale probe, boot and 110 learning cycles.\n";

  assert(heat_map_report(gap.map)=="v1" && heat_map_report(lost.map)=="v1");
  assert(heat_map_report(run.map)=="v1;69,76,2,0,0;71,0,0,56,2");
  assert(HeatCycle::request_f({},70,6950)==75);
  assert(HeatCycle::request_f({},70,6900)==76);
  assert(HeatCycle::request_f({},70,6800)==77);
  assert(HeatCycle::request_f({},70,6600)==78);
  Loop legacy;
  legacy.map[70-low_f]={0,0,60,1,2};
  legacy.start();legacy.seconds(15,693);
  legacy.seconds(30,705);
  assert(legacy.pos==0 && legacy.c.heat.report(legacy.p,legacy.map,70)=="75,56,0,0");
  legacy.seconds(300,700);
  assert(heat_map_report(legacy.map)=="v1;69,76,1,0,0;70,0,0,60,1;71,0,0,56,1");
  // Learn the actual request and reuse it after restoring the profile and map.
  Loop learned;
  learned.start();
  learned.seconds(3600,693);
  assert(learned.moves==1 && learned.status()=="heat_request");
  learned.seconds(30,705);
  assert(learned.pos==0 && !learned.p[1]);
  learned.seconds(300,700);
  assert(heat_map_report(learned.map)=="v1;69,76,1,0,0;71,0,0,56,1");
  Loop boot;
  boot.map=learned.map;boot.p=learned.p;boot.seconds(30,693);
  assert(boot.pos==2000 && boot.status()=="heat_request");
  boot.seconds(7200,693);
  assert(boot.status()=="heat_request" && boot.moves==1);
  assert(heat_map_report(boot.map)==heat_map_report(learned.map));
  Loop rising;
  rising.start();rising.seconds(15,693);rising.seconds(30,705);
  rising.seconds(180,706);rising.seconds(120,711);
  assert(rising.p[1]==1 && rising.pos==0);
  assert(heat_map_report(rising.map)=="v1;69,76,1,0,0");
  Loop reset;
  reset.start();reset.seconds(15,693);reset.seconds(30,705);reset.seconds(100,700);
  reset.c.heat.reset_learning(reset.p,reset.map);
  reset.seconds(300,700);assert(!reset.p[1] && heat_map_report(reset.map)=="v1");
  Loop changed;
  changed.start();changed.seconds(719,693);changed.c.set_goal(changed.goal,74,true);
  changed.seconds(1,693);assert(changed.pos==0 && changed.moves==2 && !changed.p[2]);
  changed.seconds(300,693);assert(heat_map_report(changed.map)=="v1");
  // The highest calibrated dial remains reachable at the upper endpoint.
  assert(HeatCycle::maximum==80);
  assert(HeatCycle::request_f({},80,7400)==80);
  HeatMap top{};
  HeatDials{80,1,56,1,0}.write(top,80);
  assert(HeatDials::read(top,80).call==80);
  Loop upper;
  upper.goal=80;
  upper.seconds(30,740);
  assert(upper.pos==2400 && upper.status()=="heat_request");
  upper.seconds(3600,740);
  assert(upper.moves==1);
  // A level reading can hold the request. A position mismatch must still park
  // the rack and latch a fault even after a long request at the high mark.
  Loop displaced=upper;
  --displaced.pos;
  displaced.seconds(1,740);
  assert(displaced.status()=="heat_fault" && displaced.pos==0 && displaced.p[2]==-2);
  displaced.seconds(900,700);
  assert(displaced.moves==2 && displaced.status()=="heat_fault");
  upper.seconds(30,800);
  assert(upper.pos==0 && !upper.p[2]);
  HeatProfile old{30,4,-1};
  HeatCycle::migrate_profile(old,0,2400);
  assert((old==HeatProfile{30,4,0}));
  for (int marker : {-2,56}) {
    HeatProfile kept{30,4,static_cast<int16_t>(marker)};
    HeatCycle::migrate_profile(kept,0,2400);
    assert((kept==HeatProfile{30,4,static_cast<int16_t>(marker)}));
  }
  old={30,4,-1};HeatCycle::migrate_profile(old,100,2400);
  assert((old==HeatProfile{30,4,-1}));
  HeatCycle::migrate_profile(old,0,0);
  assert((old==HeatProfile{30,4,-1}));
  HeatMap invalid{};
  invalid[69-low_f]={255,255,255,255,255};
  assert(heat_map_report(invalid)=="v1" && HeatCycle::request_f(invalid,70,6900)==76);
  std::cout<<"Passed long calls, endpoint, learned reuse on boot and invalidation.\n";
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
