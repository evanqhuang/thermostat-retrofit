#pragma once

#include "history_flash.h"
#include "esphome/components/web_server_base/web_server_base.h"
#include "esphome/core/helpers.h"

namespace thermostat {

class HistoryServer final : public AsyncWebHandler {
 public:
  HistoryFlash flash;

  void record(const Reading &row, bool idle, uint32_t now) {
    {
      esphome::LockGuard lock(mutex_);
      if (!started_) {
        if (!idle) return;
        flash.restore(log_, row.stamp);
        log_.restore_heat_wait(regulator.heat,row.stamp,now);
        started_ = true;
      }
      log_.record(row);
    }
    // The main loop is the only writer. HTTP readers use the mutex above.
    flash.checkpoint(log_, idle, row.stamp);
  }

  std::string storage() const { return flash.report(log_.latest); }

  bool canHandle(AsyncWebServerRequest *request) const override {
    if (request->method() != HTTP_GET) return false;
    char url[AsyncWebServerRequest::URL_BUF_SIZE];
    return request->url_to(url) == "/history.csv";
  }

  void handleRequest(AsyncWebServerRequest *request) override {
    httpd_req_t *req = *request;
    httpd_resp_set_type(req, "text/csv");
    httpd_resp_set_hdr(req, "Cache-Control", "no-store");
    TemperatureLog::Cursor cursor;
    {
      esphome::LockGuard lock(mutex_);
      cursor = log_.cursor();
    }
    char chunk[640];
    size_t used = 0;
    for (;;) {
      Reading row;
      {
        esphome::LockGuard lock(mutex_);
        if (!log_.next(cursor, row)) break;
      }
      const auto length = row.csv(chunk + used, sizeof(chunk) - used);
      if (length <= 0 || size_t(length) >= sizeof(chunk) - used) break;
      used += length;
      if (sizeof(chunk) - used < 48) {
        if (httpd_resp_send_chunk(req, chunk, used) != ESP_OK) return;
        used = 0;
      }
    }
    if (used && httpd_resp_send_chunk(req, chunk, used) != ESP_OK) return;
    httpd_resp_send_chunk(req, nullptr, 0);
  }

 private:
  esphome::Mutex mutex_;
  TemperatureLog log_;
  bool started_ = false;
};

inline HistoryServer history_server;

}  // namespace thermostat
