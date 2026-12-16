#include "temperature_log.h"
#include <cassert>
#include <iostream>
using namespace thermostat;
int main(){
  RoomProbe probe;
  RoomReference ref{2692,709};
  const auto initial=ref;
  probe.sample(2.692f,10);
  assert(probe.calibrated_tenths(ref,10)==709);
  assert(probe.desk_tenths(ref,10)==697);
  assert(probe.report(ref,10)=="matched,2692,697,709");
  assert(!probe.desk_tenths({},10));
  assert(!probe.desk_tenths(ref,5011));
  assert(probe.report(ref,5011)=="unavailable,-1,,709");
  assert(WindowMode::estimate(707,464)==590);
  for(int mv=2370;mv<2940;mv+=5){
    RoomProbe p;
    p.sample(mv/1000.f,10);
    auto wall=p.calibrated_tenths(ref,10), desk=p.desk_tenths(ref,10);
    assert(wall && desk && *wall-*desk==12);
    assert(p.report(ref,10)=="matched,"+std::to_string(mv)+","+std::to_string(*desk)+",709");
  }
  probe.sample(0,20);
  assert(!probe.desk_tenths(ref,20) && probe.report(ref,20)=="low,0,,709");
  assert(initial==ref);
  RoomProbe paired;
  const RoomReference paired_ref{2694,707};
  paired.sample(2.694f,10);
  assert(paired.desk_tenths(paired_ref,10)==695);
  assert(paired.report(paired_ref,10)=="matched,2694,695,707");
  HeatRates rates{85,22,15};
  HeatResponse delay{33,3};
  HeatProfile profile{160,15,0};
  HeatMap map{};
  map[68-low_f]={77,1,0,0,0};
  map[69-low_f]={77,14,56,7,0};
  map[70-low_f]={0,0,56,4,0};
  const auto before=map;
  regulator.resume(0);
  for(int i=1;i<=180;i++){
    regulator.observe(700,i*1000);
    assert(!regulator.heat_decide(profile,map,68,0,2768,i*1000,nullptr,&rates,&delay));
  }
  assert(regulator.diagnostics(180000,68,rates,&delay)=="0,0,6850,85,22,15,33,7000,3");
  assert((profile==HeatProfile{160,15,0}) && (rates==HeatRates{85,22,15}) && (delay==HeatResponse{33,3}) && map==before);
  const auto rec=reading_at(1797397200,700,68,RoomHistory{1},68,0,2768,&profile,5);
  assert(rec.room==700 && rec.target==68 && rec.trim==16 && rec.count==15);
  // At 68.1 F corrected the wall is 69.3 F. Distinguish that row from its neighbor.
  map[68-low_f]={};
  auto& cycle=regulator.heat;
  const auto up=cycle.decide(profile,map,69,0,2768,181000,6810,6810,true,nullptr);
  assert(up && *up==position_for(77,2768));
  assert(cycle.decide(profile,map,69,*up,2768,212000,6950,6850,true,nullptr)==0);
  assert(!cycle.decide(profile,map,69,0,2768,392000,6900,6900,true,nullptr));
  cycle.decide(profile,map,69,0,2768,512000,6900,6900,true,nullptr);
  assert(HeatDials::read(map,69).calls==15 && HeatDials::read(map,68).calls==0);
  assert(HeatDials::read(map,71).releases==1 && HeatDials::read(map,70).releases==4 && HeatDials::read(map,69).releases==7);
  std::cout<<"PASS probe, offset, faults, Auto, history, saved learning, wall-indexed reads/writes.\n";
}
