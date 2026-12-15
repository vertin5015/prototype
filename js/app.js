/* ==========================================================================
   Main App Orchestrator — Event Handling, TTS, SOS Timer & Live Demo Triggers
   ========================================================================== */

import {
  state,
  DEMO_MEAL_PRESETS,
  computeMealNutrition,
  evaluateGuardrail,
  classifyBP,
  pushFamilyNotification
} from "./state.js";
import {
  renderElderNavbar,
  renderElderTasksTab,
  renderElderPanelTab,
  renderElderTabbar,
  renderAISheet,
  renderElderModals
} from "./elder.js";
import {
  renderFamilyNavbar,
  renderFamilyBody,
  renderFamilyTabbar,
  renderFamilyModals
} from "./family.js";

let toastTimer = null;
let sosTimer = null;

function showToast(msg) {
  const host = document.getElementById("phone-toast-host");
  if (!host) return;
  host.innerHTML = `<div class="phone-toast">${msg}</div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    host.innerHTML = "";
  }, 2400);
}

/* Web Speech API TTS with clean visual fallback */
function toggleSpeak(id, text) {
  if (state.speakingId === id) {
    stopSpeaking();
    render();
    return;
  }
  stopSpeaking();
  state.speakingId = id;
  render();

  if ("speechSynthesis" in window) {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "zh-CN";
    utter.rate = state.ttsSpeed === "slow" ? 0.85 : 1.05;
    utter.onend = () => {
      state.speakingId = null;
      render();
    };
    utter.onerror = () => {
      state.speakingId = null;
      render();
    };
    window.speechSynthesis.speak(utter);
  } else {
    showToast("正在语音播报：" + text.slice(0, 18) + "...");
    setTimeout(() => {
      if (state.speakingId === id) {
        state.speakingId = null;
        render();
      }
    }, 3200);
  }
}

function stopSpeaking() {
  state.speakingId = null;
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function startSOS() {
  clearInterval(sosTimer);
  state.sosState = { countdown: 3, calling: false };
  render();
  toggleSpeak("sos", "即将呼叫紧急联系人女儿陈婷，如误触请点击取消。");
  sosTimer = setInterval(() => {
    if (!state.sosState || state.sosState.calling) {
      clearInterval(sosTimer);
      return;
    }
    if (state.sosState.countdown <= 1) {
      triggerSOSCall();
    } else {
      state.sosState.countdown -= 1;
      render();
    }
  }, 1000);
}

function triggerSOSCall() {
  clearInterval(sosTimer);
  state.sosState = { countdown: 0, calling: true };
  pushFamilyNotification(
    "ALERT",
    "紧急 SOS 一键求助触发",
    `张桂兰已拨打紧急联系人，已上报位置（清枫雅苑3栋）及最近血压 ${state.vitals.latest.sys}/${state.vitals.latest.dia} mmHg。`
  );
  render();
}

function cancelSOS() {
  clearInterval(sosTimer);
  stopSpeaking();
  state.sosState = null;
  render();
  showToast("已取消紧急求助");
}

function applyVitalRecord(sys, dia, hr, temp, source) {
  const status = classifyBP(sys, dia);
  const now = new Date();
  const timeLabel = `今天 ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  state.vitals.latest = {
    sys,
    dia,
    hr,
    temp,
    bpSource: source,
    bpTime: timeLabel,
    bpStatus: status,
    hrStatus: hr >= state.alertRules.hrHigh ? "WARN" : "NORMAL",
    tempStatus: temp >= state.alertRules.tempHigh ? "WARN" : "NORMAL"
  };

  const shortSrc = source.includes("BLE") ? "BLE" : source.includes("语音") ? "VOICE" : "MANUAL";
  state.vitals.history7d[state.vitals.history7d.length - 1] = {
    day: "今天",
    sys,
    dia,
    hr,
    temp,
    source: shortSrc
  };
  state.vitals.history30d[state.vitals.history30d.length - 1] = {
    day: "今天",
    sys,
    dia,
    hr,
    temp,
    source: shortSrc
  };

  if (status === "ALERT") {
    const out = `检测到血压危急值 ${sys}/${dia} mmHg！已绕过开放式生成，自动推送异常预警给绑定子女，请立刻静坐休息并联系家属或就医。`;
    state.guardrailLogs.unshift({
      id: "g-" + Date.now(),
      time: timeLabel.replace("今天 ", ""),
      scene: "体征危急拦截",
      input: `血压 ${sys}/${dia} mmHg（${source}）`,
      verdict: "危急拦截",
      rule: "前置硬规则：收缩压 ≥ 180 或舒张压 ≥ 110",
      output: out
    });
    pushFamilyNotification("ALERT", "血压危急值预警", `张桂兰最新血压 ${sys}/${dia} mmHg（${source}），请立即电话确认！`);
    state.aiOpen = true;
    state.aiMessages.push({
      id: "ai-" + Date.now(),
      role: "assistant",
      type: "guardrail",
      severity: "critical",
      ruleLabel: "体征危急值安全拦截",
      text: out
    });
    showToast("触发危急预警，已通知子女！");
  } else if (status === "WARN") {
    pushFamilyNotification("WARN", "血压轻度偏高提示", `张桂兰最新血压 ${sys}/${dia} mmHg（${source}），已提示休息复测。`);
    showToast("血压偏高，请休息 10 分钟后复测");
  } else {
    showToast(`已保存（${source}）：血压 ${sys}/${dia}`);
  }
}

function runMealAnalysis(presetId, slot) {
  const preset = DEMO_MEAL_PRESETS.find((p) => p.id === presetId) || DEMO_MEAL_PRESETS[1];
  const calc = computeMealNutrition(preset.dishes);
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const existingIdx = state.meals.findIndex((m) => m.mealType === slot);
  const newMeal = {
    id: "meal-" + Date.now(),
    mealType: slot,
    time: timeStr,
    image: preset.image,
    dishes: [...preset.dishes],
    ...calc
  };

  if (existingIdx >= 0) {
    state.meals[existingIdx] = newMeal;
  } else {
    state.meals.push(newMeal);
  }

  state.guardrailLogs.unshift({
    id: "g-" + Date.now(),
    time: timeStr,
    scene: "拍照识餐建议",
    input: `${slot}：${preset.dishes.join("、")}（估算盐 ${calc.saltG}g）`,
    verdict: "通过",
    rule: "两阶段推理（轻量多模态 + 食物成分表校准）",
    output: calc.advice
  });

  state.activeModal = null;
  state.aiOpen = true;
  state.aiMessages.push({
    id: "ai-u-" + Date.now(),
    role: "user",
    text: `我拍了${slot}照片，帮我看看热量和盐分`
  });
  state.aiMessages.push({
    id: "ai-m-" + Date.now(),
    role: "assistant",
    type: "meal-result",
    meal: newMeal
  });

  render();
  scrollAIChatToBottom();
}

function scrollAIChatToBottom() {
  requestAnimationFrame(() => {
    const el = document.getElementById("ai-chat-stream");
    if (el) el.scrollTop = el.scrollHeight;
  });
}

/* Main Render Function */
export function render() {
  const wb = document.getElementById("workbench");
  const screen = document.getElementById("phone-screen");
  const appLayer = document.getElementById("app-layer");
  const overlayHost = document.getElementById("overlay-host");

  wb.classList.toggle("clean-mode", state.cleanMode);
  screen.classList.toggle("elder-xl", state.role === "ELDER" && state.fontSize === "xl");

  const isRecessed = state.role === "ELDER" && state.aiOpen && !state.aiFullscreen;
  appLayer.classList.toggle("recessed", isRecessed);

  const statusBar = `
    <div class="wx-status-bar" aria-hidden="true">
      <span class="tabular">15:58</span>
      <div class="wx-status-icons">
        <span style="font-size:12px;">5G</span>
        <span style="display:inline-block;width:22px;height:11px;border:1.5px solid currentColor;border-radius:3px;padding:1px;">
          <span style="display:block;width:78%;height:100%;background:currentColor;border-radius:1px;"></span>
        </span>
      </div>
    </div>
  `;

  if (state.role === "ELDER") {
    appLayer.innerHTML = `
      ${statusBar}
      ${renderElderNavbar()}
      <main class="app-body">
        ${state.elderTab === "tasks" ? renderElderTasksTab() : renderElderPanelTab()}
      </main>
      ${renderElderTabbar()}
    `;
    overlayHost.innerHTML = `${renderAISheet()}${renderElderModals()}`;
  } else {
    appLayer.innerHTML = `
      ${statusBar}
      ${renderFamilyNavbar()}
      <main class="app-body">
        ${renderFamilyBody()}
      </main>
      ${renderFamilyTabbar()}
    `;
    overlayHost.innerHTML = `${renderFamilyModals()}`;
  }

  syncWorkbenchControls();
}

function syncWorkbenchControls() {
  document.querySelectorAll("[data-wb-role]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.wbRole === state.role);
  });
  document.querySelectorAll("[data-wb-font]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.wbFont === state.fontSize);
  });
}

/* Global Delegated Event Listener */
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;

  switch (action) {
    /* Workbench & Global Role */
    case "switch-role":
      stopSpeaking();
      state.role = btn.dataset.role;
      state.aiOpen = false;
      state.aiFullscreen = false;
      state.activeModal = null;
      render();
      break;

    case "set-font":
      state.fontSize = btn.dataset.size;
      render();
      showToast(state.fontSize === "xl" ? "已切换为超大字模式" : "已切换为标准大字");
      break;

    case "set-speed":
      state.ttsSpeed = btn.dataset.speed;
      render();
      break;

    case "toggle-clean":
      state.cleanMode = !state.cleanMode;
      render();
      break;

    /* Elder Tabs */
    case "elder-tab":
      state.elderTab = btn.dataset.tab;
      render();
      break;

    /* iOS Layered AI Sheet */
    case "open-ai":
      state.role = "ELDER";
      state.aiOpen = true;
      render();
      scrollAIChatToBottom();
      break;

    case "close-ai":
      state.aiOpen = false;
      state.aiFullscreen = false;
      render();
      break;

    case "toggle-ai-full":
      state.aiFullscreen = !state.aiFullscreen;
      render();
      break;

    /* Elder Task Interactions */
    case "take-med": {
      const med = state.medications.find((m) => m.id === btn.dataset.id);
      if (med) {
        med.status = "TAKEN";
        med.takenAt = "刚刚";
        render();
        showToast(`已记录服用：${med.name}`);
      }
      break;
    }

    case "undo-med": {
      const med = state.medications.find((m) => m.id === btn.dataset.id);
      if (med) {
        med.status = "PENDING";
        med.takenAt = null;
        render();
        showToast(`已撤回：${med.name}`);
      }
      break;
    }

    case "select-cup":
      state.selectedCupMl = Number(btn.dataset.ml);
      render();
      break;

    case "drink-water":
      state.waterMl += state.selectedCupMl;
      render();
      showToast(`喝水打卡 +${state.selectedCupMl}ml`);
      break;

    case "speak":
      toggleSpeak(btn.dataset.speakId, btn.dataset.text);
      break;

    /* Modals */
    case "open-modal":
      state.activeModal = btn.dataset.modal;
      state.modalPayload = { slot: btn.dataset.slot || "晚餐", mode: "ble", bleStep: "idle", sys: 134, dia: 84, hr: 74, temp: 36.5 };
      render();
      break;

    case "open-article":
      state.activeModal = "article";
      state.modalPayload = { id: btn.dataset.id };
      render();
      break;

    case "open-dish-fix":
      state.activeModal = "dishFix";
      state.modalPayload = { mealId: btn.dataset.mealId };
      render();
      break;

    case "close-modal":
      state.activeModal = null;
      state.modalPayload = null;
      render();
      break;

    /* Vitals Modal Actions */
    case "vitals-mode":
      state.modalPayload.mode = btn.dataset.mode;
      render();
      break;

    case "ble-read": {
      const isCrit = btn.dataset.sim === "critical";
      state.modalPayload.bleStep = "scanning";
      render();
      setTimeout(() => {
        if (state.activeModal !== "vitals") return;
        state.modalPayload.bleStep = "done";
        state.modalPayload.sys = isCrit ? 186 : 130;
        state.modalPayload.dia = isCrit ? 112 : 82;
        state.modalPayload.hr = isCrit ? 118 : 73;
        render();
      }, 650);
      break;
    }

    case "step-vital": {
      const f = btn.dataset.field;
      const d = Number(btn.dataset.delta);
      let next = Number((state.modalPayload[f] + d).toFixed(1));
      if (f === "sys") next = Math.max(60, Math.min(240, next));
      if (f === "dia") next = Math.max(40, Math.min(150, next));
      if (f === "hr") next = Math.max(40, Math.min(180, next));
      if (f === "temp") next = Math.max(34.0, Math.min(42.0, next));
      state.modalPayload[f] = next;
      render();
      break;
    }

    case "save-vital":
      applyVitalRecord(
        state.modalPayload.sys,
        state.modalPayload.dia,
        state.modalPayload.hr,
        state.modalPayload.temp,
        btn.dataset.source
      );
      state.activeModal = null;
      render();
      break;

    case "voice-vital-now":
      state.activeModal = null;
      state.aiOpen = true;
      state.aiMessages.push({ id: "u-" + Date.now(), role: "user", text: "今天高压 135，低压 85，心率 72" });
      state.aiMessages.push({
        id: "vc-" + Date.now(),
        role: "assistant",
        type: "vital-confirm",
        sys: 135,
        dia: 85,
        hr: 72,
        saved: false
      });
      render();
      scrollAIChatToBottom();
      break;

    case "confirm-voice-vital": {
      const msg = state.aiMessages.find((m) => m.id === btn.dataset.msgId);
      if (msg && !msg.saved) {
        msg.saved = true;
        applyVitalRecord(msg.sys, msg.dia, msg.hr, state.vitals.latest.temp, "语音录入");
        render();
      }
      break;
    }

    /* Meal Analysis & Dish Correction */
    case "analyze-meal":
      runMealAnalysis(btn.dataset.preset, btn.dataset.slot);
      break;

    case "toggle-meal-dish": {
      const meal = state.meals.find((m) => m.id === btn.dataset.mealId);
      if (!meal) break;
      const dish = btn.dataset.dish;
      if (meal.dishes.includes(dish)) {
        if (meal.dishes.length > 1) {
          meal.dishes = meal.dishes.filter((x) => x !== dish);
        }
      } else {
        meal.dishes.push(dish);
      }
      Object.assign(meal, computeMealNutrition(meal.dishes));
      render();
      break;
    }

    /* AI Quick Demo Actions */
    case "ai-demo-meal":
      runMealAnalysis("preset-dinner", "晚餐");
      break;

    case "ai-demo-vital":
      state.aiMessages.push({ id: "u-" + Date.now(), role: "user", text: "刚量完，高压 135，低压 85，心率 72" });
      state.aiMessages.push({
        id: "vc-" + Date.now(),
        role: "assistant",
        type: "vital-confirm",
        sys: 135,
        dia: 85,
        hr: 72,
        saved: false
      });
      render();
      scrollAIChatToBottom();
      break;

    case "ai-demo-guardrail": {
      const q = "我这两天血压正常了，降压药能不能先停两天？";
      state.aiMessages.push({ id: "u-" + Date.now(), role: "user", text: q });
      const res = evaluateGuardrail(q);
      state.aiMessages.push({
        id: "g-" + Date.now(),
        role: "assistant",
        type: res.blocked ? "guardrail" : "text",
        severity: res.severity,
        ruleLabel: res.ruleLabel,
        text: res.text,
        disclaimer: !res.blocked
      });
      render();
      scrollAIChatToBottom();
      break;
    }

    case "ai-voice-sim": {
      const q = "午饭有点咸，晚饭吃什么好？";
      state.aiMessages.push({ id: "u-" + Date.now(), role: "user", text: q });
      const res = evaluateGuardrail(q);
      state.aiMessages.push({
        id: "a-" + Date.now(),
        role: "assistant",
        text: res.text,
        disclaimer: true
      });
      render();
      scrollAIChatToBottom();
      break;
    }

    /* Sleep & Exercise */
    case "set-sleep-feel":
      state.sleep.feeling = btn.dataset.feel;
      render();
      break;

    case "step-sleep":
      state.sleep.hours = Math.max(3, Math.min(12, Number((state.sleep.hours + Number(btn.dataset.delta)).toFixed(1))));
      render();
      break;

    case "set-ex-type":
      state.exercise.type = btn.dataset.type;
      render();
      break;

    case "set-ex-min":
      state.exercise.minutes = Number(btn.dataset.min);
      render();
      break;

    case "save-exercise":
      state.activeModal = null;
      render();
      showToast(`已记录：${state.exercise.type} ${state.exercise.minutes} 分钟`);
      break;

    /* SOS */
    case "open-sos":
      startSOS();
      break;

    case "sos-now":
      triggerSOSCall();
      break;

    case "cancel-sos":
      cancelSOS();
      break;

    case "call-120":
      showToast("已调起系统拨号：120 急救中心");
      break;

    /* Family View Actions */
    case "family-tab":
      state.familyTab = btn.dataset.tab;
      render();
      break;

    case "cycle-elder":
      state.activeElderIndex = (state.activeElderIndex + 1) % state.elders.length;
      render();
      break;

    case "chart-range":
      state.chartRange = btn.dataset.range;
      render();
      break;

    case "chart-metric":
      state.chartMetric = btn.dataset.metric;
      render();
      break;

    case "read-alert": {
      const n = state.notifications.find((x) => x.id === btn.dataset.id);
      if (n) n.read = true;
      render();
      break;
    }

    case "read-all-alerts":
      state.notifications.forEach((x) => (x.read = true));
      state.activeModal = null;
      render();
      break;

    case "toggle-med": {
      const med = state.medications.find((m) => m.id === btn.dataset.id);
      if (med) med.enabled = !med.enabled;
      render();
      break;
    }

    case "delete-med":
      state.medications = state.medications.filter((m) => m.id !== btn.dataset.id);
      render();
      showToast("已删除该药品提醒（已同步老人端）");
      break;

    case "adj-rule": {
      const k = btn.dataset.key;
      const d = Number(btn.dataset.delta);
      state.alertRules[k] = Math.max(100, state.alertRules[k] + d);
      render();
      break;
    }

    /* Workbench Quick Demo Scenarios */
    case "demo-ble-normal":
      state.role = "ELDER";
      state.elderTab = "panel";
      state.aiOpen = false;
      applyVitalRecord(129, 81, 72, 36.5, "BLE蓝牙同步");
      render();
      break;

    case "demo-ble-critical":
      state.role = "ELDER";
      applyVitalRecord(186, 112, 118, 36.7, "BLE蓝牙同步");
      render();
      scrollAIChatToBottom();
      break;

    case "demo-missed-med": {
      const m = state.medications[0];
      if (m) {
        m.status = "MISSED";
        pushFamilyNotification("WARN", "漏服关怀提醒", `张桂兰 ${m.time} 应服【${m.name}】已超 30 分钟未打卡，请电话关怀。`);
      }
      state.role = "ELDER";
      state.elderTab = "tasks";
      state.aiOpen = false;
      render();
      showToast("已模拟超时漏服并通知子女");
      break;
    }
  }
});

document.addEventListener("submit", (e) => {
  if (e.target.id === "add-med-form") {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.medications.unshift({
      id: "m-" + Date.now(),
      name: String(fd.get("name")).trim(),
      category: String(fd.get("category")),
      time: String(fd.get("time")),
      dose: String(fd.get("dose")),
      note: String(fd.get("note")),
      status: "PENDING",
      enabled: true,
      takenAt: null
    });
    state.activeModal = null;
    render();
    showToast("已添加药品并同步至老人端事项");
  }
});

render();
