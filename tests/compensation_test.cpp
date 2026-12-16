#include "rack_memory.h"
#include "heat_cycle.h"
#include <cassert>
#include <cstring>
#include <iostream>
#include <vector>
using namespace thermostat;
using namespace esphome;
constexpr int S=2768;
const BacklashCurve nominal{};
void seed(int stage, int travel, int motor, float dial, int old=-1, int offset=0) {
  RackState v{stage,travel,motor,dial};
  std::memcpy(flash.data(),&v,sizeof(v));
  if(old>=0){flash[1]=old;flash[2]=offset;flash[3]=2;}
  present=true;
}
void migration() {
  RackMemory rack;
  seed(1,0,-2963,56);
  assert(rack.load()->position==-2963);
  assert(rack.drive().report(-2963)=="42,31,36,-1");
  assert(rack.drive().target(-2963,-2951)==-2951);
  assert(!rack.tune(-2963,0,nominal));
  seed(2,S,0,56,36);
  auto state=rack.load();
  assert(state && state->span==S && state->position==0 && state->dial==56);
  assert(rack.drive().report(0)=="42,31,36,42");
  seed(2,S,0,56,0);
  assert(rack.load() && rack.drive().report(0)=="0,0,0,0");
  seed(2,S,2123,75,50,17);
  assert(rack.load() && rack.drive().report(2123)=="50,50,50,50");
  assert(rack.drive().position(2123)==2106);
  for(int face=0;face<=36;face++) {
    seed(2,S,1000+face,65,36,face);
    auto s=rack.load();
    assert(s && s->position==1000+face && s->span==S);
    auto band=rack.drive().band(rack.drive().position(s->position));
    assert(s->position>=band.cool && s->position<=band.warm);
    if(!face)assert(band.cool==s->position);
    if(face==36)assert(band.warm==s->position);
  }
  seed(2,S,S,80,36,36);
  assert(rack.load() && rack.drive().position(S)==rack.drive().span());
  assert(rack.tune(S,S,{31,17,63}));
  assert(rack.load()->position==S && rack.drive().report(S)=="31,17,63,63");
  assert(rack.save_idle({0,0,0,56}) && rack.save_idle({1,0,0,56}));
  assert(rack.save_idle({2,S,S,80}) && rack.load()->position==S);
  assert(rack.drive().report(S)=="31,17,63,63");
  assert(!rack.tune(S,S,{-1,0,0}) && !rack.tune(S,S,{1,0,97}));
  fail_save=true;
  assert(!rack.tune(S,S,nominal) && rack.drive().report(S)=="31,17,63,63");
  assert(!rack.before_move(S));
  fail_save=false;
  assert(rack.before_move(S) && !rack.tune(S,S,nominal));
  assert(!RackMemory{}.load());
  fail_sync=true;
  assert(!rack.save_idle({2,S,0,56}));
  fail_sync=false;
  assert(!rack.load());
  seed(2,S,0,56,36,3);
  assert(!rack.load());
  seed(2,S,0,56,36);
  assert(rack.load());
  assert(rack.save_idle({2,S,0,56}));
  flash[12]=255;assert(!rack.load());
  assert(BacklashCurve::parse("42,31,36").value()==nominal);
  for(auto bad:{"","0,,1","97,0,0","1,2,3,4","-1,2,3","1,2","4,05,6 ","0.4,1,3","100,3,2"})
    assert(!BacklashCurve::parse(bad));
  std::cout<<"Legacy calibration, curve migration, disabled/manual tuning, flash errors and malformed input passed\n";
}
int main(){
  migration();
  size_t paths=0, counts=0;
  std::vector<BacklashCurve> curves={nominal,{0,0,0},{96,0,96},{0,96,0},{0,0,96},{96,96,0},{38,45,27}};
  for(int i=0;i<=96;i++)curves.push_back(BacklashCurve::flat(i));
  for(auto c:curves) {
    const int span=S-c.reserve();
    Backlash model;
    model.restore(S,0,c,0);
    assert(model.span()==span && model.band(0).cool==0 && model.band(span).warm==S);
    for(int p=0;p<=span;++p) {
      auto b=model.band(p);
      if(p) {
        const auto prev=model.band(p-1);
        assert(b.warm>prev.warm && b.cool>prev.cool && b.cool<=prev.warm+1);
      }
      assert(b.gap()>=0 && b.gap()<=96 && b.warm<=S && b.cool>=0);
      if(c==nominal) {
        const double f=56+24.*p/span;
        const double expected=f<=65?42-11*(f-56)/9:f<76?31+5*(f-65)/11:36;
        assert(std::abs(expected-b.gap())<.504);
      }
      model.restore(S,0,c,0);
      assert(model.position(b.warm)==p);
      model.restore(S,S,c,c.reserve());
      assert(model.position(b.cool)==p);
      counts++;
    }
    for(int f=56;f<=80;f++) {
      const int start=position_for(f,span);
      auto b=model.band(start);
      for(int raw:{b.cool,b.warm,(b.cool+b.warm)/2}){
        model.restore(S,raw,c,raw-start);
        for(int to=56;to<=80;to++){
          int dest=position_for(to,span);
          auto target=model.band(dest);
          const int motor=model.target(raw,dest);
          assert(motor==(to<f ? target.cool : to>f ? target.warm : raw));
          assert(model.position(motor)==dest && model.dial(motor)==to);
          assert(motor>=0 && motor<=S);
          const int correction=model.corrected_motor(raw,to);
          assert(correction>=target.cool && correction<=target.warm);
          paths++;
        }
      }
    }
  }
  std::cout<<counts<<" pointer bands, "<<paths<<" motion and correction targets passed\n";
  RackMemory rack;
  seed(2,S,0,56,36);
  assert(rack.load());
  auto &drive=rack.drive();
  int m=0,p=0;
  uint32_t seedval=777;
  // Independent mechanical replay: move one half-step at a time, advance
  // the pointer only when a face passes it, and periodically interrupt.
  for(int j=0;j<8000;++j){
    seedval=seedval*1664525u+1013904223u;
    if(j%67==0){
      auto curve=curves[(seedval>>16)%curves.size()];
      if(rack.pending()){
        assert(!rack.tune(m,S,curve));
        assert(rack.save_idle({2,S,m,float(drive.dial(m))}));
      }
      assert(rack.tune(m,S,curve));
      p=drive.position(m);
      assert(rack.load()->position==m && drive.position(m)==p && drive.curve()==curve);
    }
    int goal=jog_target(2,drive.span(),p,int(seedval%301)-150);
    int dest=drive.target(m,goal);
    assert(rack.before_move(m));
    int n=j%3 ? std::abs(dest-m) : int((seedval>>16)%100);
    while(n-->0 && m!=dest){
      m+=dest>m ? 1 : -1;
      auto b=drive.band(p);
      if (m>b.warm)++p;
      if (m<b.cool)--p;
      assert(drive.position(m)==p);
    }
    if(m==dest)assert(p==goal);
    if(j%4) {
      assert(rack.save_idle({2,S,m,float(drive.dial(m))}));
      assert(rack.load()->position==m && drive.position(m)==p);
    }
  }
  assert(rack.save_idle({2,S,m,float(drive.dial(m))}));
  assert(rack.tune(m,S,nominal));
  for(int dial : {56,65,70,76,80}){
    int motor=drive.corrected_motor(m,dial);
    assert(rack.correct(m,S,dial,motor));
    assert(rack.load()->position==motor && drive.dial(motor)==dial);
    m=motor;
    std::cout<<dial<<" F  "<<drive.report(m)<<"\n";
  }
  Backlash hw;
  hw.restore(S,0,nominal,0);
  HeatCycle heat;
  HeatProfile hp{};
  HeatMap map{};
  heat.restart(100);
  auto warm=heat.decide(hp,map,70,0,hw.span(),30100,6300,6300,true,nullptr);
  assert(warm && *warm>0);
  int high=hw.target(0,*warm);
  hw.settle(high);
  auto cool=heat.decide(hp,map,70,hw.position(high),hw.span(),30200,0,0,false,"probe");
  assert(cool && *cool==0);
  int low=hw.target(high,*cool);
  assert(low==0 && heat.returning(hw.start_position(),hw.position(low)) && hw.dial(low)==56);
  std::cout<<"8000 interrupted/continuous jogs, idle reloads, Auto request and probe fault release passed\n";
}
