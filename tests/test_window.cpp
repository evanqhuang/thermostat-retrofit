#include "temperature_log.h"
#include <cassert>
#include <iostream>
using namespace thermostat;
static const auto plan=parse_plan("1,0,65,525,75,570,70").value();
constexpr uint32_t epoch=1797395400; // 23:30 EST
struct Trial {
  RoomControl c{desk_offsets};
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
  void open_window() {
    assert(c.window_mode.start("on",goal,plan,1413,0,epoch+180,false));
    assert(c.window_mode.report()=="on,1620,,,70");
    assert(c.report(goal)=="on,70,heat_hold");
    step(707,1);
    assert(c.report(goal)=="on,70,heat_request" && pos==position_for(75,2768));
    assert(c.heat.cutoff(70)==7050 && c.heat.wait_seconds(ms)==0);
  }
};
int main() {
  // Only the controller's own live request can use a nonzero release marker.
  Trial eligibility;
  auto &heat = eligibility.c.heat;
  assert(heat.can_start_window(eligibility.profile,70));
  assert(!heat.can_start_window({160,15,56},70));
  assert(!heat.can_start_window({160,15,-1},70));
  assert(!heat.can_start_window(eligibility.profile,0));
  eligibility.step(670,90);
  assert(heat.can_start_window(eligibility.profile,70) && eligibility.profile[2]==56);
  assert(!heat.can_start_window({160,15,0},70));
  heat.interrupt();
  assert(!heat.can_start_window(eligibility.profile,70));
  heat.restart(0);
  assert(!heat.can_start_window(eligibility.profile,70));

  WindowMode m;
  assert(m.report()=="off");
  for (const std::string_view bad : {"", "off", "on,464,1797394500", "on,", "ON"})
    assert(!m.start(bad,70,plan,1410,0,epoch,false));
  for (int goal : {0,low_f-1,high_f+1})
    assert(!m.start("on",goal,plan,1410,0,epoch,false));
  assert(!m.start("on",70,plan,1440,0,epoch,false));
  assert(!m.start("on",70,plan,1410,60,epoch,false));
  assert(!m.start("on",70,plan,1410,0,0,false));
  for (int goal=low_f; goal<=high_f; ++goal) {
    assert(m.start("on",goal,plan,1320,0,epoch,false));
    assert(!m.start("on",goal,plan,1321,0,epoch+60,false));
    m.update(goal,true,epoch+7199,false);
    assert(m.report()=="on,1,,,"+std::to_string(goal));
    m.update(goal,true,epoch+7200,false);
    assert(!m.active());
  }
  assert(m.start("on",75,plan,1410,0,epoch,false));
  m.update(75,true,epoch-1,false);
  assert(!m.active());
  auto disabled=plan;
  disabled.enabled=false;
  assert(m.start("on",70,disabled,1410,0,epoch,false));
  m.update(70,true,epoch+86401,false);
  assert(m.report()=="on,0,,,70");
  m.stop();
  // Cross a repeated hour and a skipped hour before the morning event.
  for(bool summer: {true,false}) {
    assert(m.start("on",70,plan,60,0,epoch,summer));
    const int elapsed=(525-60+(summer?60:-60))*60;
    m.update(70,true,epoch+elapsed-1,!summer);
    assert(m.report()=="on,1,,,70");
    m.update(70,true,epoch+elapsed,!summer);
    assert(!m.active());
  }
  assert(m.start("on",70,plan,1439,51,epoch,false));
  assert(m.report()=="on,9,,,70");
  m.update(70,true,epoch+9,false);
  assert(!m.active());
  assert(m.start("on",70,plan,1410,0,epoch,false));
  m.update(70,false,epoch+1,false);
  assert(!m.active());
  // At a 75 F target, open reads 73.8 F. Heating must continue past 72 F.
  RoomControl high{desk_offsets};
  HeatProfile high_profile{};
  HeatMap high_map{};
  high.resume(0);
  for (int i=1; i<=60; ++i) high.observe(750,i*1000);
  assert(high.window_mode.start("on",75,plan,1410,0,epoch,false));
  auto raised=high.heat_decide(high_profile,high_map,75,0,2768,60000);
  assert(raised && *raised==position_for(80,2768) && high.offset_tenths()==-12);
  for (int i=61; i<=75; ++i) high.observe(766,i*1000);
  assert(!high.heat_decide(high_profile,high_map,75,*raised,2768,75000));
  for (int i=76; i<=90; ++i) high.observe(767,i*1000);
  assert(high.heat_decide(high_profile,high_map,75,*raised,2768,90000)==0);

  // A 74 F target with the window open uses the corrected room reading.
  RoomControl at74{desk_offsets};
  HeatProfile p74{};
  HeatMap m74{};
  at74.resume(0);
  for (int i=1;i<=60;++i) at74.observe(747,i*1000);
  assert(at74.window_mode.start("on",74,plan,1410,0,epoch,false));
  const auto call74=at74.heat_decide(p74,m74,74,0,2768,60000);
  assert(call74 && *call74==position_for(79,2768) && at74.offset_tenths()==-12);
  for (int i=61;i<=75;++i) at74.observe(756,i*1000);
  assert(!at74.heat_decide(p74,m74,74,*call74,2768,75000));
  for (int i=76;i<=90;++i) at74.observe(757,i*1000);
  assert(at74.heat_decide(p74,m74,74,*call74,2768,90000)==0 && !p74[2]);

  // With a 70 F target the open correction gives 69.5 F at a 70.7 F wall.
  // It reaches the normal 70.5 F cutoff when the wall reaches 71.7 F.
  Trial t;
  t.open_window();
  t.step(707,24);
  t.step(711,15);
  assert(t.pos>0 && t.profile[2]==56 && t.c.heat.cutoff(70)==7050);
  assert(t.c.heat.report(t.profile,t.map,70)=="75,56,5,0");
  t.step(715,15);
  assert(t.pos>0);
  t.step(716,15);
  assert(t.pos>0);
  t.step(717,15);
  assert(t.pos==0 && !t.profile[2] && t.starts==1);
  t.step(724,301);
  assert(t.c.heat.rise(t.profile).tenths==7 && t.c.heat.rise(t.profile).samples==1);
  assert(t.c.heat.cutoff(70)==7050);
  assert((t.profile==HeatProfile{160,15,0}) && (t.rates==HeatRates{85,22,15}));
  assert((t.delay==HeatResponse{33,3}) && t.map==HeatMap{});
  t.step(701,90);
  assert(t.starts==2 && t.pos>0 && t.c.heat.wait_seconds(t.ms)==0);
  Trial warmed=t;
  warmed.step(716,15);
  assert(warmed.pos>0 && warmed.c.heat.cutoff(70)==7050);
  warmed.step(717,15);
  assert(!warmed.pos && !warmed.profile[2]);
  t.c.window_mode.stop();
  t.step(701,1);
  assert(!t.pos && t.goal==70 && !t.profile[2]);
  assert(t.c.heat.cutoff(70)==7050 && t.c.heat.rise(t.profile).samples==15);
  const auto elapsed=t.ms/1000;
  assert(t.c.window_mode.start("on",70,plan,1410+elapsed/60,elapsed%60,epoch+elapsed,false));
  t.step(701,1);
  assert(t.c.heat.cutoff(70)==7050 && t.c.heat.rise(t.profile).samples==0);
  assert(t.c.report(70)=="on,70,heat_request" && t.pos>0 && t.starts==3);
  Trial same;
  same.open_window();
  same.c.set_goal(same.goal,72,true);
  assert(same.c.window_mode.active());
  same.step(707,1);
  assert(same.pos==position_for(79,2768) && same.starts==1);
  assert(same.profile[2]>0 && same.c.window_mode.active());
  assert(same.c.window_mode.report()=="on,1618,,,72");
  same.c.set_goal(same.goal,65,true);
  same.step(707,1);
  assert(!same.pos && !same.profile[2] && same.c.window_mode.active());
  assert(same.c.window_mode.report()=="on,1617,,,65");
  Trial partial;
  partial.open_window();
  partial.step(707,20);
  partial.step(725,30);
  assert(!partial.pos);
  partial.c.window_mode.stop();
  partial.step(723,310);
  assert((partial.profile==HeatProfile{160,15,0}) && partial.c.heat.rise(partial.profile).samples==15);
  Trial scheduled;
  scheduled.open_window();
  scheduled.c.set_scheduled_goal(scheduled.goal,65,true);
  scheduled.step(707,1);
  assert(!scheduled.pos && scheduled.goal==65 && !scheduled.c.window_mode.active());
  Trial same_schedule;
  same_schedule.open_window();
  same_schedule.c.set_scheduled_goal(same_schedule.goal,70,true);
  assert(!same_schedule.c.window_mode.active());
  Trial disabled_auto;
  disabled_auto.open_window();
  disabled_auto.c.set_goal(disabled_auto.goal,0);
  assert(!disabled_auto.c.window_mode.active());

  // Switching corrections during a call preserves the request until the
  // corrected temperature reaches the cutoff in either direction.
  Trial toggled;
  toggled.open_window();
  toggled.step(680,15);
  toggled.c.window_mode.stop();
  toggled.step(680,1);
  assert(toggled.pos && toggled.profile[2]>0 && toggled.starts==1);
  toggled.step(681,15);
  assert(!toggled.pos && !toggled.profile[2]);
  Trial opened;
  opened.step(670,90);
  assert(opened.pos && opened.profile[2]>0);
  assert(opened.c.window_mode.start("on",opened.goal,plan,1413,0,epoch+180,false));
  opened.step(670,1);
  assert(opened.pos && opened.profile[2]>0 && opened.starts==1);
  opened.step(717,15);
  assert(!opened.pos && !opened.profile[2]);

  // Window switching and a stationary room must keep the call active.
  for (bool close : {true,false}) {
    Trial stationary;
    if (close) {
      stationary.open_window();
      stationary.step(670,700);
      stationary.c.window_mode.stop();
    } else {
      stationary.step(670,790);
      assert(stationary.c.window_mode.start("on",stationary.goal,plan,1413,0,epoch+970,false));
    }
    stationary.step(670,1500);
    assert(stationary.profile[2]>0 && stationary.pos>0 && stationary.starts==1);
    assert(stationary.map==HeatMap{});
    assert(stationary.profile[1]==15);
  }

  // A real wall-temperature rise remains visible when opening the window
  // lowers the corrected reading.
  Trial rising;
  rising.step(670,90);
  assert(rising.pos && rising.profile[2]>0);
  assert(rising.c.window_mode.start("on",rising.goal,plan,1413,0,epoch+270,false));
  for (int i=1; i<=720; ++i) rising.step(670+i*40/720,1);
  rising.step(710,500);
  assert(rising.pos && rising.profile[2]>0 && rising.starts==1);

  Trial expired;
  expired.open_window();
  expired.c.window_mode.update(70,true,epoch+1800,false);
  expired.step(707,1);
  assert(!expired.pos && expired.goal==70 && !expired.c.window_mode.active());
  Trial fault;
  fault.open_window();
  fault.c.observe({},fault.ms+1000);
  auto down=fault.c.heat_decide(fault.profile,fault.map,70,fault.pos,2768,fault.ms+1000,"probe",&fault.rates,&fault.delay);
  assert(down && *down==0 && fault.profile[2]<0 && !fault.c.window_mode.active());
  // Simulate a rising room temperature up to the ordinary cutoff.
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
  std::cout<<"Local window offsets, full target range, schedule, DST, independent learning, timer, manual stop and probe fault passed.\n";
}
