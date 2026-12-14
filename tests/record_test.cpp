#include "temperature_log.h"
#include <cassert>
#include <iostream>
#include <string>
using namespace thermostat;

std::string csv(const Reading &r) {
  char out[48];
  const int len = r.csv(out, sizeof(out));
  assert(len>0 && len<int(sizeof(out)));
  return out;
}

int main() {
  constexpr uint32_t at=1797210000;
  RoomHistory h{};
  TemperatureLog log{};
  Reading row;
  auto cursor = log.cursor();
  assert(!log.next(cursor,row));
  auto r = reading_at(at,715,0,h,70,621,2983);
  assert(csv(r)=="1797210000,715,70,610,0,,0\n");
  log.record(r);
  log.record(reading_at(at+5,718,0,h,70,660,2983));
  cursor=log.cursor();
  assert(log.next(cursor,row) && row.room==715 && !log.next(cursor,row));
  assert(csv(reading_at(at,{},0,h,0,2,0))=="1797210000,,,,0,,0\n");
  assert(csv(reading_at(at,690,67,h,70,2983,2983))=="1797210000,690,67,800,1,,0\n");
  auto &learn=regulator.learning;
  learn.command(h,"heat");
  learn.moved(h,70,1500,1600,600,0);
  learn.track(h,70,1600,2400,0,60000);
  learn.track(h,70,1600,2400,0,1860000);
  assert(csv(reading_at(at,700,70,h,56,1600,2400))=="1797210000,700,70,720,2,,1\n");
  learn.moved(h,70,1500,1600,600,2000000);
  learn.track(h,70,1600,2400,0,2060000);
  learn.track(h,70,1600,2400,0,3860000);
  assert(csv(reading_at(at,700,70,h,56,1600,2400))=="1797210000,700,70,720,2,20,2\n");
  assert(csv(reading_at(at,700,69,h,56,1600,2400))=="1797210000,700,69,720,2,,0\n");
  learn.command(h,"cool");
  assert(csv(reading_at(at,700,70,h,56,1600,2400))=="1797210000,700,70,720,3,,0\n");

  // More than a full ring, including automatic correction and a cold restart gap.
  constexpr int total=8*1440;
  for(int minute=1; minute<=total; ++minute) {
    const int mod=minute%1440;
    const int goal=mod>=530 ? 70 : 56;
    const int mode=minute>total-1100 ? 3 : 2;
    const int offset=mode==3 ? -1 : minute>total-2600 ? 2 : 1;
    const int dial=std::max(56,goal+offset);
    const double temp=mod<530 ? 58+13*std::exp(-mod/150.) : 70-11*std::exp(-(mod-530)/80.);
    if (minute>total-780 && minute<total-720) continue;
    r=reading_at(at+minute*60,std::lround((temp+.45*std::sin(minute/38.))*10),
                 goal,h,goal,(dial-56)*100,2400);
    if(minute>total-950 && minute<total-900) r.room=-1;
    r.mode=mode;
    r.count=2+minute%1440/30;
    r.trim=(dial-goal)*10;
    log.record(r);
  }
  cursor=log.cursor();
  uint32_t last=0;
  int count=0, recent=0;
  while (log.next(cursor,row)) {
    assert(row.stamp>last && log.latest-row.stamp<7*24*3600);
    if (log.latest-row.stamp<3600) ++recent;
    else assert(row.stamp%300==0);
    std::cout<<csv(row);
    ++count;
    last=row.stamp;
  }
  assert(count==2053 && recent==60 && last==log.latest);
  // An HTTP client taking a long time to read can't see a new row in an old position.
  cursor=log.cursor();
  for(int i=0;i<2200;++i){r.stamp+=300;log.record(r);}
  assert(!log.next(cursor,row));
  log.record(reading_at(at,614,0,h,56,0,2400));
  assert(log.latest==r.stamp);
  std::cerr<<"CSV, targets, heat/cool, unknown values, gaps, 7-day rollover and concurrent overwrite passed. "<<count<<" samples.\n";
}
