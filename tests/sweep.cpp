#include "heat_cycle.h"
#include <cassert>
#include <iostream>
using namespace thermostat;
int main(){
  int n = 0;
  for(int g=56;g<=80;++g) for(int old=56;old<=80;++old) for(int fast=5000;fast<=8700;fast+=10) {
    HeatMap map{};
    HeatCycle c;
    c.restart(100);
    HeatProfile p{30,3,0};
    const int pos=position_for(old,2983);
    assert(!c.decide(p,map,g,pos,2983,30099,fast,fast,true,nullptr));
    const auto first=c.decide(p,map,g,pos,2983,30100,fast,fast,true,nullptr);
    ++n;
    if(first){
      assert(*first>=position_for(57,2983) && *first<=position_for(78,2983));
      if(*first>pos)assert(fast<=g*100-60 && p[2]>0);
    }
    if(p[2]>0){
      const int running=first.value_or(pos);
      auto normal=c;
      auto profile=p;
      assert(normal.decide(profile,map,g,running,2983,55100,g*100,g*100,true,nullptr)==124);
      auto stop=c.decide(p,map,g,running,2983,30200,0,0,false,"probe");
      assert(stop && *stop==124 && *stop<running && p[2]<0);
      assert(!c.decide(p,map,g,*stop,2983,9900000,fast,fast,true,nullptr));
    }
  }
  std::cout<<n<<" startup/temperature/position cases passed, with forced probe loss on every active request.\n";
}
