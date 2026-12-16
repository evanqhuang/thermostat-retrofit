document.title = "Thermostat";
const viewport = document.createElement("meta");
viewport.name = "viewport";
viewport.content = "width=device-width, initial-scale=1";
document.head.append(viewport);
const minF = 56, maxF = 80;
const temperatures = Array.from({length:maxF - minF + 1}, (_, i) =>
  `<option value="${minF+i}">${minF+i}°F</option>`).join("");
document.body.innerHTML = `
<style>
*{box-sizing:border-box}
:root{--ink:#122f30;--muted:#415f60;--line:#cbdad5;--teal:#096558;--soft:#e1eeea;--rust:#9a301e}
body{margin:0;background:#fafbf8;color:var(--ink);font:17px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums}
main{max-width:520px;margin:auto;padding:20px 20px 40px}
header,.row{display:flex;justify-content:space-between;align-items:center;gap:10px}
header{font-size:22px;font-weight:650;letter-spacing:-.6px;margin-bottom:18px}
#connection{font-size:14px;font-weight:550;letter-spacing:0}
#connection:before{content:"";display:inline-block;width:8px;height:8px;margin-right:6px;border-radius:50%;background:var(--rust)}
#connection.online:before{background:var(--teal)}
h1,h2{font-size:22px;letter-spacing:-.5px;line-height:1.2;margin:0}
p{margin:6px 0 14px}
small{font-size:15px;color:var(--muted)}
button{font:inherit;font-weight:600;cursor:pointer;width:100%;min-height:48px;background:var(--teal);color:white;border:0;border-radius:12px;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
button:disabled{opacity:.58;cursor:default}
button:active{transform:scale(.98)}
button[data-jog]{touch-action:none}
.row{margin:10px 0}
.row button,#reset,#clearRoom{background:var(--soft);color:#154940}
#teach,#manualStop button,#clearRoom,#reset{margin-top:12px}
#stop{background:#f8e6df;color:var(--rust);padding:0 12px}
#manualStop #stop{background:var(--rust);color:white}
#reading{display:block;font-size:48px;letter-spacing:-2px;font-weight:600}
#ready{margin:10px 0}
#align,#intro{margin-top:16px}
#intro p{color:var(--rust);font-size:16px}
input[type=range]{width:100%;accent-color:#126459;height:42px}
#warning,#autoStatus.alert,#autoAvailability.alert,#saveWarning{color:var(--rust);font-weight:600}
:empty:is(#warning,#saveWarning,#position,#autoResult,#autoAvailability,#roomResult,#learningStatus,#learningResult){display:none}
summary{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:15px 0;cursor:pointer;font-weight:600;list-style:none}
summary::-webkit-details-marker{display:none}
summary:after{content:"";width:8px;height:8px;border-right:2px solid;border-bottom:2px solid;transform:rotate(45deg);margin:-4px 5px 0 0;flex:none}
details[open]>summary:after{transform:rotate(225deg);margin-top:4px}
details{border-top:1px solid var(--line)}
details[open]{padding-bottom:14px}
details[open]>summary{padding-bottom:10px}
details small,#autoResult,#autoAvailability,#saveWarning{display:block;margin-top:5px}
#roomValue{margin-left:auto;color:var(--muted)}
#autoControl{background:#e9f2ed;border-radius:22px;padding:18px;margin-bottom:14px}
#autoControl .row{margin:0}
#autoTitle{font-size:18px}
#autoMode{font-weight:500;color:var(--teal)}
#autoMode:not(:empty):before{content:" · "}
#autoPanel{padding-top:14px}
#autoStats{display:grid;grid-template-columns:1fr auto;gap:6px;align-items:end}
#autoStats strong{display:block;font-size:clamp(38px,11.6vw,54px);font-weight:550;letter-spacing:-.055em;line-height:1.18}
#autoStats small{font-size:16px}
#autoTargetLabel{color:var(--teal);text-align:right}
#autoTarget{display:block;margin:8px 0 4px;height:44px;accent-color:var(--teal)}
#autoStatus{font-size:17px;font-weight:550}
#dialLine{white-space:nowrap}
#autoControl .actions{display:grid;grid-template-columns:1.45fr 1fr;gap:10px;margin-top:14px}
#autoControl button{font-size:16px}
#autoScheduleHint{display:block;font-size:15px;margin-top:9px}
#autoScheduleHint:empty{display:none}
#windowBoost{border-top:1px solid #cadbd4;margin-top:14px;padding-top:12px}
#windowBoost .row{margin:6px 0}
#windowBoostStatus{display:block;margin:5px 0}
#windowBoostToggle:disabled{opacity:.58;cursor:default}
#windowBoostStatus:empty{display:none}
#heatCycleLive{margin:10px 0}
#heatCycleLive>div{display:flex;justify-content:space-between;gap:8px;padding:7px 0}
#heatCycleLive dd{margin:0;font-weight:600}
#heatMap table{width:100%;border-collapse:collapse}
#heatMap th,#heatMap td{text-align:right;padding:6px 0;white-space:nowrap}
#heatMap th:first-child{text-align:left}
#heatMap thead{color:var(--muted);font-size:15px;border-bottom:1px solid var(--line)}
#heatMap td span{color:var(--muted);font-size:14px}
#settings small+#resetLearning{margin-top:12px}
#settings p{font-size:16px;color:var(--muted);margin:6px 0}
#settings summary small,#motorInfo summary small{margin:0 0 0 auto}
#manualRoom{margin:0 0 12px}
#autoEnabled,#windowBoostToggle{appearance:none;-webkit-appearance:none;width:48px;height:28px;flex:none;cursor:pointer;
  margin:0;border-radius:16px;background:#657675;padding:3px}
#autoEnabled:before,#windowBoostToggle:before{content:"";display:block;width:22px;height:22px;border-radius:50%;background:white}
#autoEnabled:checked,#windowBoostToggle:checked{background:#126459}
#autoEnabled:checked:before,#windowBoostToggle:checked:before{transform:translateX(20px)}
#learning select{min-height:44px;border:1px solid #b6c6c2;border-radius:10px;padding:0 8px;
  background:white;color:inherit;font:inherit}
#learning .row{align-items:end}
#resetLearning{min-height:44px;background:#dbe6e2;color:#154940;margin-top:8px}
#roomForm{margin-top:10px}
#referenceF{width:92px;min-height:46px;border:1px solid #b6c6c2;border-radius:10px;
  padding:0 10px;font:inherit;color:inherit}
#roomForm button{min-height:46px}
#roomForm .row{margin-bottom:0}
#backlashTools{margin:14px 0}
#backlashTools .row{margin:6px 0}
#backlashTools input{width:90px;min-height:46px;border:1px solid #b6c6c2;border-radius:10px;padding:0 10px;font:inherit;color:inherit}
#backlashTools button{width:auto;padding:0 16px}
#backlashActive{display:block;margin:4px 0 8px}
#backlashResult.error{color:var(--rust)}
#history{--room:#087265;--goal:#98500b;--dial:#5153a5;--learn:#913d6d;
  border-top:1px solid #c4cdca;margin-top:24px;padding-top:20px;font-variant-numeric:tabular-nums}
#history h2{font-size:23px;letter-spacing:-.6px;margin:0}
#history .row{margin:0 0 12px}
#historyRanges{display:flex;gap:2px;padding:3px;border-radius:12px;background:#e0e8e5}
#historyRanges button{min-height:42px;min-width:44px;border-radius:9px;font-size:14px;background:none;padding:0 7px}
#historyRanges [aria-pressed=true]{background:#154940;color:white}
#historyReadout{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0 0}
#historyReadout div{min-width:0}
#historyReadout span{font-size:15px;display:flex;align-items:center;gap:5px;font-weight:600}
#historyReadout span:before{content:"";width:15px;border-top:3px solid}
#historyReadout .goal span:before{border-top-style:dashed}
#historyReadout strong{font-size:clamp(18px,5.8vw,23px);letter-spacing:-.5px}
#historyReadout .room{color:var(--room)}
#historyReadout .goal{color:var(--goal)}
#historyReadout .dial{color:var(--dial)}
#heatNow{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 10px;margin:8px 0;font-size:14px;font-variant-numeric:tabular-nums}
#heatNow[hidden]{display:none}
#heatKey{font-size:14px;color:#74421d;margin-top:6px}
#heatKey:before{content:"";display:inline-block;width:14px;height:11px;background:#f8d5ac;border-radius:2px;margin-right:6px}
#views{display:flex;gap:4px;background:#e0e8e5;border-radius:12px;padding:4px;margin:12px 0}
#views button{flex:1;min-height:40px;padding:4px;background:transparent;font-size:15px;color:#154940}
#views [aria-pressed=true]{background:white;box-shadow:0 1px 3px #2342}
#metrics{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#metrics div{padding:12px 9px;background:#eef5f2;border-radius:12px;font-size:14px}
#metrics strong{display:block;font-size:23px;font-variant-numeric:tabular-nums}
#performance h3{font-size:17px;margin:18px 0 6px}
#performance small{font-size:14px;line-height:1.4;display:block;margin:8px 0}
#evidence div{display:flex;justify-content:space-between;gap:8px;font-size:14px;padding:9px 0;border-bottom:1px solid #d2dcd7}
#historyPlot svg{width:100%;display:block;touch-action:pan-y;cursor:crosshair}
#historyPlot text{fill:#45615f;font:12px system-ui,sans-serif}
#historyCursor{margin:0 0 0 28px;width:calc(100% - 28px);height:32px;display:block}
#historyLearning{font-size:15px;margin:6px 0;line-height:1.4}
#historyTime{font-size:14px;font-weight:600}
#historyStatus{display:block;margin:6px 0}
#historyStatus:empty{display:none}
#historySave{align-items:center;gap:10px;margin:0 0 8px}
#historySave button{width:auto;min-height:42px;padding:6px 12px;flex:none}
#historySavedAt,#historySaveMessage{font-size:14px;line-height:1.35}
#historySaveMessage{display:block;margin-bottom:8px}
#historySaveMessage:empty{display:none}
#historyOptions{margin-top:12px}
#historyOptions>summary{font-size:16px;padding:13px 0}
#historyOptions p{font-size:15px}
#history details{font-size:14px;color:#446065}
#history summary{cursor:pointer;font-weight:600;color:#154940;padding:7px 0}
#history details p{margin:0 0 8px}
#historySave{flex-wrap:wrap}
#history #historyOptions{border-top:0}
#scheduleForm:has(#saveSchedule:disabled):not(.edited) #saveSchedule{display:none}
#scheduleForm.edited #saveSchedule{display:block}
#scheduleForm{margin:22px 0 18px}
#scheduleForm h2{font-size:23px;letter-spacing:-.6px;margin:0}
#scheduleForm .row{margin:0 0 14px}
#scheduleEnabled{appearance:none;-webkit-appearance:none;width:48px;height:28px;flex:none;cursor:pointer;
  margin:0;border-radius:16px;background:#657675;padding:3px}
#scheduleEnabled:before{content:"";display:block;width:22px;height:22px;border-radius:50%;background:white}
#scheduleEnabled:checked{background:#126459}
#scheduleEnabled:checked:before{transform:translateX(20px)}
#scheduleForm fieldset{padding:0;border:0;margin:0;min-width:0}
.event{display:grid;grid-template-columns:1fr 126px 82px;align-items:center;gap:8px;padding:6px 0}
.event label{display:flex;align-items:center;gap:7px;font-weight:600;font-size:16px}
.event svg{height:20px;width:20px;stroke-width:1.8;stroke:currentColor;fill:none;stroke-linecap:round}
.event input,.event select{width:100%;min-width:0;height:46px;border:1px solid #b6c6c2;border-radius:10px;
  font:500 16px system-ui;color:#192f33;padding:0 7px;background:#fff;font-variant-numeric:tabular-nums}
#scheduleStatus{font-size:15px;margin:10px 0;color:#31534d}
#scheduleMessage{display:block;margin-top:6px}
#scheduleMessage:empty{display:none}
#scheduleMessage.error{color:#952b18}
@media(max-width:365px){
  main{padding:22px 14px}
  .event{grid-template-columns:1fr 115px 74px;gap:5px}
  #autoControl{padding:14px}
  #history h2{font-size:20px}
  #historyRanges button{padding:0 4px;min-width:42px}
  #historyReadout span{font-size:14px}
  #autoStatus{font-size:16px}
  .event svg{display:none}
  .event input,.event select{padding:0 4px}
}
#autoEnabled,#scheduleEnabled,#windowBoostToggle{width:52px;height:32px;padding:5px;margin:6px 0}
#history{margin:16px 0 8px}
#historyTime{color:var(--muted);font-weight:500}
#historyLearning{font-weight:500}
#scheduleStatus{margin-bottom:8px}
#clock{font-size:14px}
#autoStop{min-width:0}
[hidden]{display:none!important}
</style>
<main>
<header>Thermostat <small id="connection">Connecting…</small></header>
<p id="warning" role="alert"></p>
<section id="autoControl" aria-labelledby="autoTitle">
  <div class="row">
    <label for="autoEnabled"><strong id="autoTitle">Auto</strong><span id="autoMode"></span></label>
    <input id="autoEnabled" type="checkbox" role="switch" aria-label="Enable automatic room adjustment" disabled>
  </div>
  <small id="autoAvailability" role="status">Connecting…</small>
  <div id="autoPanel" hidden>
    <div id="autoStats">
      <div><small>Room</small><strong id="autoActual">—</strong></div>
      <label id="autoTargetLabel" for="autoTarget"><small>Target</small><strong id="autoTargetValue">—</strong></label>
    </div>
    <input id="autoTarget" type="range" min="56" max="80" step="1" value="70" aria-label="Room target">
    <div class="row"><span id="autoStatus" role="status"></span><small id="dialLine">Dial <strong id="autoDial">—</strong></small></div>
    <div class="actions">
      <button id="applyAutoTarget" type="button">Set target</button>
      <div id="autoStop"></div>
    </div>
    <small id="autoScheduleHint"></small>
    <section id="windowBoost" aria-labelledby="windowBoostTitle">
      <div class="row">
        <label for="windowBoostToggle"><strong id="windowBoostTitle">Window Open</strong> <small id="windowBoostMode">Off</small></label>
        <input id="windowBoostToggle" type="checkbox" role="switch" aria-labelledby="windowBoostTitle" aria-describedby="windowBoostHelp windowBoostInfo" disabled>
      </div>
      <div id="windowBoostDetails" hidden><small id="windowBoostInfo"></small></div>
      <small id="windowBoostHelp">Adds up to 2°F, capped at 72°F. Stays on until you switch it off or the schedule changes.</small>
      <small id="windowBoostStatus" role="status">Checking window status…</small>
    </section>
  </div>
  <small id="autoResult" role="status"></small>
</section>
<div id="manualRoom" hidden></div>
<section id="intro" hidden>
<h1 id="heading"></h1>
<p id="hint"></p>
</section>
<section id="arrows" hidden>
<div class="row"><button data-jog="-96" data-hold="-1">← Cooler</button><button data-jog="96" data-hold="1">Warmer →</button></div>
<small>Tap to nudge. Hold to move. Release to stop.</small>
</section>
<section id="align" hidden>
<div class="row"><button data-jog="-12">Fine −</button><button data-jog="12">Fine +</button></div>

<button id="teach"></button>
</section>
<section id="ready" hidden>
<h1>Dial setting</h1>
<output id="reading"></output>
<input id="dial" aria-label="Dial setting" type="range" min="${minF}" max="${maxF}" step="1">

<button id="apply">Set temperature</button>
</section>

<div id="manualStop"><button id="stop" hidden>Stop motor</button></div>
<form id="scheduleForm" aria-labelledby="scheduleTitle">
<div class="row">
  <div><h2 id="scheduleTitle">Daily schedule</h2><small id="clock">Checking clock…</small></div>
  <input id="scheduleEnabled" type="checkbox" role="switch" aria-label="Enable daily schedule" disabled>
</div>
<fieldset id="scheduleFields" disabled>
  <div class="event">
    <label for="bedTime">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z"/></svg>
      Bedtime
    </label>
    <input id="bedTime" type="time" step="60" required>
    <select id="bedTemp" aria-label="Bedtime temperature">${temperatures}</select>
  </div>
  <div class="event">
    <label for="wakeTime">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>
      Wake up
    </label>
    <input id="wakeTime" type="time" step="60" required>
    <select id="wakeTemp" aria-label="Wake-up temperature">${temperatures}</select>
  </div>
  <div class="event">
    <label><input type="checkbox" id="dayEnabled" style="width:17px;height:17px;margin:0;accent-color:#126459">Daytime</label>
    <input id="dayTime" aria-label="Daytime start" type="time" step="60" disabled required>
    <select id="dayTemp" aria-label="Daytime temperature" disabled>${temperatures}</select>
  </div>
</fieldset>
<p id="scheduleStatus" role="status">Loading schedule…</p>
<button type="submit" id="saveSchedule" disabled>Save schedule</button>
<small id="scheduleMessage" role="status"></small>
</form>
<section id="history" aria-labelledby="historyTitle">
  <div class="row">
    <h2 id="historyTitle">History</h2>
    <div id="historyRanges" role="group" aria-label="Hours of history">
      <button type="button" data-hours="6" aria-pressed="false">6h</button>
      <button type="button" data-hours="24" aria-pressed="true">24h</button>
      <button type="button" data-hours="72" aria-pressed="false">72h</button>
      <button type="button" data-hours="168" aria-pressed="false">7d</button>
    </div>
  </div>
  <div id="views" role="group" aria-label="History view">
    <button type="button" aria-pressed="true" aria-controls="chartPanel">Graph</button>
    <button type="button" aria-pressed="false" aria-controls="performance">Performance</button>
  </div>
  <div id="performance" hidden>
    <div id="metrics">
      <div>Avg. error<strong id="avgError">—</strong></div>
      <div>Within ±0.5°F<strong id="inBand">—</strong></div>
      <div>Peak overshoot<strong id="peakError">—</strong></div>
      <div>Requests / hr<strong id="frequency">—</strong></div>
    </div>
    <small id="coverage"></small>
    <h3>Learning confidence</h3>
    <small>All-time observations by room temperature. More observations give stronger evidence.</small>
    <div id="evidence"></div>
    <details><summary>How to read this</summary>
      <p>Auto Heat only. Error is the average distance from target. Overshoot is the largest reading above target. Estimates use elapsed time between nearby samples and skip target changes and gaps.</p>
      <p>Request rate needs 15 minutes of new data. These are dial commands, not verified heater starts.</p>
      <p>Counts cover each room temperature and direction since reset. The dial shown is the last observed setting. Earlier settings may differ. Auto Heat now backs off to the calibrated minimum of ${minF}°F.</p>
    </details>
  </div>
  <div id="chartPanel">
  <div id="heatNow" hidden><strong id="heatWait"></strong><span id="heatRate"></span></div>
  <div id="historyTime"></div>
  <div id="historyReadout">
    <div class="room"><span>Room</span><strong id="histRoom">—</strong></div>
    <div class="goal"><span id="histGoalLabel">Target</span><strong id="histGoal">—</strong></div>
    <div class="dial"><span>Dial</span><strong id="histDial">—</strong></div>
  </div>
  <div id="heatKey" hidden>Heat requested</div>
  <div id="historyPlot"></div>
  <input id="historyCursor" type="range" min="0" max="0" step="1" disabled aria-label="Inspect a history sample">
  <div id="historyLearning"></div>
  </div>
  <small id="historyStatus" role="status">Reading history…</small>
  <small id="saveWarning" role="alert"></small>
  <details id="historyOptions">
    <summary>History &amp; backups</summary>
  <div id="historySave" class="row">
    <button id="saveHistory" type="button" disabled>Save history now</button>
    <small id="historySavedAt" role="status">Checking saved history…</small>
  </div>
  <small id="historySaveMessage" role="status" aria-live="polite"></small>
    <p>Tap the graph for past readings. Times are Eastern. Shading shows approximate requests, not verified heater activity. The rate uses the last minute. Eligibility still depends on room temperature.</p>
    <p>The ESP32 keeps seven days. The dial comes from motor steps.</p>
  </details>
</section>
<details id="settings">
  <summary>Mode &amp; learning<small id="modeSummary"></small></summary>
  <div id="learning">
    <div class="row">
      <label for="learningMode"><strong>Selector</strong></label>
      <select id="learningMode" aria-label="Learning mode">
        <option value="none">None</option><option value="heat">Heat</option><option value="cool">Cool</option>
      </select>
    </div>
    <small>Match the wall switch. Auto cannot move it.</small>
    <small id="learningStatus" role="status"></small>
    <dl id="heatCycleLive" hidden></dl>
    <details id="heatMap" hidden>
      <summary>Learned dial settings</summary>
      <small id="heatMapStatus" role="status"></small>
      <table hidden aria-label="Dial settings by wall temperature">
        <thead><tr><th scope="col">Wall</th><th scope="col">Heat</th><th scope="col">Back off</th></tr></thead>
        <tbody id="heatMapRows"></tbody>
      </table>
    </details>
    <button id="resetLearning" type="button">Reset all learning</button>
    <small id="learningResult" role="status"></small>
  </div>
  <details><summary>How Auto works</summary>
    <p>Auto adjusts the dial to reach your room target. Stop leaves the dial in place.</p>
    <p>Auto Heat collects 30 seconds of fresh readings at startup. It uses the latest 15 seconds to check the room temperature and whether it’s warming.</p>
    <p>Auto can request heat at 0.5°F below target when the room is level or cooling. It returns the dial to ${minF}°F at 0.5°F above target, up to ${maxF}°F. A new request ends the current learning period. The forecast and rise after cutoff are for information only. Auto can’t sense the heat switch.</p>
    <p>Heat requests have no fixed time limit. After 12 minutes, Auto checks for a net rise of at least 0.3°F from the start of the attempt. If the rise is smaller, Auto can raise the dial up to 2°F once. If it can’t retry, it lowers the dial and pauses.</p>
    <p>Cool learns a dial offset after two stable recoveries. None skips learning.</p>
  </details>
</details>
<details id="room">
  <summary>Room sensor <span id="roomValue">…</span></summary>
  <small id="roomHint">Checking D32…</small>
  <form id="roomForm" hidden>
    <label for="referenceF">Nearby thermometer (°F)</label>
    <div class="row">
      <input id="referenceF" type="number" inputmode="decimal" min="32" max="110" step="0.1" required>
      <button id="matchRoom" type="submit">Match reading</button>
    </div>
    <small>Changing the probe match clears all learning.</small>
  </form>
  <button id="clearRoom" type="button" hidden>Clear room reference</button>
  <small id="roomResult" role="status"></small>
</details>
<details id="motorInfo">
  <summary>Motor &amp; calibration<small id="motorStatus"></small></summary>
  <p id="position"></p>
  <div id="pointerTools" hidden>
    <label for="pointerF">Actual pointer (°F)</label>
    <div class="row">
      <select id="pointerF">${temperatures}</select>
      <button type="button" id="correctPointer">Correct pointer</button>
    </div>
    <small id="pointerResult" role="status">Updates position without moving. Keeps learning and span.</small>
  </div>
  <div id="backlashTools" hidden>
    <strong>Backlash</strong>
    <small id="backlashActive"></small>
    ${[56,65,76].map(t => `<div class="row">
      <label for="backlash${t}">${t}°F</label>
      <input id="backlash${t}" type="number" inputmode="numeric" min="0" max="96" step="1" aria-describedby="backlashHint">
    </div>`).join("")}
    <small id="backlashHint">Motor half-steps. Values interpolate between points. The 76°F value holds through 80°F. Set all to 0 to disable. Saving does not move the motor.</small>
    <div class="row"><button id="saveBacklash" type="button" disabled>Save curve</button></div>
    <small id="backlashResult" role="status"></small>
  </div>
  <small>Restarting calibration clears positions and learning.</small>
  <button id="reset" hidden>Restart calibration</button>
</details>
</main>`;
const el = id => document.getElementById(id);
function setText(id, value) {
  const node = el(id);
  if (node.textContent !== value) node.textContent = value;
}
let state, pending = false, online = false, editing = false;
let autoControl = null, autoBusy = false, autoRequested = null, roomData = null;
let learning = null, learningBusy = false;
let heatCycle = null, diagnostics = null;
let holdSession = null;
let backlash = null, backlashDirty = false, backlashSaving = false, backlashRevision = 0;
const holdDelayMs = 220;
const keepaliveDelayMs = 140;
function render() {
  el("connection").classList.toggle("online",online);
  el("connection").textContent = online ? "Connected" : "Reconnecting…";
  if (!state) return;
  const [stage,pos,target,span,temp,holding] = state;
  const moving = pos !== target;
  const locked = pending || moving || !online || !!holdSession;
  const autoOn = autoControl && autoControl.mode === "on";
  el("arrows").hidden = autoOn;
  el("intro").hidden = autoOn || stage === 2;
  el("align").hidden = autoOn;
  el("teach").hidden = stage === 2;
  el("ready").hidden = autoOn || stage !== 2;
  el("heading").textContent = "Line up the arm at " + (stage ? maxF : minF) + "°F";
  el("hint").textContent = "Calibration has no travel limits. " + (stage
    ? "Release before the stop. Save when the pointer reaches 80°F."
    : "Check direction with the fork free. Align at 56°F without forcing the stop.");
  for (const button of document.querySelectorAll("[data-jog]")) {
    const isActiveHold = holdSession && !holdSession.released && holdSession.button === button;
    const atLimit = stage === 2 && (Number(button.dataset.jog) < 0 ? pos <= 0 : pos >= span);
    button.disabled = (locked && !isActiveHold) || atLimit;
  }
  el("teach").textContent = "Save " + (stage ? maxF : minF) + "°F position";
  el("teach").disabled = locked || (stage === 1 && pos <= 0);
  const stopSlot = el(autoOn ? "autoStop" : "manualStop");
  if (el("stop").parentNode !== stopSlot) stopSlot.append(el("stop"));
  el("stop").hidden = !moving && !autoOn;
  el("stop").textContent = autoOn ? "Stop Auto" : "Stop motor";
  el("reset").hidden = autoOn || moving || (!stage && pos === 0);
  el("reset").disabled = locked || autoBusy || autoControl?.mode!=="off";
  el("pointerTools").hidden = stage!==2 || autoControl?.mode!=="off";
  const pointer = el("pointerF");
  if ((pointer.dataset.pos !== String(pos) || pointer.dataset.dial !== String(temp)) && !moving && stage===2) {
    pointer.dataset.pos = pos;
    pointer.dataset.dial = temp;
    for (const option of pointer.options) option.disabled = Math.abs(+option.value-temp)>3;
    pointer.value=temp;
    el("pointerResult").textContent="Updates position without moving. Keeps learning and span.";
  }
  el("correctPointer").disabled = pointer.disabled = locked || autoBusy || !!holding;
  if (!editing && !autoOn) {
    el("dial").value = temp;
    el("reading").textContent = temp + "°F";
  }
  el("apply").disabled = locked || autoOn;
  el("dial").disabled = locked || autoOn;
  const status = !moving ? "Idle" : holding && stage !== 2 ? "Moving" : "Moving to " + target;
  el("motorStatus").textContent = moving ? "Moving" : "Idle";
  el("position").textContent = status + " · " + pos + " motor half-steps" +
    (stage === 2 ? " of " + span : "");
  renderSchedule();
  renderAuto();
  renderBacklash();
}
async function request(path, method="GET") {
  const cancel = new AbortController();
  const timer = setTimeout(() => cancel.abort(),3500);
  try {
    const response = await fetch(path,{method,cache:"no-store",signal:cancel.signal});
    if (!response.ok) throw Error("HTTP " + response.status);
    return method === "GET" ? await response.json() : null;
  } finally { clearTimeout(timer); }
}
async function readState() {
  const result = await request("/text_sensor/Motion");
  const values = result.state.split(",").map(Number);
  if (values.length !== 6 || !values.every(Number.isFinite)) throw Error("Waiting for motor status");
  return values;
}
const backlashPoints = [56,65,76];
function validBacklash(value) {
  return Number.isInteger(value) && value >= 0 && value <= 96;
}
async function readBacklash() {
  const {state: raw} = await request("/text_sensor/BacklashCurve");
  if (typeof raw !== "string" || !/^\d+,\d+,\d+,-?\d+$/.test(raw)) throw Error("Invalid backlash curve");
  const [low,mid,high,active] = raw.split(",").map(Number);
  if (![low,mid,high].every(validBacklash) || !(active === -1 || validBacklash(active)))
    throw Error("Invalid backlash curve");
  return {points:[low,mid,high], active};
}
let backlashAvailable = false;
function backlashReady() {
  return backlashAvailable && online && state?.[0] === 2 && state[1] === state[2] && !state[5] &&
    autoControl?.mode === "off" && !pending && !holdSession && !autoBusy && !learningBusy && !matching && !saving;
}
function backlashDraft() {
  return backlashPoints.map(t => el("backlash"+t).valueAsNumber);
}
function backlashMessage(message, error=false) {
  setText("backlashResult", message);
  el("backlashResult").classList.toggle("error", error);
}
function renderBacklash() {
  el("backlashTools").hidden = backlash === null || state?.[0] !== 2;
  const ready = backlashReady();
  for (const t of backlashPoints) el("backlash"+t).disabled = !ready;
  el("saveBacklash").disabled = !ready || !backlashDirty || !backlashDraft().every(validBacklash);
  setText("saveBacklash", backlashSaving ? "Saving…" : "Save curve");
  setText("backlashActive", backlash?.active >= 0 ? "Active · " + backlash.active + " half-steps" : "");
}
async function pollBacklash() {
  const revision = backlashRevision;
  if (!backlashSaving && !pending && !holdSession) {
    try {
      const curve = await readBacklash();
      if (revision === backlashRevision) {
        backlash = curve;
        backlashAvailable = true;
        if (!backlashDirty) backlashPoints.forEach((t,i) => {
          const input = el("backlash"+t);
          if (input.valueAsNumber !== curve.points[i]) input.value = curve.points[i];
        });
      }
    } catch {
      if (revision === backlashRevision) backlashAvailable = false;
    }
    renderBacklash();
  }
  setTimeout(pollBacklash, 5000);
}
for (const t of backlashPoints) el("backlash"+t).oninput = () => {
  const draft = backlashDraft();
  const valid = draft.every(validBacklash);
  backlashDirty = !valid || draft.join() !== backlash?.points.join();
  backlashMessage(!valid ? "Enter whole numbers from 0 to 96." :
    backlashDirty ? "Unsaved change." : "", !valid);
  renderBacklash();
};
el("saveBacklash").onclick = async () => {
  const points = backlashDraft();
  if (!backlashReady() || !backlashDirty || !points.every(validBacklash)) return;
  backlashSaving = pending = true;
  ++backlashRevision;
  backlashMessage("Saving…");
  render();
  try {
    await request("/text/SetBacklashCurve/set?value=" + encodeURIComponent(points.join()), "POST");
    for (let i=0; i<8; i++) {
      await new Promise(resolve => setTimeout(resolve, 500));
      const confirmed = await readBacklash();
      backlash = confirmed;
      if (confirmed.points.join() !== points.join()) continue;
      backlashDirty = false;
      backlashAvailable = true;
      backlashMessage("Saved. Motor did not move.");
      return;
    }
    throw Error("No confirmation");
  } catch {
    backlashMessage("Save unconfirmed. Check the values before retrying.", true);
  } finally {
    backlashSaving = pending = false;
    render();
  }
};
async function poll() {
  if (!pending) {
    try {
      const data = await readState();
      if (!pending) {
        state = data;
        if (!online) el("warning").textContent = "";
        online = true;
      }
    } catch (error) {
      online = false;
      el("warning").textContent = "Check your Wi-Fi connection. " + error.message;
    }
    render();
  }
  setTimeout(poll,state && state[1] !== state[2] ? 220 : 850);
}
async function command(path, accepted) {
  if (pending || !online) return;
  pending = true;
  el("warning").textContent = "";
  render();
  try {
    await request(path,"POST");
    for (let i=0; i<6; i++) {
      await new Promise(resolve => setTimeout(resolve,180));
      state = await readState();
      if (accepted(state)) return;
    }
    el("warning").textContent = "The controller did not confirm that change. Check the step count.";
  } catch (error) {
    el("warning").textContent = "Command unconfirmed. Check the arm before retrying. " + error.message;
  } finally {
    pending = false;
    render();
  }
}
async function runHold(session) {
  try {
    const action = session.direction > 0 ? "WarmHold" : "CoolHold";
    editing = false;
    render();
    await request("/button/" + action + "/press", "POST");
    session.started = true;
    while (!session.released) {
      await new Promise(resolve => setTimeout(resolve, keepaliveDelayMs));
      if (session.released) break;
      await request("/button/HoldKeepalive/press", "POST");
    }
  } catch (error) {
    session.released = true;
    el("warning").textContent = "Hold control lost. The controller will stop automatically. " + error.message;
  } finally {
    await sendHoldStop(session);
    if (holdSession === session) holdSession = null;
    render();
  }
}
function sendHoldStop(session) {
  if (session.stopPromise) return session.stopPromise;
  session.stopPromise = request("/button/HoldStop/press", "POST").catch(() => {
    el("warning").textContent = "Stop request unconfirmed. The controller will stop automatically.";
  });
  return session.stopPromise;
}
function releaseHold(session) {
  if (!session || session.released) return;
  session.released = true;
  if (session.started) sendHoldStop(session);
}
for (const button of document.querySelectorAll("[data-jog]")) {
  let holdTimer = 0;
  let holdSessionForPress = null;
  let holdConsumed = false;
  let pointerId = null;
  if (button.dataset.hold) {
    button.addEventListener("pointerdown", event => {
      if (!event.isPrimary || pointerId !== null || event.button !== 0 || pending || holdSession || !online || !state || state[1] !== state[2]) return;
      holdSessionForPress = null;
      pointerId = event.pointerId;
      button.setPointerCapture(pointerId);
      holdConsumed = false;
      holdTimer = setTimeout(() => {
        holdConsumed = true;
        if (pending || holdSession || !online || button.disabled || state[1] !== state[2]) return;
        const session = {
          direction: Number(button.dataset.hold),
          button,
          released: false,
          started: false,
        };
        holdSessionForPress = session;
        holdSession = session;
        runHold(session);
      }, holdDelayMs);
    });
    const finishPress = event => {
      if (pointerId === null || (event && event.pointerId !== pointerId)) return;
      clearTimeout(holdTimer);
      pointerId = null;
      if (holdSessionForPress) releaseHold(holdSessionForPress);
    };
    button.addEventListener("pointerup", finishPress);
    button.addEventListener("pointercancel", finishPress);
    button.addEventListener("lostpointercapture", () => finishPress());
    button.addEventListener("contextmenu", event => event.preventDefault());
    window.addEventListener("blur", () => finishPress());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) finishPress();
    });
    window.addEventListener("pagehide", () => finishPress());
  }
  button.onclick = () => {
    if (holdConsumed) {
      holdConsumed = false;
      return;
    }
    if (pending || holdSession || !online || !state || state[1] !== state[2]) return;
    editing = false;
    const start = state[1];
    command("/number/Jog/set?value=" + button.dataset.jog, data => data[2] !== start);
  };
}
el("teach").onclick = () => {
  const stage = state[0];
  command(stage ? "/button/TeachHigh/press" : "/button/TeachLow/press", data => data[0] === stage+1);
};
el("dial").oninput = () => {
  editing = true;
  el("reading").textContent = el("dial").value + "°F";
};
el("apply").onclick = () => {
  const value = Number(el("dial").value);
  editing = false;
  command("/number/Setpoint/set?value=" + value, data => data[0] === 2 && data[4] === value);
};
el("correctPointer").onclick = async () => {
  const [,pos,,span,temp] = state;
  const dial = Number(el("pointerF").value);
  if (dial===temp || Math.abs(dial-temp)>3) {
    el("pointerResult").textContent = "Choose a different reading within 3°F.";
    return;
  }
  if (!confirm("Pointer at "+dial+"°F and fork engaged? Save without moving the motor?")) return;
  const matches = s => s[0]===2 && s[1]===s[2] && s[1]!==pos &&
    s[1]>=0 && s[1]<=span && s[3]===span && s[4]===dial;
  editing=false;
  await command("/text/CorrectPointer/set?value="+encodeURIComponent(pos+","+dial),matches);
  el("pointerResult").textContent = matches(state) ? "Saved "+dial+"°F. Learning kept." : "Position not confirmed.";
};
el("reset").onclick = () => {
  if (confirm("Clear the saved positions and learned offsets and start alignment here?")) {
    editing = false;
    command("/button/Realign/press",data => data[0] === 0 && data[1] === 0);
  }
};
el("stop").onclick = () => {
  releaseHold(holdSession);
  command("/button/Stop/press",data => data[1] === data[2]);
};

// The ESP32 owns the clock and the saved plan. Leave edits alone while polling.
let schedule = null, dirty = false, saving = false, scheduleRevision = 0;
let nextClockAttempt = 0;
const two = n => String(n).padStart(2, "0");
const inputTime = m => two(Math.floor(m / 60)) + ":" + two(m % 60);
function displayTime(m) {
  return (Math.floor(m / 60) % 12 || 12) + ":" + two(m % 60) + (m < 720 ? " AM" : " PM");
}
function readForm() {
  const minutes = name => el(name).valueAsNumber / 60000;
  return [Number(el("scheduleEnabled").checked), minutes("bedTime"), Number(el("bedTemp").value),
          minutes("wakeTime"), Number(el("wakeTemp").value),
          ...(el("dayEnabled").checked ? [minutes("dayTime"),Number(el("dayTemp").value)] : [])];
}
function validPlan([enabled, bed, night, wake, day, midday, dayF]) {
  const time = m => Number.isInteger(m) && m >= 0 && m < 1440;
  const temp = f => Number.isInteger(f) && f >= minF && f <= maxF;
  return (enabled === 0 || enabled === 1) && time(bed) && time(wake) &&
    bed !== wake && temp(night) && temp(day) &&
    (midday === undefined || (time(midday) && temp(dayF) && midday !== wake &&
      (midday-wake+1440)%1440 < (bed-wake+1440)%1440));
}
function scheduleMessage(text, error = false) {
  el("scheduleMessage").textContent = text;
  el("scheduleMessage").classList.toggle("error", error);
}
function scheduleSummary() {
  const [enabled, bed, night, wake, day, midday, dayF] = schedule.slice(0,-1);
  const now = schedule.at(-1);
  if (dirty && el("scheduleEnabled").checked !== !!enabled)
    return enabled ? "Save to turn off the schedule." : "Save to turn on the schedule.";
  if (!enabled) return "Schedule off";
  if (!online || !state) return "Waiting for the thermostat…";
  if (state[0] !== 2) return "Paused until you finish calibration.";
  if (now < 0) return "Paused until the thermostat clock syncs.";
  const remaining = m => (m - now + 1440) % 1440 || 1440;
  const events = [[bed,night],[wake,day]];
  if (midday !== undefined) events.push([midday,dayF]);
  const [next,temp] = events.sort((a,b)=>remaining(a[0])-remaining(b[0]))[0];
  return "Next · " + temp + "°F at " + displayTime(next) +
    (next <= now ? " tomorrow" : "");
}
function renderSchedule() {
  if (!schedule) return;
  el("dayTime").disabled = el("dayTemp").disabled = !el("dayEnabled").checked;
  const minute = schedule.at(-1);
  el("clock").textContent = minute < 0 ? "Syncing clock · Eastern time" : "Thermostat · " + displayTime(minute) + " ET";
  el("scheduleStatus").textContent = scheduleSummary();
  el("scheduleForm").classList.toggle("edited",dirty);
  el("scheduleEnabled").disabled = el("scheduleFields").disabled = saving;
  el("saveSchedule").disabled = saving || !dirty || !online || !validPlan(readForm()) ||
    !!holdSession || pending || state[1] !== state[2] || autoBusy;
  el("saveSchedule").textContent = saving ? "Saving…" : "Save schedule";
}
async function readSchedule() {
  const result = await request("/text_sensor/Schedule");
  const data = result.state.split(",").map(Number);
  if (![6,8].includes(data.length) || !validPlan(data.slice(0,-1)) || !Number.isInteger(data.at(-1)) ||
      data.at(-1) < -1 || data.at(-1) > 1439) throw Error("Waiting for schedule");
  return data;
}
async function pollSchedule() {
  const revision = scheduleRevision;
  if (!saving && !holdSession && !pending) {
    try {
      const data = await readSchedule();
      if (revision === scheduleRevision) {
        if (!dirty && (!schedule || data.slice(0,-1).join() !== schedule.slice(0,-1).join())) {
          el("scheduleEnabled").checked = !!data[0];
          el("bedTime").value = inputTime(data[1]);
          el("bedTemp").value = data[2];
          el("wakeTime").value = inputTime(data[3]);
          el("wakeTemp").value = data[4];
          el("dayEnabled").checked = data.length === 8;
          el("dayTime").value = inputTime(data.length===8 ? data[5] : (data[3]+180)%1440);
          el("dayTemp").value = data.length===8 ? data[6] : data[4];
          scheduleMessage("");
        }
        schedule = data;
        renderSchedule();
        if (data.at(-1) === -1 && Date.now() >= nextClockAttempt && !holdSession) {
          nextClockAttempt = Date.now() + 30000;
          await request("/text/ClockSeed/set?value=" + Math.floor(Date.now() / 1000), "POST");
        }
      }
    } catch {
      if (!schedule) el("scheduleStatus").textContent = "Waiting for the schedule…";
      else if (revision === scheduleRevision) schedule[schedule.length-1] = -1;
    }
  }
  setTimeout(pollSchedule, !schedule || schedule.at(-1) < 0 ? 2500 : 10000);
}
function editSchedule() {
  const draft = readForm();
  dirty = draft.join() !== schedule.slice(0,-1).join();
  if (draft[1] === draft[3]) scheduleMessage("Choose different times for bedtime and wake-up.", true);
  else if (!validPlan(draft)) scheduleMessage(draft.length===7 ? "Set Daytime after wake-up and before bedtime." : "Enter both times and temperatures.", true);
  else scheduleMessage(dirty ? "Unsaved changes" : "");
  renderSchedule();
}
el("scheduleForm").oninput = editSchedule;
el("scheduleForm").onchange = editSchedule;
el("scheduleForm").onsubmit = async event => {
  event.preventDefault();
  const draft = readForm();
  if (el("saveSchedule").disabled || !validPlan(draft)) return;
  saving = true;
  ++scheduleRevision;
  scheduleMessage("");
  renderSchedule();
  try {
    await request("/text/DailyPlan/set?value=" + encodeURIComponent(draft.join()), "POST");
    // A successful POST queues the change. Confirm it against device state.
    for (let i = 0; i < 6; i++) {
      await new Promise(resolve => setTimeout(resolve, 200));
      const data = await readSchedule();
      if (data.slice(0,-1).join() !== draft.join()) continue;
      schedule = data;
      dirty = false;
      scheduleMessage("Saved on the thermostat.");
      return;
    }
    throw Error("No confirmation");
  } catch {
    scheduleMessage("Save unconfirmed. Check the connection and retry.", true);
  } finally {
    saving = false;
    renderSchedule();
  }
};
// Keep a missing probe or a delayed response independent of the motion controls.
let matching = false;
function showRoom(status, mv, tenths, ref) {
  const hasTemp = status === "matched" || status === "estimate";
  const readable = hasTemp || status === "range";
  const hints = {
    estimate: "Estimate · Match to a thermometer after the probe settles.",
    matched: "Wall probe matched at " + (ref/10).toFixed(1) + "°F. Room includes a −1.2°F desk adjustment.",
    range: "Outside the expected room range. Check the probe or match a thermometer.",
    high: "High input. Check for a loose wire between D32 and GND.",
    low: "Low input. Check for a short between D32 and GND.",
    unavailable: "Waiting for a reading from D32."
  };
  el("roomValue").textContent = hasTemp
    ? (status === "estimate" ? "≈ " : "") + (tenths/10).toFixed(1) + "°F"
    : status === "range" ? "Match probe" : status === "unavailable" ? "—" : "Check D32";
  el("roomHint").textContent = hints[status] + (mv >= 0 ? " D32 · " + (mv/1000).toFixed(3) + " V" : "");
  el("roomForm").hidden = !readable;
  el("clearRoom").hidden = !ref;
}
async function readRoom() {
  const {state: raw} = await request("/text_sensor/Room");
  const [status, volts, temp, ref] = raw.split(",");
  if (!["estimate","matched","range","low","high","unavailable"].includes(status) ||
      !Number.isInteger(+volts) || !Number.isInteger(+ref) ||
      (["estimate","matched"].includes(status) && (!temp || !Number.isInteger(+temp))))
    throw Error("Missing probe data");
  return [status,+volts,+temp,+ref];
}
const autoStatusText = {
  off: "Auto off", stable: "At target", settling: "Checking room", waiting: "Waiting",
  warmer: "Turning up", cooler: "Turning down",
  passive_cool: "Waiting to cool", passive_warm: "Waiting to warm",
  recovering: "Nearer target", limit: "Adjustment limit reached",
  heat_request: "Heat requested", heat_release: "Lowering dial", heat_coast: "Measuring residual heat",
  heat_hold: "No heat requested",
  heat_range: "Dial limit. Check the lever.",
  heat_fault: "Paused. Check the lever and heat, then restart Auto.",
  heat_no_response: "No warming. Check the lever and heat, then restart Auto.",
  probe: "Paused. Check the room sensor.", clock: "Paused. Sync the clock.",
  rack: "Paused. Calibrate the rack.", storage: "Paused. Position not saved."
};
const autoFault = new Set(["probe", "clock", "rack", "storage", "heat_fault", "heat_no_response"]);
let windowMode = null, windowBusy = false, windowRequested = null, windowError = "", windowStale = false;
async function readWindowMode() {
  const {state: raw} = await request("/text_sensor/WindowMode");
  const [mode, remaining, outdoor, desk, target] = raw.split(",");
  if (mode === "off") return {mode};
  if (mode !== "on" || ![remaining,outdoor,desk,target].every(v => /^-?\d+$/.test(v)) ||
      Number(remaining) < 0) throw Error("Invalid window boost status");
  return {mode, remaining:Number(remaining), outdoor:Number(outdoor), desk:Number(desk), target:Number(target)};
}
function renderWindowBoost() {
  const active = windowMode?.mode === "on";
  const stale = !online || windowStale;
  const label = active ? "Active" : "Off";
  setText("windowBoostMode", windowMode ? label + (stale ? " · last confirmed" : "") : "");
  el("windowBoostDetails").hidden = !active;
  el("windowBoostHelp").hidden = active;
  if (active) {
    const mins = Math.ceil(windowMode.remaining / 60);
    const duration = mins >= 60 ? Math.floor(mins/60) + " hr " + mins%60 + " min" : mins + " min";
    const remaining = mins ? duration + " until schedule change" : "Until switched off";
    setText("windowBoostInfo", "Target " + windowMode.target + "°F · " + remaining +
      " · DC at start " + (windowMode.outdoor/10).toFixed(1) + "°F · Estimated desk " + (windowMode.desk/10).toFixed(1) + "°F");
  } else setText("windowBoostInfo", "");
  const eligible = autoControl?.mode === "on" && learning?.mode === "heat" &&
    autoControl.target >= 62 && autoControl.target <= 71 &&
    ["heat_hold","heat_coast"].includes(autoControl.status) &&
    state?.[0] === 2 && state[1] === state[2] && !state[5];
  const toggle = el("windowBoostToggle");
  toggle.checked = windowBusy ? windowRequested === "on" : active;
  toggle.disabled = windowBusy || !online || !windowMode || (!active && (!eligible || stale));
  const reason = autoControl?.mode !== "on" || learning?.mode !== "heat"
    ? "Available with Auto Heat."
    : autoControl.target < 62 || autoControl.target > 71
      ? "Use an Auto target from 62–71°F."
      : "Wait for the current heat cycle to finish.";
  setText("windowBoostStatus", windowBusy ? (windowRequested === "off" ? "Stopping…" : "Checking DC weather…")
    : windowError || (stale ? "Waiting for the thermostat…" : !windowMode ? "Checking window status…"
      : !active && !eligible ? reason : ""));
}
async function pollWindowMode() {
  if (!windowBusy) {
    const prior = windowMode;
    try {
      const fresh = await readWindowMode();
      if (!windowBusy && windowMode === prior) {
        if (fresh.mode !== prior?.mode) windowError = "";
        windowMode = fresh;
        windowStale = false;
      }
    } catch { if (!windowBusy && windowMode === prior) windowStale = true; }
    renderWindowBoost();
  }
  setTimeout(pollWindowMode, 2000);
}
async function sendWindowBoost(value) {
  if (windowBusy || !online) return;
  windowBusy = true; windowRequested = value; windowError = ""; renderWindowBoost();
  try {
    let command = "off";
    if (value !== "off") {
      if (autoControl?.mode !== "on" || learning?.mode !== "heat" || autoControl.target < 62 || autoControl.target > 71 || state?.[0] !== 2 || state[1] !== state[2] || state[5] ||
          !["heat_hold","heat_coast"].includes(autoControl.status)) throw Error("Use Auto Heat at 62–71°F and wait until heat is idle.");
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 6000);
      let observation;
      try {
        const response = await fetch("https://api.weather.gov/stations/KDCA/observations/latest", {
          mode:"cors", credentials:"omit", referrerPolicy:"no-referrer", signal:controller.signal, cache:"no-store"
        });
        if (!response.ok) throw Error("Weather service unavailable.");
        observation = await response.json();
      } finally { clearTimeout(timer); }
      const props = observation?.properties, epoch = Date.parse(props?.timestamp) / 1000;
      const now = Date.now()/1000;
      if (props?.temperature?.unitCode !== "wmoUnit:degC" || !Number.isFinite(props.temperature.value) ||
          !Number.isFinite(epoch) || epoch > now || now-epoch > 3600) throw Error("Weather reading is missing, invalid, or older than 60 minutes.");
      command = `on,${Math.round(props.temperature.value*9/5*10+320)},${Math.floor(epoch)}`;
    }
    await request("/text/WindowCommand/set?value=" + encodeURIComponent(command), "POST");
    for (let i=0; i<8; i++) {
      await new Promise(resolve => setTimeout(resolve,400));
      windowMode = await readWindowMode();
      windowStale = false;
      if (windowMode.mode === value) return;
    }
    throw Error("No confirmation from thermostat.");
  } catch (err) {
    windowError = err?.message?.startsWith("HTTP 4") && value === "on"
      ? "Thermostat declined the boost. It may be too warm outside or the target limit was reached."
      : err?.message || "Window switch failed. Try again.";
  } finally {
    windowBusy = false;
    windowRequested = null;
    renderWindowBoost();
  }
}
el("windowBoostToggle").onchange = () => sendWindowBoost(el("windowBoostToggle").checked ? "on" : "off");
async function readAuto() {
  const {state: raw} = await request("/text_sensor/RoomControl");
  const [mode, targetText, status] = raw.split(",");
  const target = Number(targetText);
  if (!["off", "on"].includes(mode) || !Number.isInteger(target) ||
      (mode === "off" ? target !== 0 : target < minF || target > maxF) ||
      !Object.hasOwn(autoStatusText, status))
    throw Error("Missing automatic control status");
  return {mode, target, status};
}
function autoReady() {
  if (!state || state[0] !== 2) return "Finish calibration before enabling auto adjust.";
  if (!roomData || roomData[0] !== "matched") return "Match the room probe before enabling auto adjust.";
  if (!schedule) return "Waiting for schedule and clock status.";
  if (schedule[0] && schedule.at(-1) < 0) return "Sync the thermostat clock before enabling auto adjust.";
  if (roomData[2] < 350 || roomData[2] > 1100) return "Check the room reading before enabling Auto adjust.";
  return "Ready";
}
function renderAuto() {
  const known = !!autoControl;
  const on = autoControl?.mode === "on";
  const shownOn = on;
  const readiness = autoReady();
  const canStart = readiness.startsWith("Ready");
  const switcher = el("autoEnabled");
  switcher.checked = known && (on || (autoBusy && autoRequested === "on"));
  switcher.disabled = !known || autoBusy || !online || pending || !!holdSession || matching || saving ||
    (!on && (!canStart || !state || state[1] !== state[2]));
  const modeName = learning?.mode === "heat" ? "Heat" : learning?.mode === "cool" ? "Cool" : "None";
  el("autoMode").textContent = !known ? "" : shownOn ? (modeName === "None" ? "" : modeName) : "Off";
  el("modeSummary").textContent = learning ? modeName : "";
  el("autoAvailability").textContent = !known ? "Connecting…" : shownOn || canStart ? "" : readiness;
  el("autoAvailability").classList.toggle("alert", known && !shownOn && !canStart);
  el("manualRoom").hidden = shownOn;
  el("manualRoom").textContent = "Room " + el("roomValue").textContent;
  el("autoPanel").hidden = !shownOn;
  el("roomForm").hidden = shownOn || !roomData || !["matched", "estimate", "range"].includes(roomData[0]);
  el("clearRoom").hidden = shownOn || !roomData || !roomData[3];
  el("matchRoom").disabled = shownOn || matching;
  el("clearRoom").disabled = shownOn || matching;
  if (shownOn) {
    const roomReadable = roomData && ["matched", "estimate"].includes(roomData[0]);
    el("autoActual").textContent = roomReadable ? (roomData[2] / 10).toFixed(1) + "°F" : "—";
    el("autoDial").textContent = state ? state[4] + "°F" : "—";
    if (!autoTargetEditing && autoControl) {
      el("autoTarget").value = autoControl.target;
      el("autoTargetValue").textContent = autoControl.target + "°F";
    }
    setText("autoStatus", autoStatusText[autoControl?.status] || "Checking automatic adjustment…");
    el("autoStatus").classList.toggle("alert", autoFault.has(autoControl.status) ||
        ["limit","heat_range"].includes(autoControl.status));
    el("autoScheduleHint").textContent = autoTargetEditing && schedule?.[0]
      ? "Until the next schedule change" : "";
    el("applyAutoTarget").disabled = autoBusy || pending || !online || !!holdSession ||
      matching || saving || !state || state[1] !== state[2] || autoFault.has(autoControl?.status);
  }
  el("learningMode").value = learning?.mode || "none";
  const modeLocked = pending || !!holdSession || !state || state[1] !== state[2] ||
    autoBusy || learningBusy || !online || autoFault.has(autoControl?.status) ||
    autoControl?.status === "heat_request";
  el("learningMode").disabled = !learning || modeLocked;
  renderWindowBoost();
  const observations = learning?.count || 0;
  const learned = learning && learning.mode !== "none";
  const offset = learning ? learning.offset / 10 : 0;
  el("learningStatus").textContent = !learned
    ? ""
    : learning.mode === "heat"
      ? shownOn ? "" : "Turn on Auto for heat estimates."
    : !shownOn
      ? "Turn on Auto to learn."
    : (observations >= 2 ? "Ready" : "Collecting · " + observations + " of 2 separate observations") +
      " · " + learning.mode + " offset " + (offset >= 0 ? "+" : "") + offset.toFixed(1) +
      "°F. Each recovery must stay in range for 30 minutes.";
  el("resetLearning").hidden = !learned;
  el("resetLearning").disabled = modeLocked || !learned;
  renderHeatCycle();
}
async function readHeatCycle() {
  const {state: raw} = await request("/text_sensor/HeatCycle");
  if (!/^\d+,\d+,\d+,\d+$/.test(raw)) throw Error("Missing Heat estimate");
  const values = raw.split(",").map(Number);
  if (values.length !== 4 || !values.every(Number.isInteger))
    throw Error("Missing Heat estimate");
  const [onF, offF, lead10, count] = values;
  const noProjection = onF === 0 && offF === 0;
  if ((!noProjection && (onF < 56 || onF > 80 || offF < 56 || offF > 80 || onF < offF)) ||
      lead10 < 0 || lead10 > 20 || count < 0 || count > 99)
    throw Error("Invalid Heat estimate");
  return {onF,offF,lead10,count,noProjection};
}
function heatCount(count) { return count + (count === 1 ? " cycle" : " cycles"); }
function renderHeatCycle() {
  const output = el("heatCycleLive");
  const enabled = autoControl?.mode === "on" && learning?.mode === "heat";
  el("heatNow").hidden = !enabled;
  const status = autoControl?.status;
  const wait = diagnostics?.[0], rate = diagnostics?.[1];
  setText("heatWait", !enabled || !online ? "Timing unavailable"
    : autoFault.has(status) || status === "heat_range" ? "Paused"
    : status === "heat_request" ? "Requesting heat"
    : !diagnostics ? "Timing unavailable"
    : wait ? "Eligible in " + Math.floor(wait/60) + ":" + String(wait%60).padStart(2,"0")
    : status === "settling" ? "Sampling room" : "Eligible now");
  setText("heatRate", !online || rate == null || rate === -10000 ? "— °F/min"
    : (rate > 0 ? "+" : "") + (rate/100).toFixed(2) + " °F/min");
  output.hidden = !enabled;
  el("heatMap").hidden = !enabled;
  if (!enabled) el("heatMap").open = false;
  if (!enabled) return;
  if (!heatCycle) { output.textContent = "Waiting for heat data…"; return; }
  const idle = status === "heat_hold" || status === "heat_coast";
  const predicted = diagnostics?.[7];
  const rows = [
    ...(windowMode?.mode === "on" ? [["Window boost target", windowMode.target + "°F"]] : []),
    ["Dial for heat", heatCycle.noProjection ? "—" : heatCycle.onF + "°F"],
    ["Dial after heat", heatCycle.noProjection ? "—" : heatCycle.offF + "°F"],
    ...(idle && predicted != null && predicted !== -10000
      ? [["Est. room at heat onset", (predicted/100).toFixed(1) + "°F"]] : []),
    ...(diagnostics?.[8] ? [["Learned delay", diagnostics[6] + " s"]] : []),
    ...(status === "heat_request" && diagnostics
      ? [["Room cutoff", (diagnostics[2]/100).toFixed(1) + "°F"]] : []),
    ["Rise after cutoff", (heatCycle.lead10/10).toFixed(1) + "°F"],
    ["Learning", heatCount(heatCycle.count)],
    ...(diagnostics?.[5] ? [["Typical rise", (diagnostics[3]/100).toFixed(2)+" °F/min"],
                           ["Typical drop", (diagnostics[4]/100).toFixed(2)+" °F/min"]] : [])
  ];
  const key = JSON.stringify(rows);
  if (key !== output.dataset.key || !output.children.length) {
    output.dataset.key = key;
    output.innerHTML = rows.map(([label,value]) =>
      "<div><dt>" + label + "</dt><dd>" + value + "</dd></div>").join("");
  }
}
function parseHeatMap(raw) {
  const [version,...entries] = raw.split(";");
  if (version !== "v1" || entries.length > maxF-minF+1) throw Error("Invalid settings");
  const seen = new Set();
  const valid = (dial,n,minimum) => n === 0 ? dial === 0 : dial >= minimum && dial < maxF;
  return entries.map(entry => {
    if (!/^\d{1,2}(,\d{1,2}){4}$/.test(entry)) throw Error("Invalid row");
    const [room,on,starts,off,stops] = entry.split(",").map(Number);
    if (room < minF || room > maxF || seen.has(room) ||
        !valid(on,starts,minF+1) || !valid(off,stops,minF))
      throw Error("Invalid setting");
    seen.add(room);
    return [room,on,starts,off,stops];
  });
}
let mapTimer, mapRequest = 0;
async function refreshHeatMap() {
  clearTimeout(mapTimer);
  const current = ++mapRequest;
  const panel = el("heatMap"), table = panel.querySelector("table"), status = el("heatMapStatus");
  if (!panel.open || panel.hidden || !el("settings").open || document.hidden) {
    table.hidden = true;
    status.textContent = "";
    return;
  }
  if (table.hidden) status.textContent = "Checking settings…";
  try {
    const {state: raw} = await request("/text_sensor/HeatMap");
    if (current !== mapRequest) return;
    const rows = parseHeatMap(raw);
    const value = (dial,n) => n ? dial + "°F <span>×" + n + "</span>" : "—";
    el("heatMapRows").innerHTML = rows.map(([room,on,starts,off,stops]) =>
      '<tr><th scope="row">' + room + "°F</th><td>" + value(on,starts) +
      "</td><td>" + value(off,stops) + "</td></tr>").join("");
    table.hidden = !rows.length;
    status.textContent = rows.length ? "× shows how many times the room responded." : "No settings learned yet.";
  } catch {
    if (current !== mapRequest) return;
    table.hidden = true;
    status.textContent = "Learned settings unavailable.";
  }
  mapTimer = setTimeout(refreshHeatMap,15000);
}
el("settings").addEventListener("toggle",refreshHeatMap);
el("heatMap").addEventListener("toggle",refreshHeatMap);
document.addEventListener("visibilitychange",refreshHeatMap);
async function pollDiagnostics() {
  // Other polls render the page while this request is in flight.
  let next = null;
  if (!document.hidden && autoControl?.mode === "on" && learning?.mode === "heat") {
    try {
      const {state} = await request("/text_sensor/HeatDiagnostics");
      const a = state.split(",").map(Number);
      if (/^\d+,-?\d+,\d+,\d+,\d+,\d+(,\d+,-?\d+,\d+)?$/.test(state) &&
          a.every(Number.isSafeInteger) && a[0]<=30 && a[2]>=5400 && a[2]<=8000 &&
          (a.length===6 || (a[6]>=10 && a[6]<=180 && a[8]<=99 &&
            (a[7]===-10000 || (a[7]>=500 && a[7]<=12500)))))
        next = a;
    } catch {}
  }
  diagnostics = next;
  renderHeatCycle();
  setTimeout(pollDiagnostics,1000);
}
async function pollHeatCycle() {
  try {
    heatCycle = await readHeatCycle();
  } catch {
    heatCycle = null;
  }
  renderHeatCycle();
  setTimeout(pollHeatCycle,1000);
}
let autoTargetEditing = false;
async function sendAuto(value, confirms) {
  if (autoBusy || pending || !online || holdSession || matching || saving) return;
  if (value !== "off" && (!state || state[1] !== state[2] || !autoReady().startsWith("Ready"))) return;
  autoBusy = true;
  autoRequested = value;
  el("autoResult").textContent = "Sending…";
  editing = false;
  render();
  try {
    await request("/text/AutoCommand/set?value=" + encodeURIComponent(value), "POST");
    for (let i = 0; i < 8; i++) {
      await new Promise(resolve => setTimeout(resolve, 500));
      const data = await readAuto();
      autoControl = data;
      if (confirms(data)) {
        autoTargetEditing = false;
        el("autoResult").textContent = "Saved.";
        return;
      }
    }
    throw Error("No confirmation");
  } catch {
    el("autoResult").textContent = "Change unconfirmed. Check the connection and try again.";
  } finally {
    autoBusy = false;
    autoRequested = null;
    render();
  }
}
el("autoEnabled").onchange = () => {
  if (el("autoEnabled").checked) {
    if (!autoReady().startsWith("Ready")) { el("autoEnabled").checked = false; return; }
    sendAuto("on", data => data.mode === "on");
  } else {
    sendAuto("off", data => data.mode === "off");
  }
};
el("autoTarget").oninput = () => {
  autoTargetEditing = true;
  el("autoTargetValue").textContent = el("autoTarget").value + "°F";
  el("autoScheduleHint").textContent = schedule?.[0] ? "Until the next schedule change" : "";
};
el("applyAutoTarget").onclick = () => {
  const value = Number(el("autoTarget").value);
  sendAuto(String(value), data => data.mode === "on" && data.target === value);
};
function readLearning() {
  return request("/text_sensor/RoomLearning").then(({state: raw}) => {
    const [mode, offsetText, countText] = raw.split(",");
    const offset = Number(offsetText), count = Number(countText);
    if (!["none", "heat", "cool"].includes(mode) || !Number.isInteger(offset) ||
        !Number.isInteger(count) || count < 0) throw Error("Missing learning status");
    return {mode, offset, count};
  });
}
async function sendLearning(value, confirms) {
  if (learningBusy || autoBusy || !online) return;
  learningBusy = true;
  el("learningResult").textContent = "Sending…";
  render();
  try {
    await request("/text/LearnCommand/set?value=" + encodeURIComponent(value), "POST");
    for (let i = 0; i < 8; i++) {
      await new Promise(resolve => setTimeout(resolve, 500));
      learning = await readLearning();
      if (await confirms(learning)) {
        if (value === "reset") refreshHeatMap();
        el("learningResult").textContent = value === "reset"
          ? "All learning reset."
          : "Learning mode saved.";
        return;
      }
    }
    throw Error("No confirmation");
  } catch {
    el("learningResult").textContent = "Change unconfirmed. Check the connection and try again.";
  } finally {
    learningBusy = false;
    render();
  }
}
el("learningMode").onchange = () => {
  const mode = el("learningMode").value;
  sendLearning(mode, data => data.mode === mode);
};
el("resetLearning").onclick = () => sendLearning("reset", async data => {
  if (data.offset !== 0 || data.count !== 0) return false;
  heatCycle = await readHeatCycle();
  return heatCycle.lead10 === 0 && heatCycle.count === 0;
});
async function pollLearning() {
  if (!learningBusy && !autoBusy) {
    try { const data = await readLearning(); if (!learningBusy) learning = data; }
    catch { /* Keep the last good reading while the controller reconnects. */ }
    render();
  }
  setTimeout(pollLearning, 1500);
}
async function pollAuto() {
  if (!autoBusy) {
    try {
      const data = await readAuto();
      if (!autoBusy) {
        if (autoControl && data.target !== autoControl.target) {
          autoTargetEditing = false;
          el("autoResult").textContent = "";
          el("learningResult").textContent = "";
        }
        autoControl = data;
      }
    }
    catch { /* Keep the last confirmed mode; do not assume auto is off. */ }
    render();
  }
  setTimeout(pollAuto, 500);
}
async function pollRoom() {
  if (!matching && !pending && !holdSession) {
    try {
      const data = await readRoom();
      if (!matching) { roomData = data; showRoom(...data); render(); }
    } catch {
      if (!matching) { roomData = ["unavailable",-1,0,0]; showRoom(...roomData); render(); }
    }
  }
  setTimeout(pollRoom,3000);
}
async function saveReference(value) {
  if (matching || !online) return;
  matching = el("matchRoom").disabled = el("clearRoom").disabled = true;
  el("roomResult").textContent = "Checking reading…";
  try {
    await request("/number/RoomReference/set?value=" + encodeURIComponent(value),"POST");
    for (let i=0; i<7; i++) {
      await new Promise(resolve => setTimeout(resolve,300));
      const data = await readRoom();
      if (data[3] !== Math.round(value*10) || (value && data[0] !== "matched")) continue;
      roomData = data;
      showRoom(...data);
      el("referenceF").value = "";
      el("roomResult").textContent = value ? "Room reference set." : "Room reference cleared.";
      return;
    }
    throw Error("Unconfirmed");
  } catch {
    el("roomResult").textContent = "Change unconfirmed. Check D32 and try again.";
  } finally {
    matching = el("matchRoom").disabled = el("clearRoom").disabled = false;
  }
}
el("roomForm").onsubmit = event => {
  event.preventDefault();
  if (!el("roomForm").hidden && el("roomForm").checkValidity())
    saveReference(el("referenceF").valueAsNumber);
};
el("clearRoom").onclick = () => saveReference(0);
poll();
pollSchedule();
pollRoom();
pollAuto();
pollWindowMode();
pollLearning();
pollHeatCycle();
pollDiagnostics();
pollBacklash();

// The chart consumes only timestamped readings from this controller. Nothing
// in this block can write to the motor, room target, or learning settings.
(() => {
  const plot = el("historyPlot"), cursor = el("historyCursor");
  const cacheKey = "thermostat.chart.v1";
  const zone = {timeZone:"America/New_York"};
  const format = options => new Intl.DateTimeFormat("en-US", {...zone,...options});
  const time = format({hour:"numeric",minute:"2-digit"});
  const day = format({weekday:"short",hour:"numeric"});
  const stamp = format({weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
  const signed = n => (n > 0 ? "+" : "") + n.toFixed(1) + "°F";
  const temperature = n => n == null ? "—" : n.toFixed(1) + "°F";
  const buttons = document.querySelectorAll("#historyRanges button");
  let span = 24, samples = [], visible = [], selected = null;
  let chartX, onlineHistory = false, loading = false;
  let storage = null, storageBusy = false, savingHistory = false;
  let saveMessage = "";
  const saveButton = el("saveHistory");
  const savedAt = el("historySavedAt");
  const saveMessageNode = el("historySaveMessage");
  const saveTime = seconds => seconds ? stamp.format(seconds*1000) : "";

  async function readStorage() {
    const {state: raw} = await request("/text_sensor/HistoryStorage");
    const [mode, savedText, latestText] = raw.split(",");
    const saved = Number(savedText), latest = Number(latestText);
    if (!["saved","pending","waiting","error"].includes(mode) ||
        !Number.isSafeInteger(saved) || !Number.isSafeInteger(latest) ||
        saved < 0 || latest < 0 || saved > 4102444800 || latest > 4102444800)
      throw Error("Missing history save status");
    return {mode,saved,latest};
  }

  function renderStorage() {
    const current = storage;
    const hasLatest = !!current?.latest;
    const isSaved = hasLatest && current.saved >= current.latest;
    saveButton.disabled = !current || storageBusy || savingHistory || !hasLatest || isSaved;
    saveButton.textContent = savingHistory ? "Saving…" : isSaved ? "History saved" : "Save history now";
    el("saveWarning").textContent = current?.mode === "error" ? "History save failed" : "";
    if (!current) savedAt.textContent = "Saved time unavailable.";
    else if (current.saved) savedAt.textContent = "Last saved · " + saveTime(current.saved);
    else savedAt.textContent = "No saved checkpoint yet.";
    if (savingHistory) saveMessageNode.textContent = "Waiting for flash confirmation…";
    else if (saveMessage) saveMessageNode.textContent = saveMessage;
    else if (!current) saveMessageNode.textContent = "History save status unavailable. Check the connection.";
    else if (!hasLatest) saveMessageNode.textContent = "No history reading to save yet.";
    else if (current.mode === "pending") saveMessageNode.textContent = "Autosave is on · every 5 minutes while idle.";
    else if (current.mode === "error" && !isSaved) saveMessageNode.textContent =
      "The last save did not complete. Retry before unplugging.";
    else if (isSaved) saveMessageNode.textContent = "Autosave is on · all current readings saved.";
    else saveMessageNode.textContent = "New readings are ready to save.";
  }

  async function saveHistoryNow() {
    if (savingHistory || !storage || saveButton.disabled) return;
    savingHistory = true;
    saveMessage = "";
    renderStorage();
    let requestedSample = 0;
    try {
      // Confirm that the requested sample actually reached flash.
      storageBusy = true;
      const before = await readStorage();
      storage = before;
      storageBusy = false;
      if (!before.latest || before.saved >= before.latest) {
        saveMessage = before.latest ? "All current readings are already saved." : "No history reading to save yet.";
        return;
      }
      requestedSample = before.latest;
      renderStorage();
      await request("/button/SaveHistory/press", "POST");
      for (let attempt = 0; attempt < 15; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        storage = await readStorage();
        renderStorage();
        if (storage.saved >= requestedSample) {
          saveMessage = "Checkpoint confirmed through " + saveTime(requestedSample) + ".";
          return;
        }
        if (storage.mode === "error")
          throw Error("The controller reported a save error.");
      }
      throw Error("No checkpoint confirmation.");
    } catch {
      saveMessage = "Save not confirmed. Keep the device powered and try again.";
    } finally {
      storageBusy = false;
      savingHistory = false;
      renderStorage();
    }
  }
  saveButton.onclick = saveHistoryNow;

  async function pollStorage() {
    if (!savingHistory && !storageBusy) {
      storageBusy = true;
      try {
        const next = await readStorage();
        if (!savingHistory) {
          if (next.latest !== storage?.latest || next.saved !== storage?.saved) saveMessage = "";
          storage = next;
        }
      } catch {
        if (!savingHistory) { storage = null; saveMessage = ""; }
      } finally {
        storageBusy = false;
        renderStorage();
      }
    }
    setTimeout(pollStorage,5000);
  }

  // Blank fields are unknown. A first observation has no usable offset yet.
  function parse(csv) {
    const rows = [];
    for (const raw of csv.trim().split(/\r?\n/)) {
      if (!raw) continue;
      const fields = raw.split(",");
      if (![7,9].includes(fields.length) || fields.some(v => v && !/^-?\d+$/.test(v))) continue;
      const [at,room,target,dial,mode,trim,count,older,newer] = fields.map(v => v === "" ? null : Number(v));
      if (!(at >= 1767225600 && at < 4102444800) || mode == null || mode < 0 || mode > 4 ||
          count == null || count < 0 || count > 99 || (room != null && (room < 50 || room > 1250)) ||
          (target != null && (target < minF || target > maxF)) ||
          (dial != null && (dial < minF*10 || dial > maxF*10)) ||
          (trim != null && (mode === 4 ? trim < 0 || trim > 20 : Math.abs(trim) > 40))) continue;
      if (fields.length===9 && (mode!==4 || older==null || newer==null || newer<0 || (older<=newer && older!==0) || newer>older || older>300)) continue;
      rows.push({at, older, newer, room:room == null ? null : room/10, target, dial:dial == null ? null : dial/10,
        mode, trim:mode === 4 ? (trim == null ? null : trim/10) :
          mode >= 2 && count >= 2 && trim != null ? trim/10 : null, count,raw});
    }
    return rows;
  }

  function merge(rows) {
    const byMinute = new Map();
    for (const row of [...samples,...rows]) byMinute.set(Math.floor(row.at/60),row);
    const newest = rows.length ? rows[rows.length-1].at : Math.floor(Date.now()/1000);
    samples = [...byMinute.values()].filter(r => r.at <= newest && r.at > newest-168*3600)
      .sort((a,b) => a.at-b.at);
  }

  function select(i) {
    if (!visible.length) return;
    const r = visible[i];
    selected = i === visible.length-1 ? null : r.at;
    cursor.value = r.at;
    const when = stamp.format(r.at*1000);
    el("historyTime").textContent = (selected === null ? "Latest · " : "") + when;
    el("histRoom").textContent = temperature(r.room);
    el("histGoalLabel").textContent = r.mode || !r.target ? "Target" : "Schedule";
    el("histGoal").textContent = r.target == null ? "—" : r.target + "°F";
    el("histDial").textContent = temperature(r.dial);
    const mode = r.mode === 2 ? "heat" : "cool";
    el("historyLearning").textContent = r.mode === 4
      ? (r.count ? heatCount(r.count) + (r.trim == null ? "" : " · " + r.trim.toFixed(1) + "°F historical rise") : "Learning first cycle")
      : r.mode === 0 ? "Auto off" : r.mode === 1 ? "Learning off" :
      r.trim == null ? "Learning · " + r.count + " of 2" :
      "Auto " + mode + " · " + signed(r.trim) + " offset · " + r.count + " observations";
    if (r.older && r.newer===0) el("historyTime").textContent += " · Heat requested";
    cursor.setAttribute("aria-valuetext",when + ", room " + temperature(r.room) + ", " +
      el("histGoalLabel").textContent + " " + el("histGoal").textContent + ", dial " + temperature(r.dial));
    el("histMarker").setAttribute("transform","translate(" + chartX(r.at) + " 0)");
  }

  const views = el("views").querySelectorAll("button");
  let evidenceTimer, evidenceId=0;
  async function evidence() {
    clearTimeout(evidenceTimer);
    const id = ++evidenceId;
    if (el("performance").hidden || document.hidden) return;
    const box = el("evidence");
    try {
      const {state} = await request("/text_sensor/HeatMap");
      if (id!==evidenceId) return;
      const rows = parseHeatMap(state);
      const line = (key,n) => "<div><span>"+key+"</span><strong>"+n+(n===1?" sample":" samples")+"</strong></div>";
      let html = heatCycle ? line("Rise after cutoff",heatCycle.count) : "";
      if (diagnostics) html += line("Room rates",diagnostics[5]);
      if (diagnostics?.[8] != null) html += line("Heat delay",diagnostics[8]);
      for (const [room,on,starts,off,stops] of rows) {
        if (starts) html += line(room+"°F · Call "+on+"°F",starts);
        if (stops) html += line(room+"°F · Release "+off+"°F",stops);
      }
      box.innerHTML = html || "No observations yet.";
    } catch { if (id===evidenceId) box.textContent = "Learning unavailable."; }
    if (id===evidenceId) evidenceTimer=setTimeout(evidence,15000);
  }
  for (const b of views) b.onclick = () => {
    for (const v of views) {
      v.setAttribute("aria-pressed",String(v===b));
      el(v.getAttribute("aria-controls")).hidden = v!==b;
    }
    evidence();
    draw();
  };
  document.addEventListener("visibilitychange",evidence);
  function performanceStats(bands,latest) {
    let seconds=0, within=0, error=0, peak=0, tracked=0, starts=0;
    let k=0;
    for (let i=1;i<visible.length;i++) {
      const a=visible[i-1], b=visible[i], dt=b.at-a.at;
      if (a.mode!==4 || b.mode!==4 || dt<=0 || dt>(b.at>latest-3480?95:330)) continue;
      if (a.older!=null && b.older!=null) {
        tracked+=dt;
        while (k<bands.length && bands[k][0]<=b.at) {
          if (bands[k][0]>a.at) starts++;
          k++;
        }
      }
      if (a.room==null || b.room==null || !a.target || a.target!==b.target) continue;
      seconds+=dt;
      for (const r of [a,b]) {
        const delta=r.room-r.target;
        error+=Math.abs(delta)*dt/2;
        if (Math.abs(delta)<=0.5) within+=dt/2;
        peak=Math.max(peak,delta);
      }
    }
    el("avgError").textContent=seconds ? (error/seconds).toFixed(2)+"°F" : "—";
    el("peakError").textContent=seconds ? peak.toFixed(1)+"°F" : "—";
    el("inBand").textContent=seconds ? Math.round(100*within/seconds)+"%" : "—";
    el("frequency").textContent=tracked>=900 ? (starts*3600/tracked).toFixed(1) : "—";
    const duration = s => s<3600 ? Math.round(s/60)+" min" : (s/3600).toFixed(1)+" h";
    el("coverage").textContent="Auto Heat · "+duration(seconds)+" sampled · "+duration(tracked)+" tracked for requests";
  }
  function draw() {
    const latest = samples.length ? samples[samples.length-1].at : Math.floor(Date.now()/1000);
    visible = samples.filter(row => row.at > latest - span*3600);
    const n = visible.length;
    cursor.disabled = n < 2;
    const w = Math.max(245,plot.clientWidth), left = 36, right = w-6;
    const top = 17, bottom = 164, zero = 231;
    const start = n ? Math.min(visible[0].at,latest-600) : latest-span*3600;
    cursor.min = start;
    cursor.max = latest;
    chartX = at => +(left + (at-start)/(latest-start)*(right-left)).toFixed(1);
    const temps = visible.flatMap(r => [r.room,r.dial,r.target]).filter(v => v != null);
    const lo = temps.length ? Math.floor(Math.min(...temps))-1 : 60;
    const hi = temps.length ? Math.ceil(Math.max(...temps))+1 : 80;
    const step = Math.max(1,Math.ceil((hi-lo)/4));
    const y = v => +(bottom - (v-lo)*(bottom-top)/(step*4)).toFixed(1);
    const dy = v => zero - v*5;
    const text = (x,y,align,value) => '<text x="'+x+'" y="'+y+'" text-anchor="'+align+'">'+value+'</text>';
    const grid = at => '<path stroke="#d2dcd7" d="M'+left+' '+at+'H'+right+'"/>';
    let svg = '<svg viewBox="0 0 '+w+' 284" role="img" aria-label="Room, target and dial in Fahrenheit with learned offset over time">';
    // Each interval describes only the preceding five minutes. Merge the
    // overlapping reports without extending a request through missing data.
    const bands = [];
    for (const r of visible) {
      if (!r.older) continue;
      const a = Math.max(start,r.at-r.older), b = r.at-r.newer;
      if (a>=b) continue;
      const prev = bands[bands.length-1];
      if (prev && a<=prev[1]) prev[1]=Math.max(prev[1],b);
      else bands.push([a,b]);
    }
    performanceStats(bands,latest);
    el("heatKey").hidden = !bands.length;
    let shading = "";
    for (const [a,b] of bands) {
      const x = Math.min(right-1,chartX(a));
      shading += "M"+x+" "+top+"H"+Math.max(x+1,chartX(b))+"V"+bottom+"H"+x+"Z";
    }
    if (shading) svg += '<path id="heatBands" fill="#f8d5ac" fill-rule="nonzero" d="'+shading+'"><title>Heat requested</title></path>';
    for (let i=0;i<=4;i++) {
      const value = lo+step*i;
      svg += grid(y(value)) + text(left-7,y(value)+4,"end",value+"°");
    }
    const formatter = latest-start >= 86400-600 ? day : time;
    for (const [fraction,align] of [[0,"start"],[.5,"middle"],[1,"end"]]) {
      const at = start + fraction*(latest-start);
      svg += text(chartX(at),278,align,formatter.format(at*1000));
    }
    svg += text(0,193,"start","Mode adjustment") + grid(zero);
    for (const v of [-4,0,4]) svg += text(left-7,dy(v)+4,"end",(v>0?"+":"")+v+"°");

    // A target is a step, while room readings interpolate only between nearby
    // samples. Do not join unrelated offsets when the target or mode changes.
    function trace(key,scale,width,dashed=false) {
      let path = "", markers = "", prev = null, point = null;
      const color = "var(--" + ({target:"goal",trim:"learn"}[key] || key) + ")";
      function dot(p) {
        return '<circle cx="'+chartX(p.at)+'" cy="'+scale(p[key])+'" r="2.7" fill="'+color+'"/>';
      }
      for (const row of visible) {
        const maxGap = row.at > latest-3480 ? 95 : 330;
        const breakLine = !prev || row.at-prev.at > maxGap ||
          (key==="trim" && (prev.target!==row.target || prev.mode!==row.mode)) ||
          (key==="target" && !prev.mode !== !row.mode);
        if (row[key] == null || breakLine) {
          if (point) markers += dot(point);
          prev = point = null;
          if (row[key] == null) continue;
        }
        const x = chartX(row.at), y = scale(row[key]);
        if (!prev) {
          path += "M"+x+" "+y;
          point = row;
        } else {
          path += key==="room" ? "L"+x+" "+y : "H"+x+"V"+y;
          point = null;
          if (key==="trim" && prev.count !== row.count) markers += dot(row);
        }
        prev = row;
      }
      if (prev) markers += dot(prev);
      return '<path fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linejoin="round" '+
        (dashed ? 'stroke-dasharray="6 4" ' : '')+'d="'+path+'"/>'+markers;
    }
    svg += trace("dial",y,3.4) + trace("room",y,2.5) + trace("target",y,2,true) + trace("trim",dy,2);
    if (!visible.some(r => r.trim != null)) svg += text((left+right)/2,zero-8,"middle","No mode adjustment yet");
    if (n) svg += '<g id="histMarker"><path stroke="#233f43" stroke-width="1" stroke-dasharray="2 3" d="M0 9V169M0 202V255"/><circle cy="8" r="3" fill="#233f43"/></g>';
    plot.innerHTML = svg + "</svg>";
    el("historyStatus").textContent = !onlineHistory
      ? (n ? "Showing saved readings. Reconnecting…" : "History unavailable. Retrying…")
      : !n ? "Waiting for the thermostat clock and first sample."
      : n === 1 ? "First sample recorded. The lines will appear as readings arrive." : "";
    if (n) {
      const index = visible.findIndex(r => r.at === selected);
      select(index < 0 ? n-1 : index);
    } else {
      for (const id of ["histRoom","histGoal","histDial"]) el(id).textContent = "—";
      el("historyTime").textContent = el("historyLearning").textContent = "";
    }
  }

  for (const button of buttons) button.onclick = () => {
    span = +button.dataset.hours;
    for (const b of buttons) b.setAttribute("aria-pressed",String(b===button));
    draw();
  };
  // Hours on the plot have equal width even when sample intervals differ.
  cursor.oninput = () => nearest(chartX(+cursor.value));
  cursor.onkeydown = event => {
    const step = {ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[event.key];
    if (!step || !visible.length) return;
    event.preventDefault();
    const i = visible.findIndex(row => row.at === +cursor.value);
    select(Math.max(0,Math.min(visible.length-1,i+step)));
  };
  function nearest(px) {
    if (!visible.length) return;
    let best = 0;
    for (let i=1;i<visible.length;i++)
      if (Math.abs(chartX(visible[i].at)-px) < Math.abs(chartX(visible[best].at)-px)) best = i;
    select(best);
  }
  function inspect(event) { nearest(event.clientX - plot.getBoundingClientRect().left); }
  plot.onpointerdown = event => { plot.setPointerCapture(event.pointerId); inspect(event); };
  plot.onpointermove = event => { if (plot.hasPointerCapture(event.pointerId)) inspect(event); };
  window.addEventListener("resize",draw);

  let refreshTimer;
  async function refresh() {
    clearTimeout(refreshTimer);
    if (loading || document.hidden) return;
    loading = true;
    let retryMs = 15000;
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(),8000);
    try {
      const response = await fetch("/history.csv",{cache:"no-store",signal:abort.signal});
      if (!response.ok) throw Error();
      const csv = await response.text();
      const rows = parse(csv);
      if (csv.trim() && !rows.length) throw Error();
      merge(rows);
      onlineHistory = true;
      retryMs = rows.length ? 60000 : 6000;
      try { localStorage.setItem(cacheKey,samples.map(r => r.raw).join("\n")); }
      catch { /* Storage may be disabled or full. The device keeps recording. */ }
    } catch {
      onlineHistory = false;
    } finally {
      clearTimeout(timeout);
      loading = false;
      refreshTimer = setTimeout(refresh,retryMs);
      draw();
    }
  }
  try { merge(parse(localStorage.getItem(cacheKey) || "")); } catch { /* Private browsing */ }
  if (samples.length) draw();
  renderStorage();
  pollStorage();
  refresh();
  document.addEventListener("visibilitychange",refresh);
})();
