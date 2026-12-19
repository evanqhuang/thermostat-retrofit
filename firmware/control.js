document.title = "Thermostat";
const viewport = document.createElement("meta");
viewport.name = "viewport";
viewport.content = "width=device-width, initial-scale=1";
document.head.append(viewport);
const minF = 56, maxF = 80;
const windowOffsets = {closed:"0°F", open:"−3.6°F"};
const temperatures = Array.from({length:maxF - minF + 1}, (_, i) =>
  `<option value="${minF+i}">${minF+i}°F</option>`).join("");
document.body.innerHTML = `
<style>
*{box-sizing:border-box}
:root{--ink:#122f30;--muted:#415f60;--line:#cbdad5;--teal:#096558;--soft:#e1eeea;--rust:#9a301e}
body{margin:0;background:#f5f7f5;color:var(--ink);font:17px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums}
main{max-width:520px;margin:auto;padding:20px 20px 40px}
header,.row{display:flex;justify-content:space-between;align-items:center;gap:10px}
header{font-size:22px;font-weight:650;letter-spacing:-.65px;margin:4px 0 18px}
header span,#windowName,.etaTitle{display:flex;align-items:center;gap:9px}
.icon{flex:none;width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
header .icon{color:white;background:var(--teal);width:32px;height:32px;padding:5px;border-radius:10px}
:focus-visible{outline:3px solid #25897d;outline-offset:3px}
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
#autoControl{
  --edge:clamp(16px,5vw,24px);--rule:#e1e8e4;--thumb:26px;
  border:1px solid #dce5df;background:white;border-radius:24px;padding:12px var(--edge);
  box-shadow:0 2px 4px #173f3004,0 10px 28px #173f3008;margin-bottom:18px
}
#autoControl .row{margin:0}
#autoControl button{font-size:15px}
#autoTitle,#autoMode{font-size:18px;font-weight:620;letter-spacing:-.4px}
#autoMode:not(:empty):before{content:" "}
#autoPanel{padding-top:17px}
#autoStats{display:flex;justify-content:space-between;gap:6px}
#autoStats strong{display:block;font-size:clamp(43px,12.6vw,62px);font-weight:540;letter-spacing:-.065em;line-height:1.16}
#autoStats .unit{display:inline-block;font-size:.49em;vertical-align:top;letter-spacing:-.04em;margin: .22em 0 0 .09em}
#autoStats small{font-size:14px;font-weight:540}
#autoTargetLabel,#autoTargetCaption{color:var(--teal);text-align:right}
#autoTargetLabel{cursor:pointer}
#scale{position:relative;margin-top:6px;padding:0 0 26px}
#autoTarget{position:relative;display:block;appearance:none;-webkit-appearance:none;background:transparent;
  margin:0;padding:0;height:44px;cursor:pointer;z-index:1;border-radius:10px}
#autoTarget:disabled{opacity:.6;cursor:wait}
#autoTarget:focus-visible{outline:none}
#autoTarget:focus-visible::-webkit-slider-thumb{outline:2px solid var(--teal);outline-offset:3px}
#autoTarget:focus-visible::-moz-range-thumb{outline:2px solid var(--teal);outline-offset:3px}
#autoTarget::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:var(--thumb);height:var(--thumb);
  border:5px solid var(--teal);background:white;border-radius:50%;box-shadow:0 2px 6px #14332b38}
#autoTarget::-moz-range-thumb{box-sizing:border-box;width:var(--thumb);height:var(--thumb);
  border:5px solid var(--teal);background:white;border-radius:50%;box-shadow:0 2px 6px #14332b38}
#scaleMarks{position:absolute;top:19px;left:calc(var(--thumb)/2);right:calc(var(--thumb)/2);
  height:6px;border-radius:5px;background:linear-gradient(to right,var(--teal) var(--fill),#dae5e0 var(--fill));pointer-events:none}
#scaleMarks span{position:absolute;top:13px;width:0;display:flex;justify-content:center;
  color:var(--muted);font-size:12px;font-weight:500;padding-top:12px}
#scaleMarks span:before{position:absolute;content:"";top:0;height:8px;background:#819d94;width:1px}
#scaleMarks span:empty:before{height:4px;background:#b6c9c2}
#editTarget{padding-top:10px}
#editTarget .actions{display:grid;grid-template-columns:1fr 1.5fr;gap:10px}
#autoScheduleHint{display:block;font-size:14px;margin-bottom:10px}
#cancelTarget{background:#edf2ef;color:var(--ink)}
#etaLine{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px 10px;
  color:#164f46;background:#eaf5f0;border-radius:13px;margin:16px 0 2px;padding:12px 14px;font-size:14px}
.etaTitle{font-weight:500}
.etaTitle .icon{height:18px;width:18px;align-self:center}
#timeToTarget{font-size:15px;color:inherit;font-weight:620;line-height:1.4}
#autoActivity,#windowBoost .row{min-height:66px;padding:10px 0}
#autoActivity{display:flex;gap:10px;align-items:center}
#autoActivity>div:first-of-type{flex:1;min-width:0}
#autoStatus,#windowBoostTitle{font-size:16px;font-weight:560;letter-spacing:-.25px}
#dialLine,#windowBoostStatus,#windowBoostMode{display:block;font-size:14px;margin-top:2px}
#dialLine strong{font-weight:500}
#autoActivity .icon,#windowName>.icon{color:var(--muted)}
#autoActivity.calling .pulse,#autoActivity:not(.calling) .flame{display:none}
#autoActivity.calling .icon,#autoActivity.calling #autoStatus{color:#a64414}
#autoActivity.calling .icon{fill:#ffdfbd}
#autoStop #stop{font-size:14px;background:#fff;color:var(--rust);border:1px solid #ebd5ce;
  border-radius:12px;min-height:44px;padding:0 13px;white-space:nowrap}
#windowBoost{border-top:1px solid var(--rule);margin-bottom:-6px}
#windowName{gap:10px}
#windowBoostToggle:disabled{opacity:.52;cursor:default}
#windowBoostHelp,#windowBoostInfo{display:block;font-size:14px;padding:0 0 12px}
#windowBoostMode:empty,#windowBoostStatus:empty{display:none}
#windowInfo{background:none;color:var(--muted);width:42px;min-height:44px;display:grid;place-items:center;padding:0;margin:0 -9px}
#windowInfo[aria-expanded=true]{color:var(--teal);background:var(--soft)}
#windowInfo .icon{width:17px;height:17px}
#windowName>div>div{display:flex;align-items:center;gap:8px;height:24px}
#windowBoostMode:has(+ #windowBoostStatus:not(:empty)){display:none}
#windowBoostStatus.error,#autoResult{color:var(--rust)}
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
#history{--room:#006f60;--goal:#98500b;--band:#dcefe6;--heat:#ce671f;
  border-top:1px solid #c4cdca;margin-top:24px;padding-top:20px;font-variant-numeric:tabular-nums}
#history h2{font-size:23px;letter-spacing:-.6px;margin:0}
#history>.row{flex-wrap:wrap}
#history .row{margin:0 0 12px}
#historyRanges{display:flex;gap:2px;padding:3px;border-radius:12px;background:#e0e8e5}
#historyRanges button{min-height:42px;min-width:44px;border-radius:9px;font-size:14px;background:none;padding:0 7px}
#historyRanges [aria-pressed=true]{background:#154940;color:white}
#historyReadout{display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin:10px 0 0}
#historyReadout div{min-width:0}
#historyReadout span{font-size:15px;display:flex;align-items:center;gap:5px;font-weight:600}
#historyReadout span:before{content:"";width:15px;border-top:3px solid}
#historyReadout .goal span:before{border-top-style:dashed}
#historyReadout strong{font-size:clamp(18px,5.8vw,23px);letter-spacing:-.5px}
#historyReadout .room{color:var(--room)}
#historyReadout .goal{color:var(--goal)}
#historyReadout .band{padding-left:12px;border-left:1px solid var(--line)}
#historyReadout .band span:before{height:10px;background:var(--band);border:1px solid #8dbdac;border-radius:2px}
#historyReadout .band small{font-size:13px;color:var(--muted)}
#heatNow{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 10px;margin:8px 0;font-size:14px;font-variant-numeric:tabular-nums}
#heatNow[hidden]{display:none}
#heatWait:before{content:"Live · ";font-weight:500;color:var(--muted)}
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
#historyCursor{margin:0 0 0 34px;width:calc(100% - 34px);height:36px;display:block}
#sampleDetails{margin-top:6px}
#sampleDetails summary{font-size:15px}
#sampleDetails summary strong{margin-left:auto;font-weight:550}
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
  #historyRanges button{padding:0 4px;min-width:38px}
  #historyReadout span{font-size:13px}
  #historyReadout .band{padding-left:7px}
  #autoActivity{gap:7px}
  #autoStatus,#windowBoostTitle{font-size:15px}
  #autoStop #stop{padding:0 9px}
  #etaLine{padding:10px}
  #autoStats strong{font-size:clamp(38px,12.5vw,45px)}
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
<header><span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 13.2V5a3 3 0 0 1 6 0v8.2a5 5 0 1 1-6 0ZM11 9v8m6-12h3m-3 4h2"/><circle cx="11" cy="17" r="1.2"/></svg>Thermostat</span><small id="connection">Connecting…</small></header>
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
      <label id="autoTargetLabel" for="autoTarget"><small id="autoTargetCaption">Target</small><strong id="autoTargetValue">—</strong></label>
    </div>
    <div id="scale">
      <input id="autoTarget" type="range" min="${minF}" max="${maxF}" step="1" value="70" aria-label="Room target" aria-describedby="autoScheduleHint">
      <div id="scaleMarks" aria-hidden="true">${Array.from({length:maxF-minF+1},(_,i) =>
        '<span style="left:'+100*i/(maxF-minF)+'%">'+(i%6 ? '' : (minF+i)+'°')+'</span>').join("")}</div>
    </div>
    <div id="editTarget" hidden>
      <small id="autoScheduleHint"></small>
      <div class="actions">
        <button id="cancelTarget" type="button">Cancel</button>
        <button id="applyAutoTarget" type="button">Apply</button>
      </div>
    </div>
    <div id="etaLine">
      <span class="etaTitle"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 6.5v6l4 2"/></svg>Time to target</span>
      <small id="timeToTarget" role="status">Checking…</small>
    </div>
    <div id="autoActivity">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path class="pulse" d="M2 12h5l3-8 4 16 3-8h5"/>
        <path class="flame" d="M12 2c1 5-3 6-3 10-2-1-2-3-2-3-5 6-1 13 5 13 6 0 10-7 5-13 0 2-1 3-1 3 1-5-2-8-4-10Z"/>
      </svg>
      <div><span id="autoStatus" role="status"></span><small id="dialLine">Dial <strong id="autoDial">—</strong></small></div>
      <div id="autoStop"></div>
    </div>
    <section id="windowBoost" aria-labelledby="windowBoostTitle">
      <div class="row">
        <div id="windowName">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="17" rx="1.5"/><path d="M12 3v17M4 11h16M2 21h20"/></svg>
          <div>
            <div><label id="windowBoostTitle" for="windowBoostToggle">Window Open</label>
              <button type="button" id="windowInfo" aria-label="Window offset details" aria-expanded="false" aria-controls="windowNotes">
                <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.5"/></svg>
              </button>
            </div>
            <small id="windowBoostMode">Off</small>
            <small id="windowBoostStatus" role="status"></small>
          </div>
        </div>
        <input id="windowBoostToggle" type="checkbox" role="switch" aria-labelledby="windowBoostTitle" aria-describedby="windowBoostStatus windowBoostHelp windowBoostInfo" disabled>
      </div>
      <div id="windowNotes" hidden>
        <div id="windowBoostDetails" hidden><small id="windowBoostInfo"></small></div>
        <small id="windowBoostHelp">Closed ${windowOffsets.closed} · Open ${windowOffsets.open}. The target stays the same. Window Open stays on through target edits until you switch it off or the schedule changes.</small>
      </div>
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
      <button type="button" data-hours="1" aria-pressed="true">1h</button>
      <button type="button" data-hours="6" aria-pressed="false">6h</button>
      <button type="button" data-hours="24" aria-pressed="false">24h</button>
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
    <div class="band"><span>Within ±0.5°</span><strong id="histBand">—</strong> <small id="histRange"></small></div>
  </div>
  <div id="historyPlot"></div>
  <input id="historyCursor" type="range" min="0" max="0" step="1" disabled aria-label="Inspect a history sample">
  <details id="sampleDetails">
    <summary>Dial &amp; learning<strong id="histDial">—</strong></summary>
    <div id="historyLearning"></div>
    <p>The dial position is estimated from motor steps. Dial and learning values follow the selected time.</p>
  </details>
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
    <p>Tap or drag to inspect readings in Eastern time. Green shading marks ±0.5°F around the Auto Heat target. The percentage covers the selected range. Orange bars mark estimated heat requests. The controller cannot verify heater activity.</p>
    <p>Live status and the last minute’s rate stay current while you inspect the graph. Eligibility still depends on room temperature.</p>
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
    <p>Auto Heat can use the full calibrated dial range up to ${maxF}°F. A heat request can stay on even if the room stops warming. Auto still checks the rack position, room probe and clock.</p>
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
let etaRows = [], etaSince = 0;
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
    matched: "Wall probe matched at " + (ref/10).toFixed(1) + "°F." +
      " Desk baseline +2.4°F." + (windowMode && !windowStale
        ? " Window offset " + (windowMode.mode === "on" ? windowOffsets.open + " (open)." : windowOffsets.closed + " (closed).")
        : ""),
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
  probe: "Paused. Check the room sensor.", clock: "Paused. Sync the clock.",
  rack: "Paused. Calibrate the rack.", storage: "Paused. Position not saved."
};
const autoFault = new Set(["probe", "clock", "rack", "storage", "heat_fault"]);
let windowMode = null, windowBusy = false, windowRequested = null, windowError = "", windowStale = false;
async function readWindowMode() {
  const {state: raw} = await request("/text_sensor/WindowMode");
  if (raw === "off") return {mode:"off"};
  const match = /^on,(\d+),,,(\d+)$/.exec(raw);
  if (!match) throw Error("Invalid window status");
  return {mode:"on", remaining:Number(match[1]), target:Number(match[2])};
}
function windowUnavailable() {
  if (autoControl?.mode !== "on" || learning?.mode !== "heat") return "Available with Auto Heat.";
  const eligible = ["heat_hold","heat_coast","heat_request"].includes(autoControl.status) ||
    (autoControl.status === "heat_range" && autoControl.target <= 61);
  if (state?.[0] !== 2 || roomData?.[0] !== "matched") return "Check calibration and the room probe.";
  if (state[1] !== state[2] || state[5] || autoControl.status === "heat_release") return "Waiting for the dial to stop";
  if (!eligible) return "Waiting for Auto Heat";
  return "";
}
el("windowInfo").onclick = () => {
  const notes = el("windowNotes");
  notes.hidden = !notes.hidden;
  el("windowInfo").setAttribute("aria-expanded", String(!notes.hidden));
};
function renderWindowMode() {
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
    const target = autoControl?.mode === "on" ? autoControl.target : windowMode.target;
    setText("windowBoostInfo", "Target " + target + "°F · Window offset " + windowOffsets.open + " · " + remaining);
  } else setText("windowBoostInfo", "");
  const reason = windowUnavailable();
  const toggle = el("windowBoostToggle");
  toggle.checked = windowBusy ? windowRequested === "on" : active;
  toggle.disabled = windowBusy || !online || !windowMode || (!active && (Boolean(reason) || stale));
  el("windowBoostStatus").classList.toggle("error", !!windowError);
  setText("windowBoostStatus", windowBusy ? "Switching…"
    : windowError || (stale ? "Waiting for the thermostat…" : !windowMode ? "Checking window status…"
      : active ? "" : reason));
}
async function confirmWindowMode(fresh) {
  const changed = windowMode && fresh.mode !== windowMode.mode;
  if (fresh.mode !== windowMode?.mode) windowError = "";
  windowMode = fresh;
  windowStale = false;
  if (changed) {
    etaSince = Date.now()/1000;
    lastEta = null;
    await refreshRoom(true);
  }
}
async function pollWindowMode() {
  if (!windowBusy) {
    const prior = windowMode;
    try {
      const fresh = await readWindowMode();
      if (!windowBusy && windowMode === prior) {
        await confirmWindowMode(fresh);
      }
    } catch { if (!windowBusy && windowMode === prior) windowStale = true; }
    renderWindowMode();
  }
  setTimeout(pollWindowMode, 2000);
}
async function sendWindowMode(value) {
  if (windowBusy || !online) return;
  windowBusy = true; windowRequested = value; windowError = ""; renderAuto();
  try {
    const reason = windowUnavailable();
    if (value === "on" && reason) throw Error(reason);
    await request("/text/WindowCommand/set?value=" + value, "POST");
    for (let i=0; i<8; i++) {
      await new Promise(resolve => setTimeout(resolve,400));
      const fresh = await readWindowMode();
      await confirmWindowMode(fresh);
      if (windowMode.mode === value) return;
    }
    throw Error("No confirmation from thermostat.");
  } catch (err) {
    windowError = err?.message?.startsWith("HTTP 4") && value === "on"
      ? "Window Open declined. Check Auto, the probe and the current heat request."
      : err?.message || "Window switch failed. Try again.";
  } finally {
    windowBusy = false;
    windowRequested = null;
    render();
  }
}
el("windowBoostToggle").onchange = () => sendWindowMode(el("windowBoostToggle").checked ? "on" : "off");
async function readAuto() {
  const {state: raw} = await request("/text_sensor/RoomControl");
  const [mode, targetText, status] = raw.split(",");
  const target = Number(targetText);
  if (!["off", "on"].includes(mode) || !Number.isInteger(target) ||
      (mode === "off" ? target !== 0 : target < minF || target > maxF) ||
      !Object.hasOwn(autoStatusText, status))
    throw Error("Missing automatic control status");
  return {mode, target, status, readAt:Date.now()};
}
function autoReady() {
  if (!state || state[0] !== 2) return "Finish calibration before enabling auto adjust.";
  if (!roomData || roomData[0] !== "matched") return "Match the room probe before enabling auto adjust.";
  if (!schedule) return "Waiting for schedule and clock status.";
  if (schedule[0] && schedule.at(-1) < 0) return "Sync the thermostat clock before enabling auto adjust.";
  if (roomData[2] < 350 || roomData[2] > 1100) return "Check the room reading before enabling Auto adjust.";
  return "Ready";
}
// Use only consecutive minute readings from this target and operating state.
// A Window Open offset step or a gap must never count as room movement.
function currentRun(room, target, mode, requesting, direction) {
  const rows = [];
  for (let i = etaRows.length - 1; i >= 0; --i) {
    const row = etaRows[i], next = rows.at(-1);
    if (row.at < etaSince || row.room == null || row.target !== target || row.mode !== mode ||
        direction * (target - row.room) <= 0) break;
    const called = row.older > 0 && row.newer === 0;
    if (mode === 4 && (row.older == null || called !== requesting)) break;
    if (next && (next.at - row.at < 30 || next.at - row.at > 90)) break;
    if (Math.abs(row.room - (next?.room ?? room)) > 2) break;
    rows.push(row);
    if (requesting && row.older <= 60) break;
  }
  return rows;
}
// With no active cooling, a short dip says little about a distant target.
// Require cooling in both halves of the run and limit extrapolation to
// four times the drop already observed, averaging the endpoints for noise.
function passiveCoolingSupported(rows, gap) {
  if (rows.length < 5) return false;
  const start = (rows.at(-1).room + rows.at(-2).room)/2;
  const middle = rows[Math.floor(rows.length/2)].room;
  const end = (rows[0].room + rows[1].room)/2;
  const drop = start - end;
  return start - middle >= 0.09 && middle - end >= 0.09 &&
    drop >= 0.39 && gap <= 4 * drop + 0.01;
}
let lastEta = null;
function timeToTarget() {
  const prior = lastEta;
  lastEta = null; // Faults, stale data and mode changes discard the previous estimate.
  if (autoControl?.mode !== "on") return "";
  if (!online || Date.now() - autoControl.readAt > 10000) return "Reconnecting…";
  const {target,status} = autoControl;
  if (autoFault.has(status) || ["off","limit","heat_range"].includes(status)) return "Unavailable";
  if (roomData?.[0] !== "matched") return "Waiting for room reading";
  if (!learning || windowBusy || status === "settling") return "Checking room…";
  const now = Date.now()/1000;
  const room = roomData[2]/10, gap = Math.abs(target*10 - roomData[2])/10, direction = Math.sign(target - room);
  const mode = {heat:4, cool:3, none:1}[learning.mode];
  const requesting = status === "heat_request";
  const approaching = direction > 0 ? requesting || status === "warmer" : direction < 0 && status === "cooler";
  const key = [target, status, mode, windowMode?.mode, etaSince].join("/");
  const elapsed = now - prior?.at;
  const recent = prior?.key === key && elapsed >= 0 && elapsed < 30;
  // Ignore a momentary dip of up to two probe ticks just after reaching the target.
  const briefDip = approaching && recent && prior.reached && gap <= 0.2 && elapsed < 12;
  if ((gap <= 0.5 && !approaching) || briefDip) {
    if (requesting) lastEta = briefDip ? prior : {key, at:now, reached:true};
    return autoTargetEditing ? "At target · " + target + "°F" : "At target";
  }
  if (status === "heat_release") return "Adjusting dial…";
  if (mode === 4 && requesting !== (direction > 0))
    return direction > 0 ? "Waiting for warmth" : "Waiting for cooling";
  const latest = etaRows.at(-1);
  const age = now - latest?.at;
  const fresh = age >= 0 && age <= 125 && latest.at >= etaSince;
  const rows = fresh ? currentRun(room, target, mode, requesting, direction) : [];
  const goal = target + "°F";
  const passive = mode === 4 && direction < 0 ? " · Passive cooling"
    : mode === 3 && direction > 0 ? " · Passive warming" : "";
  const waiting = "Estimating time to " + goal + "…";
  const stalled = "Waiting for the room to " + (direction > 0 ? "warm" : "cool");
  if (mode === 4 && direction < 0 && !passiveCoolingSupported(rows, gap))
    return "Waiting for steady cooling";
  let rate, source = passive;
  if (rows.length >= 3) {
    // Average pairs to smooth the probe. Use the slower pace over the
    // recent and longer windows so a brief surge doesn't dominate.
    const [last,prev] = rows;
    function pace(count, minGain) {
      const i = Math.min(count, rows.length) - 1;
      const gain = direction * (last.room + prev.room - rows[i-1].room - rows[i].room)/2;
      const seconds = (last.at + prev.at - rows[i-1].at - rows[i].at)/2;
      return gain < minGain ? 0 : 60 * gain / seconds;
    }
    rate = Math.min(pace(4, 0.09), pace(11, 0.19));
    if (!rate || direction * (last.room - rows[2].room) < 0.09 ||
        direction * (last.room - prev.room) < -0.15) return stalled;
  } else if (requesting && etaSince > 0 && now - etaSince < 180 && !windowStale) {
    // The controller measures this one-minute rate on the unadjusted wall
    // probe. The desk offset step must never become part of the ETA slope.
    if (!diagnostics || diagnostics[1] < 10 || diagnostics[1] > 400) return waiting;
    rate = diagnostics[1]/100;
    source = " · Current pace";
  } else {
    // The learned rise already includes startup. The post-heat drop is
    // not a cooling rate for a sustained setback or for Auto Cool.
    if (!requesting || !fresh || windowMode?.mode !== "off" || windowStale ||
        !diagnostics || diagnostics[5] < 3 || diagnostics[3] < 4 || diagnostics[3] > 400 ||
        latest.mode !== 4 || latest.older == null || latest.room == null ||
        (latest.newer === 0 && latest.older + age > 120) || room > latest.room + 2) return waiting;
    rate = diagnostics[3]/100;
    source = " · Past heat cycles";
  }
  // Smooth in elapsed time because several independent polls redraw the page.
  // A noisy live reading can briefly contradict the trend. Keep
  // the last good estimate without extending its lifetime on each redraw.
  const comparable = recent && prior.source === source && Math.abs(prior.room - room) <= 0.41;
  const drift = fresh ? direction * (room - latest.room) : 0;
  if (drift < -0.15) {
    if (!comparable || drift < -0.5) return rows.length < 3 ? waiting : stalled;
    lastEta = prior;
  } else {
    const raw = gap/rate;
    const minutes = comparable ? raw + (prior.minutes - raw) * Math.exp(-elapsed/8) : raw;
    lastEta = {key, at:now, room, minutes, source};
  }
  const {minutes} = lastEta;
  if (schedule?.[0] && schedule.at(-1) >= 0) {
    let next = Infinity;
    for (let i = 1; i < schedule.length - 1; i += 2) {
      const until = (schedule[i] - schedule.at(-1) + 1440) % 1440 || 1440;
      if (schedule[i+1] !== target) next = Math.min(next, until);
    }
    if (minutes >= next) return "Target changes at " + displayTime((schedule.at(-1)+next)%1440) + ", likely before " + goal;
  }
  if (minutes > 120) return "More than 2 hr to " + goal + passive;
  if (minutes < 1) return "Less than a minute to " + goal + source;
  const step = minutes < 15 ? 1 : 5;
  return "About " + Math.round(minutes/step)*step + " min to " + goal + source;
}
function renderTimeToTarget() {
  setText("timeToTarget", timeToTarget());
}
function displayDegrees(id, value) {
  const node = el(id);
  if (value == null) { setText(id, "—"); return; }
  if (node.textContent === value + "°F") return;
  const unit = document.createElement("span");
  unit.className = "unit";
  unit.textContent = "°F";
  node.replaceChildren(String(value),unit);
}
// The slider is a draft until the ESP32 confirms it. Always time the live target.
function renderTarget() {
  renderTimeToTarget();
  const slider = el("autoTarget");
  const active = autoControl.target;
  if (!autoTargetEditing) slider.value = active;
  const shown = Number(slider.value);
  displayDegrees("autoTargetValue",shown);
  setText("autoTargetCaption",autoTargetEditing ? "New target" : "Target");
  const value = shown + "°F";
  if (slider.getAttribute("aria-valuetext") !== value) slider.setAttribute("aria-valuetext",value);
  slider.disabled = autoBusy;
  el("scaleMarks").style.setProperty("--fill", (shown-minF)*100/(maxF-minF) + "%");
  el("editTarget").hidden = !autoTargetEditing;
  if (!autoTargetEditing) { setText("autoScheduleHint",""); return; }
  let until = "";
  if (schedule?.[0]) {
    const now = schedule.at(-1);
    const times = schedule.slice(1,-1).filter((_,i) => i%2 === 0).sort((a,b) => a-b);
    const upcoming = times.find(t => t > now) ?? times[0];
    until = now < 0 ? " · Until next schedule change" : " · Override until " + displayTime(upcoming);
  }
  setText("autoScheduleHint", "Active " + active + "°F" + until);
  setText("applyAutoTarget",autoBusy ? "Applying…" : "Apply " + shown + "°F");
  el("cancelTarget").disabled = autoBusy;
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
  if (!shownOn) lastEta = null;
  el("roomForm").hidden = shownOn || !roomData || !["matched", "estimate", "range"].includes(roomData[0]);
  el("clearRoom").hidden = shownOn || !roomData || !roomData[3];
  el("matchRoom").disabled = shownOn || matching;
  el("clearRoom").disabled = shownOn || matching;
  if (shownOn) {
    const roomReadable = roomData && ["matched", "estimate"].includes(roomData[0]);
    displayDegrees("autoActual",roomReadable ? (roomData[2]/10).toFixed(1) : null);
    setText("autoDial",state ? state[4] + "°F" : "—");
    renderTarget();
    const calling = autoControl.status === "heat_request";
    el("autoActivity").classList.toggle("calling", calling);
    setText("autoStatus", autoStatusText[autoControl?.status] || "Checking automatic adjustment…");
    el("autoStatus").classList.toggle("alert", autoFault.has(autoControl.status) ||
        ["limit","heat_range"].includes(autoControl.status));
    el("applyAutoTarget").disabled = autoBusy || pending || !online || !!holdSession ||
      matching || saving || !state || state[1] !== state[2] || autoFault.has(autoControl?.status);
  }
  el("learningMode").value = learning?.mode || "none";
  const modeLocked = pending || !!holdSession || !state || state[1] !== state[2] ||
    autoBusy || learningBusy || !online || autoFault.has(autoControl?.status) ||
    autoControl?.status === "heat_request";
  el("learningMode").disabled = !learning || modeLocked;
  renderWindowMode();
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
  const valid = (dial,n,minimum,maximum) => n === 0 ? dial === 0 : dial >= minimum && dial <= maximum;
  return entries.map(entry => {
    if (!/^\d{1,2}(,\d{1,2}){4}$/.test(entry)) throw Error("Invalid row");
    const [room,on,starts,off,stops] = entry.split(",").map(Number);
    if (room < minF || room > maxF || seen.has(room) ||
        !valid(on,starts,minF+1,maxF) || !valid(off,stops,minF,maxF-1))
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
  el("autoResult").textContent = "";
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
  autoTargetEditing = Number(el("autoTarget").value) !== autoControl.target;
  setText("autoResult","");
  renderTarget();
};
el("cancelTarget").onclick = () => {
  autoTargetEditing = false;
  setText("autoResult","");
  renderTarget();
  el("autoTarget").focus({preventScroll:true});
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
let roomRevision = 0;
async function refreshRoom(switched = false) {
  const revision = ++roomRevision;
  let data;
  try {
    data = await readRoom();
    // Room and WindowMode publish independently once per second. If the
    // first read still has the old offset, wait for the next sensor tick.
    if (switched && data[0] === "matched" && roomData?.[0] === "matched" &&
        Math.abs(data[2] - roomData[2]) < 20) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      data = await readRoom();
    }
  } catch {
    data = ["unavailable",-1,0,0];
  }
  if (revision !== roomRevision || matching) return;
  roomData = data;
  showRoom(...data);
  render();
}
async function pollRoom() {
  if (!matching && !pending && !holdSession && !windowBusy) await refreshRoom();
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
  let span = 1, samples = [], visible = [], selected = null;
  let chartX, chartY, onlineHistory = false, loading = false;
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
    const requested = r.older && r.newer===0 ? " · Heat requested" : "";
    el("historyLearning").textContent += requested;
    cursor.setAttribute("aria-valuetext",when + ", room " + temperature(r.room) + ", " +
      el("histGoalLabel").textContent + " " + el("histGoal").textContent + ", dial " + temperature(r.dial) + requested);
    el("roomDot").setAttribute("visibility",r.room==null ? "hidden" : "visible");
    if (r.room!=null) el("roomDot").setAttribute("cy",chartY(r.room));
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
  function nearby(a,b,latest) {
    return b.at>a.at && b.at-a.at <= (b.at>latest-3480 ? 95 : 330);
  }
  function performanceStats(bands,latest) {
    let seconds=0, within=0, error=0, peak=0, tracked=0, starts=0;
    let k=0;
    for (let i=1;i<visible.length;i++) {
      const a=visible[i-1], b=visible[i], dt=b.at-a.at;
      if (a.mode!==4 || b.mode!==4 || !nearby(a,b,latest)) continue;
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
    el("histBand").textContent=el("inBand").textContent;
    el("histRange").textContent="· " + (span===168 ? "7d" : span+"h");
    el("frequency").textContent=tracked>=900 ? (starts*3600/tracked).toFixed(1) : "—";
    const duration = s => s<3600 ? Math.round(s/60)+" min" : (s/3600).toFixed(1)+" h";
    el("coverage").textContent="Auto Heat · "+duration(seconds)+" sampled · "+duration(tracked)+" tracked for requests";
  }
  // Keep the motor's much larger range out of the room temperature scale.
  function temperatureAxis() {
    const values = [];
    for (const r of visible) {
      if (r.room != null) values.push(r.room);
      if (r.target != null) {
        const margin = r.mode === 4 ? 0.5 : 0;
        values.push(r.target-margin,r.target+margin);
      }
    }
    if (!values.length) return {lo:60,hi:80,step:5};
    const low = Math.min(...values), high = Math.max(...values);
    const mid = (low+high)/2;
    const min = Math.min(low,mid-0.75), max = Math.max(high,mid+0.75);
    const step = [0.5,1,2,3,5,10,20,25].find(s => max-min <= s*5);
    const lo = Math.floor(min/step)*step, hi = Math.ceil(max/step)*step;
    // Leave room for the endpoint dots and keep a steady view around a flat target.
    return {lo:lo-(min-lo < step*0.2 ? step : 0),
            hi:hi+(hi-max < step*0.2 ? step : 0),step};
  }

  function draw() {
    const latest = samples.length ? samples[samples.length-1].at : Math.floor(Date.now()/1000);
    visible = samples.filter(row => row.at > latest - span*3600);
    const n = visible.length;
    cursor.disabled = n < 2;
    const w = Math.max(245,plot.clientWidth), left = 42, right = w-8;
    const top = 17, bottom = 199;
    const start = n ? Math.min(visible[0].at,latest-600) : latest-span*3600;
    cursor.min = start;
    cursor.max = latest;
    chartX = at => +(left + (at-start)/(latest-start)*(right-left)).toFixed(1);
    const {lo,hi,step} = temperatureAxis();
    chartY = v => +(bottom - (v-lo)*(bottom-top)/(hi-lo)).toFixed(1);
    const text = (x,y,align,value) => '<text x="'+x+'" y="'+y+'" text-anchor="'+align+'">'+value+'</text>';
    const rect = (x1,x2,y1,y2) => 'M'+x1+' '+y1+'H'+x2+'V'+y2+'H'+x1+'Z';
    const tracked = visible.some(r => r.older != null);
    const strip = bottom+34, end = tracked ? strip+12 : bottom;
    let svg = '<svg viewBox="0 0 '+w+' '+(end+28)+'" role="img" aria-label="Room and target in Fahrenheit. Green marks the half-degree Auto Heat range.'+
      (tracked ? ' Orange bars below show heat requests.' : '')+'">';

    // Each report covers at most the preceding five minutes. Keep gaps intact.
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
    if (tracked) {
      const rate = el("frequency").textContent;
      svg += text(left,strip-8,"start","Heat requests") +
        (rate==="—" ? "" : text(right,strip-8,"end","≈ "+rate+" / hr")) +
        '<path fill="#e6ebe8" d="'+rect(left,right,strip,strip+12)+'"/>';
      let bars = "";
      for (const [a,b] of bands) {
        const x = Math.min(right-0.1,chartX(a));
        bars += rect(x,Math.max(x+0.1,chartX(b)),strip,strip+12);
      }
      if (bars) svg += '<path id="heatBands" fill="var(--heat)" d="'+bars+'"><title>Heat requests</title></path>';
    }

    // Follow the same steps as the target line. Never shade across a data gap.
    let band = "";
    for (let i=1;i<n;i++) {
      const a=visible[i-1], b=visible[i];
      if (!nearby(a,b,latest) || a.mode!==4 || b.mode!==4 || !a.target || !b.target) continue;
      band += rect(chartX(a.at),chartX(b.at),chartY(a.target+0.5),chartY(a.target-0.5));
    }
    if (band) svg += '<path id="targetBand" fill="var(--band)" d="'+band+'"/>';
    for (let v=lo;v<=hi;v+=step) {
      svg += '<path stroke="#ccdcd6" d="M'+left+' '+chartY(v)+'H'+right+'"/>'+text(left-7,chartY(v)+4,"end",v+"°");
    }
    const formatter = latest-start >= 86400-600 ? day : time;
    const ticks = w>=420 && formatter===time ? 4 : 2;
    for (let i=0;i<=ticks;i++) {
      const at = start + i/ticks*(latest-start);
      svg += text(chartX(at),end+20,i===0?"start":i===ticks?"end":"middle",formatter.format(at*1000));
    }

    function trace(key) {
      const goal = key==="target";
      let path = "", markers = "", prev = null, point = null;
      const color = goal ? "var(--goal)" : "var(--room)";
      function dot(p) {
        return '<circle cx="'+chartX(p.at)+'" cy="'+chartY(p[key])+'" r="2.7" fill="'+color+'"/>';
      }
      for (const row of visible) {
        if (row[key] == null || !prev || !nearby(prev,row,latest) || (goal && !prev.mode !== !row.mode)) {
          if (point) markers += dot(point);
          prev = point = null;
          if (row[key] == null) continue;
        }
        const x = chartX(row.at), level = chartY(row[key]);
        if (!prev) {
          path += "M"+x+" "+level;
          point = row;
        } else {
          path += goal ? "H"+x+"V"+level : "L"+x+" "+level;
          point = null;
        }
        prev = row;
      }
      if (prev) markers += dot(prev);
      return '<path fill="none" stroke="'+color+'" stroke-linejoin="round" '+
        (goal ? 'stroke-width="2" stroke-dasharray="6 4" ' : 'stroke-width="2.6" ')+
        'd="'+path+'"/>'+markers;
    }
    svg += trace("target") + trace("room");
    if (n) svg += '<g id="histMarker"><path stroke="#244743" stroke-dasharray="2 3" d="M0 '+top+'V'+bottom+(tracked ? 'M0 '+strip+'V'+end : '')+'"/>'+
      '<circle id="roomDot" r="4.5" fill="var(--room)" stroke="#fff" stroke-width="2"/></g>';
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
      // Keep estimates independent of cached history and the selected graph range.
      etaRows = rows.slice(-11);
      merge(rows);
      onlineHistory = true;
      retryMs = rows.length ? 60000 : 6000;
      try { localStorage.setItem(cacheKey,samples.map(r => r.raw).join("\n")); }
      catch { /* Storage may be disabled or full. The device keeps recording. */ }
    } catch {
      etaRows = [];
      onlineHistory = false;
    } finally {
      clearTimeout(timeout);
      loading = false;
      refreshTimer = setTimeout(refresh,retryMs);
      renderTimeToTarget();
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
