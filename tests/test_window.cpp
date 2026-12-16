#include "temperature_log.h"
#include <cassert>
#include <iostream>
using namespace thermostat;
static const auto plan=parse_plan("1,0,65,525,75,570,70").value();
constexpr uint32_t epoch=1797395400; // 23:30 EST
constexpr const char *observation="on,464,1797394500";
struct Trial {
  RoomControl c;
  int goal=70, pos=0, starts=0;
  HeatRates rates{85,22,15};
  HeatResponse delay{33,3};
  HeatProfile profile{160,15,0};
  HeatMap map{};
  uint32_t ms=0;
  Trial() { c.resume(0); step(707,180); assert(c.report(70)=="on,70,heat_hold"); }
  void step(int temp,int n) {
    for(int i=0;i<n;i++) {
      ms+=1000;
      c.observe(temp,ms);
      c.window_mode.update(goal,true,epoch+ms/1000,false);
      auto cmd=c.heat_decide(profile,map,goal,pos,2768,ms,nullptr,&rates,&delay);
      if(cmd) {if(!pos && *cmd) starts++;pos=*cmd;}
    }
  }
  void boost() {
    assert(c.window_mode.start(observation,goal,707,plan,1413,0,epoch+180,false));
    assert(c.window_mode.report(707)=="on,1620,464,590,72");
    assert(c.report(goal)=="on,70,heat_hold");
    step(707,1);
    assert(c.report(goal)=="on,70,heat_request" && pos==position_for(78,2768));
    assert(c.heat.cutoff(72)==7250 && c.heat.wait_seconds(ms)==0);
  }
};
int main() {
  WindowMode m;
  assert(m.report(707)=="off" && m.effective(70)==70);
  assert(WindowMode::estimate(707,464)==590);
  for(const std::string_view bad: {"","off","on,464","on,464,1797395401","on,464,1797391799","on,464,0","on,464x,1797394500","on,-501,1797394500","on,1301,1797394500","on,707,1797394500","on,464,1797394500a","on,,1797394500"})
    assert(!m.start(bad,70,707,plan,1410,0,epoch,false));
  for(int goal:{0,56,61,72,75,80})
    assert(!m.start(observation,goal,707,plan,1410,0,epoch,false));
  assert(m.start(observation,71,707,plan,1320,0,epoch,false));
  assert(m.effective(71)==72 && m.effective(70)==70);
  assert(!m.start(observation,71,707,plan,1321,0,epoch+60,false));
  m.update(71,true,epoch+7199,false);
  assert(m.report(707)=="on,1,464,590,72");
  m.update(71,true,epoch+7200,false);
  assert(!m.active());
  auto disabled=plan;
  disabled.enabled=false;
  assert(m.start(observation,70,707,disabled,1410,0,epoch,false));
  m.update(70,true,epoch+86401,false);
  assert(m.report(707)=="on,0,464,590,72");
  m.stop();
  // Cross a repeated hour and a skipped hour before the morning event.
  for(bool summer: {true,false}) {
    assert(m.start(observation,70,707,plan,60,0,epoch,summer));
    const int elapsed=(525-60+(summer?60:-60))*60;
    m.update(70,true,epoch+elapsed-1,!summer);
    assert(m.report(707)=="on,1,464,590,72");
    m.update(70,true,epoch+elapsed,!summer);
    assert(!m.active());
  }
  assert(m.start("on,585,1797394500",70,707,plan,1439,51,epoch,false));
  assert(m.report(707)=="on,9,585,648,71");
  m.update(70,true,epoch+9,false);
  assert(!m.active());
  assert(m.start(observation,70,707,plan,1410,0,epoch,false));
  m.update(70,false,epoch+1,false);
  assert(!m.active());
  Trial t;
  t.boost();
  t.step(707,24);
  t.step(711,15);
  assert(t.pos>0 && t.profile[2]==56 && t.c.heat.cutoff(72)==7250);
  assert(t.c.heat.report(t.profile,t.map,72)=="78,56,5,0");
  t.step(715,15);
  assert(t.pos>0);
  t.step(720,15);
  assert(t.pos>0);
  t.step(725,15);
  assert(t.pos==0 && !t.profile[2] && t.starts==1);
  t.step(732,301);
  assert(t.c.heat.rise(t.profile).tenths==7 && t.c.heat.rise(t.profile).samples==1);
  assert(t.c.heat.cutoff(72)==7250);
  assert((t.profile==HeatProfile{160,15,0}) && (t.rates==HeatRates{85,22,15}));
  assert((t.delay==HeatResponse{33,3}) && t.map==HeatMap{});
  t.step(701,90);
  assert(t.starts==2 && t.pos>0 && t.c.heat.wait_seconds(t.ms)==0);
  Trial warmed=t;
  warmed.step(719,15);
  assert(warmed.pos>0 && warmed.c.heat.cutoff(72)==7250);
  warmed.step(725,15);
  assert(!warmed.pos && !warmed.profile[2]);
  t.c.window_mode.stop();
  t.step(701,1);
  assert(!t.pos && t.goal==70 && !t.profile[2]);
  assert(t.c.heat.cutoff(70)==7050 && t.c.heat.rise(t.profile).samples==15);
  assert(t.c.window_mode.start(observation,70,701,plan,1428,0,epoch+1082,false));
  t.step(701,1);
  assert(t.c.heat.cutoff(72)==7250 && t.c.heat.rise(t.profile).samples==0);
  assert(t.c.report(70)=="on,70,heat_request" && t.pos>0 && t.starts==3);
  Trial same;
  same.boost();
  same.c.set_goal(same.goal,72,true);
  same.step(707,1);
  assert(!same.pos && !same.profile[2]);
  Trial partial;
  partial.boost();
  partial.step(707,20);
  partial.step(725,30);
  assert(!partial.pos);
  partial.c.window_mode.stop();
  partial.step(723,310);
  assert((partial.profile==HeatProfile{160,15,0}) && partial.c.heat.rise(partial.profile).samples==15);
  Trial scheduled;
  scheduled.boost();
  scheduled.c.set_goal(scheduled.goal,65,true);
  scheduled.step(707,1);
  assert(!scheduled.pos && scheduled.goal==65 && !scheduled.c.window_mode.active());
  Trial expired;
  expired.boost();
  expired.c.window_mode.update(70,true,epoch+1800,false);
  expired.step(707,1);
  assert(!expired.pos && expired.goal==70 && !expired.c.window_mode.active());
  Trial fault;
  fault.boost();
  fault.c.observe({},fault.ms+1000);
  auto down=fault.c.heat_decide(fault.profile,fault.map,70,fault.pos,2768,fault.ms+1000,"probe",&fault.rates,&fault.delay);
  assert(down && *down==0 && fault.profile[2]<0 && !fault.c.window_mode.active());
  // Simulate a rising room temperature up to the boosted cutoff.
  HeatProfile recorded{160,15,0};
  HeatMap map{};
  HeatCycle replay;
  replay.restart(0);
  auto up=replay.decide(recorded,map,72,0,2768,30000,7000,7000,true,nullptr,{},true);
  assert(up && replay.cutoff(72)==7250);
  for (int i=1; i<=83; ++i) {
    HeatTrend trend;
    trend.rate=180;
    trend.rates=&t.rates;
    assert(!replay.decide(recorded,map,72,*up,2768,30000+i*1000,7000+3*i,7000,true,nullptr,trend,true));
  }
  assert(replay.cutoff(72)==7250);
  assert(replay.decide(recorded,map,72,*up,2768,114000,7250,7100,true,nullptr,{},true)==0);
  std::cout<<"Window calibration, weather, schedule, DST, independent learning, timer, manual stop and probe fault passed.\n";
}
