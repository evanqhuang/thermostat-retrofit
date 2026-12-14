#pragma once
#include <cstdint>
#include <cassert>
#include <cstring>
#include <map>
#include <string>
#include <vector>
using nvs_handle_t = uint32_t;
constexpr int ESP_OK=0, ESP_ERR_NVS_NOT_FOUND=1, NVS_READWRITE=2;
struct nvs_stats_t { unsigned available_entries; };
inline unsigned free_space=13000, writes=0;
inline bool fail_open=false,fail_set=false,fail_commit=false,bad_readback=false;
using Store=std::map<std::string,std::vector<uint8_t>>;
inline Store durable, queue;
inline int nvs_open(const char *name,int flags,nvs_handle_t *out) {
  assert(!strcmp(name,"tempchart1") && flags==NVS_READWRITE);
  if (fail_open) return -1;
  *out=1;return ESP_OK;
}
inline int nvs_get_stats(const char *,nvs_stats_t *stats) {stats->available_entries=free_space;return ESP_OK;}
inline int nvs_get_blob(nvs_handle_t h,const char *k,void *to,size_t *len) {
  assert(h==1);
  if(!durable.count(k)) return ESP_ERR_NVS_NOT_FOUND;
  const auto &v=durable[k];
  if(v.size()>*len) return -1;
  memcpy(to,v.data(),v.size()); *len=v.size();
  if (bad_readback) static_cast<uint8_t*>(to)[12]^=1;
  return ESP_OK;
}
inline int nvs_set_blob(nvs_handle_t h,const char *k,const void *from,size_t len) {
  assert(h==1 && strlen(k)==4 && (*k=='h' || *k=='n') && len==184);
  if(fail_set) return -1;
  auto *p=static_cast<const uint8_t*>(from);
  queue[k]={p,p+len};++writes;
  return ESP_OK;
}
inline int nvs_commit(nvs_handle_t h) {
  assert(h==1);
  if(fail_commit)return -1;
  for(auto &it:queue) durable[it.first]=it.second;
  queue.clear();
  return ESP_OK;
}
