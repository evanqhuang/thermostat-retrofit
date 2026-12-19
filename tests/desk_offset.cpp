#include "temperature_log.h"
#include <cassert>
#include <iostream>
using namespace thermostat;

int main() {
  RoomProbe probe;
  const RoomReference ref{2692,736};
  probe.sample(2.692f,10);
  const int closed = regulator.offset_tenths();
  const int open = desk_offsets.from_wall(true);
  static_assert(desk_offsets.baseline == 24);
  static_assert(desk_offsets.window_offset(false) == 0);
  static_assert(desk_offsets.window_offset(true) == -36);
  static_assert(DeskOffsets{30,-36}.from_wall(true) == -6);
  assert(closed == 24 && open == -12);
  assert(probe.calibrated_tenths(ref,10)==736);
  assert(probe.desk_tenths(ref,10,closed)==760);
  assert(probe.report(ref,10,closed)=="matched,2692,760,736");
  assert(probe.report(ref,10,open)=="matched,2692,724,736");
  assert(!probe.desk_tenths({},10,closed));
  assert(probe.report({},10,closed)==probe.report({},10,open));
  assert(!probe.desk_tenths(ref,5011,closed));
  assert(probe.report(ref,5011,closed)=="unavailable,-1,,736");
  for(int mv=2370;mv<2940;mv+=5) {
    RoomProbe p;
    p.sample(mv/1000.f,10);
    const auto wall=p.calibrated_tenths(ref,10);
    // Both modes must reproduce the original wall-relative corrections at
    // every voltage, including points far from the thermometer match.
    assert(wall && p.desk_tenths(ref,10,closed)==*wall+24);
    assert(p.desk_tenths(ref,10,open)==*wall-12);
    for(int offset : {closed,open}) {
      const auto desk=p.desk_tenths(ref,10,offset);
      assert(wall && desk && *desk-*wall==offset);
      assert(p.report(ref,10,offset)=="matched,"+std::to_string(mv)+","+std::to_string(*desk)+",736");
    }
  }
  probe.sample(0,20);
  assert(!probe.desk_tenths(ref,20,closed) && probe.report(ref,20,closed)=="low,0,,736");
  assert(!regulator.valid_wall(1101) && !regulator.valid_wall(1090) && !regulator.valid_wall({}));

  // Stable 72.0 wall. Toggle at 72 without weather. No 3.6 F step in the trend.
  constexpr int span=2768, goal=72;
  HeatRates rates{85,22,15};
  HeatResponse delay{33,3};
  HeatProfile profile{160,15,0};
  HeatMap map{};
  const auto plan=parse_plan("1,0,68,480,75,570,70").value();
  const uint32_t epoch=1797395400;
  regulator.resume(0);
  for(int i=1;i<=180;++i) {
    regulator.observe(720,i*1000);
    assert(!regulator.heat_decide(profile,map,goal,0,span,i*1000,nullptr,&rates,&delay));
  }
  assert(regulator.diagnostics(180000,goal,rates,&delay)=="0,0,7250,85,22,15,33,7440,3");
  assert(regulator.window_mode.start("on",goal,plan,1410,0,epoch,false));
  assert(regulator.offset_tenths()==-12);
  assert(regulator.window_mode.report()=="on,1800,,,72");
  assert(regulator.diagnostics(180000,goal,rates,&delay)=="0,0,7250,85,22,15,33,7080,3");
  const auto up=regulator.heat_decide(profile,map,goal,0,span,180000,nullptr,&rates,&delay);
  assert(up && *up==position_for(78,span));
  for(int i=181;i<=200;++i) {
    regulator.observe(720,i*1000);
    assert(!regulator.heat_decide(profile,map,goal,*up,span,i*1000,nullptr,&rates,&delay));
    assert(regulator.trend(i*1000,&rates,&delay).rate==0);
  }
  regulator.window_mode.update(goal,true,epoch+1800,false);
  assert(regulator.offset_tenths()==24);
  assert(regulator.heat_decide(profile,map,goal,*up,span,200000,nullptr,&rates,&delay)==0);
  assert(!regulator.heat_decide(profile,map,goal,0,span,201000,nullptr,&rates,&delay));
  assert(regulator.diagnostics(201000,goal,rates,&delay)=="0,0,7250,85,22,15,33,7440,3");
  assert((profile==HeatProfile{160,15,0}) && (rates==HeatRates{85,22,15}));
  assert((delay==HeatResponse{33,3}) && map==HeatMap{});
  const auto rec=reading_at(epoch,744,goal,RoomHistory{1},68,0,span,&profile,5);
  assert(rec.room==744 && rec.target==72 && rec.trim==16 && rec.count==15);

  // A 65.7 wall reads 68.1 closed. Use the original 66 F lookup bucket.
  map[66-low_f]={77,14,56,7,0};
  auto &cycle=regulator.heat;
  auto request=cycle.decide(profile,map,69,0,span,202000,6810,6810,true,nullptr,{},false,closed);
  assert(request && *request==position_for(77,span));
  assert(cycle.decide(profile,map,69,*request,span,233000,6950,6850,true,nullptr,{},false,closed)==0);
  assert(!cycle.decide(profile,map,69,0,span,413000,6900,6900,true,nullptr,{},false,closed));
  cycle.decide(profile,map,69,0,span,533000,6900,6900,true,nullptr,{},false,closed);
  assert(HeatDials::read(map,66).calls==15 && HeatDials::read(map,68).calls==0);
  assert(HeatDials::read(map,67).releases==1 && HeatDials::read(map,66).releases==7);
  map[69-low_f]={77,2,56,1,0};
  assert(cycle.decide(profile,map,69,0,span,534000,6810,6810,true,nullptr,{},true,open)==position_for(77,span));
  std::cout<<"Passed open and closed offsets, switching, trends, faults and wall-indexed dial history.\n";
}
