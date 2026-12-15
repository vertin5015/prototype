/* ==========================================================================
   Elder View Renderer — Airy, Short Copy, Large High-Contrast Controls
   Tabs: Left (事项) | Center Raised (AI iOS Sheet) | Right (数据面板)
   ========================================================================== */

import { icons } from "./icons.js";
import {
  state,
  getWaterSummary,
  getTodayCalories,
  DEMO_MEAL_PRESETS,
  FOOD_NUTRITION_REF
} from "./state.js";

function statusMeta(level) {
  if (level === "ALERT") return { cls: "alert", icon: "!", label: "异常警示" };
  if (level === "WARN") return { cls: "warn", icon: "▲", label: "偏高留意" };
  return { cls: "normal", icon: "✓", label: "正常" };
}

function gaugePercent(val, min, max) {
  return Math.max(8, Math.min(94, Math.round(((val - min) / (max - min)) * 100)));
}

/* Top Navigation Bar (Fixed High-Contrast SOS Pill + Compact More Icon + WeChat Capsule) */
export function renderElderNavbar() {
  const title = state.elderTab === "tasks" ? "今日事项" : "健康面板";
  return `
    <div class="wx-navbar">
      <div class="wx-nav-left">
        <button class="sos-top-pill" data-action="open-sos" aria-label="紧急求助">
          ${icons.phone(16)}
          <span>紧急求助</span>
        </button>
        <span class="wx-nav-title">${title}</span>
      </div>
      <div class="wx-nav-right">
        <button class="nav-icon-btn" data-action="open-modal" data-modal="more" aria-label="更多设置">
          ${icons.settings(18)}
        </button>
        <div class="wx-capsule" aria-hidden="true">
          <span style="font-size:13px;letter-spacing:1px;font-weight:800;">•••</span>
          <span class="wx-capsule-div"></span>
          <span style="font-size:15px;font-weight:800;">◎</span>
        </div>
      </div>
    </div>
  `;
}

/* Left Tab: 事项 (Today's High-Frequency Check-ins, Minimal Text) */
export function renderElderTasksTab() {
  const enabledMeds = state.medications.filter((m) => m.enabled);
  const pendingMeds = enabledMeds.filter((m) => m.status !== "TAKEN");
  const focusMed = pendingMeds.find((m) => m.status === "MISSED") || pendingMeds[0] || enabledMeds[0];
  const lastTaken = enabledMeds.find((m) => m.status === "TAKEN");

  const water = getWaterSummary();
  const mealMap = {};
  state.meals.forEach((m) => (mealMap[m.mealType] = m));

  const pendingCount = pendingMeds.length + (water.remaining > 0 ? 1 : 0) + (mealMap["晚餐"] ? 0 : 1);
  const summarySpeech = `张阿姨下午好。今天还有 ${pendingMeds.length} 次药待服，已喝水 ${state.waterMl} 毫升，${water.status}。`;

  return `
    <div class="elder-greet-row">
      <div>
        <div class="elder-greet-text">张阿姨，下午好</div>
        <div class="elder-greet-sub">今日还有 <strong class="tabular">${pendingCount}</strong> 项待完成</div>
      </div>
      <button class="tts-btn ${state.speakingId === "greet" ? "playing" : ""}"
              data-action="speak" data-speak-id="greet" data-text="${summarySpeech}">
        ${state.speakingId === "greet" ? icons.pause(18) : icons.speaker(18)}
        <span>${state.speakingId === "greet" ? "暂停" : "听摘要"}</span>
      </button>
    </div>

    <!-- 1. 吃药提醒卡 -->
    <section class="e-card">
      <div class="e-card-head">
        <h2 class="e-card-title">${icons.pill(22)}<span>吃药提醒</span></h2>
        <button class="e-card-link" data-action="open-modal" data-modal="medsAll">全部 (${enabledMeds.length})</button>
      </div>

      ${
        focusMed && focusMed.status !== "TAKEN"
          ? `
            <div class="med-focus">
              <div class="med-name-big">${focusMed.name}</div>
              <div class="med-meta-line">
                <strong class="tabular">${focusMed.time}</strong>
                <span>${focusMed.dose} · ${focusMed.note}</span>
                ${
                  focusMed.status === "MISSED"
                    ? `<span class="status-inline alert">! 已超时未服</span>`
                    : `<span>${focusMed.category}</span>`
                }
              </div>
            </div>
            <button class="e-btn-primary ${focusMed.status === "MISSED" ? "danger" : ""}"
                    data-action="take-med" data-id="${focusMed.id}">
              ${icons.check(22)}
              <span>我已服药</span>
            </button>
          `
          : `
            <div class="med-done-bar">
              <span>✓ 今日药已全部按时吃完</span>
              ${
                lastTaken
                  ? `<button class="med-undo-btn" data-action="undo-med" data-id="${lastTaken.id}">撤回</button>`
                  : ""
              }
            </div>
          `
      }
    </section>

    <!-- 2. 喝水打卡卡 -->
    <section class="e-card">
      <div class="e-card-head">
        <h2 class="e-card-title">${icons.droplet(22)}<span>今日喝水</span></h2>
        <span class="status-inline ${water.level}">${water.level === "warn" ? "▲" : "✓"} ${water.status}</span>
      </div>

      <div class="water-figure-row">
        <div class="water-figure tabular">${state.waterMl} <small>/ ${water.targetMl} ml</small></div>
        <div style="font-size:14px;color:var(--ink-secondary);font-weight:600;">睡前2小时免打扰</div>
      </div>

      <div class="progress-track" aria-label="喝水进度">
        <div class="progress-fill" style="width:${water.ratio}%"></div>
      </div>

      <div class="cup-segmented" role="radiogroup" aria-label="水杯容量">
        <button class="${state.selectedCupMl === 100 ? "active" : ""}" data-action="select-cup" data-ml="100">半杯</button>
        <button class="${state.selectedCupMl === 200 ? "active" : ""}" data-action="select-cup" data-ml="200">一杯</button>
        <button class="${state.selectedCupMl === 350 ? "active" : ""}" data-action="select-cup" data-ml="350">大杯</button>
      </div>

      <button class="e-btn-primary water" data-action="drink-water">
        ${icons.droplet(21)}
        <span>喝了一杯 +${state.selectedCupMl}ml</span>
      </button>
    </section>

    <!-- 3. 拍三餐卡 -->
    <section class="e-card">
      <div class="e-card-head">
        <h2 class="e-card-title">${icons.camera(22)}<span>拍吃饭</span></h2>
        <span class="tabular" style="font-size:var(--e-sub);font-weight:700;color:var(--ink-secondary);">今日 ${getTodayCalories()} 千卡</span>
      </div>

      <div class="meal-slots">
        ${["早餐", "午餐", "晚餐"]
          .map((slot) => {
            const found = mealMap[slot];
            return `
              <button class="meal-slot ${found ? "logged" : ""}" data-action="open-modal" data-modal="meal" data-slot="${slot}">
                <span class="meal-slot-name">${slot}</span>
                <span class="meal-slot-val tabular">${found ? `✓ ${found.kcal}千卡` : "待记录"}</span>
              </button>
            `;
          })
          .join("")}
      </div>

      <button class="e-btn-primary" data-action="open-modal" data-modal="meal" data-slot="晚餐">
        ${icons.camera(22)}
        <span>拍照记一餐</span>
      </button>
    </section>

    <!-- 4. 睡眠与运动双格 -->
    <div class="twin-grid">
      <button class="twin-tile" data-action="open-modal" data-modal="sleep">
        <span class="twin-tile-label">${icons.moon(19)}<span>昨晚睡眠</span></span>
        <span class="twin-tile-val tabular">${state.sleep.hours} 小时</span>
        <span class="twin-tile-sub">${state.sleep.feeling} · 点击修改</span>
      </button>
      <button class="twin-tile" data-action="open-modal" data-modal="exercise">
        <span class="twin-tile-label">${icons.walk(19)}<span>今日活动</span></span>
        <span class="twin-tile-val tabular">${state.exercise.type} ${state.exercise.minutes}分</span>
        <span class="twin-tile-sub">记一笔活动</span>
      </button>
    </div>

    <!-- 5. 健康资讯听一听 -->
    <section class="e-card">
      <div class="e-card-head">
        <h2 class="e-card-title">${icons.book(22)}<span>健康听一听</span></h2>
        <span style="font-size:14px;color:var(--ink-secondary);font-weight:600;">${state.ttsSpeed === "slow" ? "慢速播报" : "标准语速"}</span>
      </div>
      <div>
        ${state.articles
          .map((art) => {
            const isPlaying = state.speakingId === art.id;
            return `
              <div class="article-row">
                <button class="article-info" data-action="open-article" data-id="${art.id}">
                  <div class="article-title">${art.title}</div>
                  <div class="article-dur">${art.category} · ${art.duration}</div>
                </button>
                <button class="tts-btn ${isPlaying ? "playing" : ""}"
                        data-action="speak" data-speak-id="${art.id}" data-text="${art.title}。${art.content}">
                  ${isPlaying ? icons.pause(18) : icons.speaker(18)}
                  <span>${isPlaying ? "暂停" : "听一听"}</span>
                </button>
              </div>
            `;
          })
          .join("")}
      </div>
    </section>
  `;
}

/* Right Tab: 数据面板 (MyFitnessPal-Inspired Clean Rings + Vital Color Bands) */
export function renderElderPanelTab() {
  const cal = getTodayCalories();
  const calGoal = state.alertRules.calorieGoal;
  const calPct = Math.min(100, Math.round((cal / calGoal) * 100));
  const ringCircumference = 2 * Math.PI * 48;
  const calOffset = ringCircumference * (1 - calPct / 100);

  const water = getWaterSummary();
  const v = state.vitals.latest;
  const bpMeta = statusMeta(v.bpStatus);
  const hrMeta = statusMeta(v.hrStatus);
  const tempMeta = statusMeta(v.tempStatus);

  const stepGoal = state.alertRules.stepGoal;
  const stepPct = Math.min(100, Math.round((state.steps.today / stepGoal) * 100));
  const stepCircum = 2 * Math.PI * 34;
  const stepOffset = stepCircum * (1 - stepPct / 100);

  const highCount = state.vitals.history7d.filter((d) => d.sys >= state.alertRules.sysHigh).length;
  const trendText =
    highCount === 0
      ? "近 7 天血压全部平稳正常，继续保持。"
      : `近 7 天血压整体平稳，有 ${highCount} 次偏高。`;

  const panelSpeech = `今日已摄入 ${cal} 千卡，盐分 ${water.totalSalt} 克，${water.status}。最近血压 ${v.sys} 舒张压 ${v.dia}，${bpMeta.label}。${trendText}`;

  // Simple 7-day BP systolic sparkline SVG
  const pts = state.vitals.history7d
    .map((d, i) => {
      const x = 18 + i * 48;
      const y = 66 - Math.max(6, Math.min(58, ((d.sys - 110) / 80) * 56));
      return { x, y, sys: d.sys, day: d.day, high: d.sys >= state.alertRules.sysHigh };
    });
  const polylinePoints = pts.map((p) => `${p.x},${p.y}`).join(" ");

  return `
    <!-- 1. MyFitnessPal 风格今日营养与水分环 -->
    <section class="e-card">
      <div class="e-card-head">
        <h2 class="e-card-title">今日饮食与水分</h2>
        <button class="tts-btn ${state.speakingId === "panel" ? "playing" : ""}"
                data-action="speak" data-speak-id="panel" data-text="${panelSpeech}">
          ${state.speakingId === "panel" ? icons.pause(18) : icons.speaker(18)}
          <span>${state.speakingId === "panel" ? "暂停" : "听总结"}</span>
        </button>
      </div>

      <div class="ring-hero">
        <div class="ring-wrap">
          <svg width="118" height="118" viewBox="0 0 118 118">
            <circle cx="59" cy="59" r="48" fill="none" stroke="#e4f3ee" stroke-width="11" />
            <circle cx="59" cy="59" r="48" fill="none" stroke="#0f6b54" stroke-width="11"
                    stroke-linecap="round"
                    stroke-dasharray="${ringCircumference}"
                    stroke-dashoffset="${calOffset}"
                    transform="rotate(-90 59 59)" />
          </svg>
          <div class="ring-center">
            <span class="ring-num tabular">${cal}</span>
            <span class="ring-unit">千卡</span>
          </div>
        </div>

        <div class="ring-metrics">
          <div class="ring-stat-row">
            <span class="ring-stat-label">今日盐分摄入</span>
            <span class="ring-stat-val tabular ${water.totalSalt >= 3 ? "status-inline warn" : ""}">
              ${water.totalSalt >= 3 ? "▲ 偏咸 " : "✓ 适中 "}${water.totalSalt}g
            </span>
          </div>
          <div class="ring-stat-row">
            <span class="ring-stat-label">水分平衡</span>
            <span class="ring-stat-val tabular" style="color:var(--water-accent);">
              ${water.remaining > 0 ? `还差 ${water.remaining}ml` : "今日已达标"}
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. 日常体征色带与测量入口 -->
    <section class="e-card">
      <div class="e-card-head">
        <h2 class="e-card-title">${icons.heart(22)}<span>最新体征</span></h2>
        <span style="font-size:14px;color:var(--ink-secondary);font-weight:600;">${v.bpSource}</span>
      </div>

      <div>
        <div class="vital-row">
          <div class="vital-top">
            <span class="vital-name">血压</span>
            <span class="vital-val-big tabular">${v.sys}/${v.dia}<small>mmHg</small></span>
          </div>
          <div class="gauge-band">
            <div class="gauge-pin" style="left:${gaugePercent(v.sys, 90, 195)}%"></div>
          </div>
          <div class="vital-foot">
            <span class="status-inline ${bpMeta.cls}">${bpMeta.icon} ${bpMeta.label}</span>
            <span>${v.bpTime}</span>
          </div>
        </div>

        <div class="vital-row">
          <div class="vital-top">
            <span class="vital-name">心率 · 体温</span>
            <span class="vital-val-big tabular" style="font-size:var(--e-body);">
              ${v.hr}<small>次/分</small> &nbsp;·&nbsp; ${v.temp}<small>℃</small>
            </span>
          </div>
          <div class="vital-foot">
            <span class="status-inline ${hrMeta.cls}">${hrMeta.icon} 心率${hrMeta.label}</span>
            <span class="status-inline ${tempMeta.cls}">${tempMeta.icon} 体温${tempMeta.label}</span>
          </div>
        </div>
      </div>

      <button class="e-btn-primary" data-action="open-modal" data-modal="vitals">
        ${icons.bluetooth(20)}
        <span>测一测 / 记体征</span>
      </button>
    </section>

    <!-- 3. 微信步数与 7 天大字结论 -->
    <section class="e-card">
      <div class="step-row">
        <div>
          <h2 class="e-card-title" style="margin-bottom:6px;">${icons.walk(22)}<span>今日步数</span></h2>
          <div class="vital-val-big tabular">${state.steps.today.toLocaleString()} <small>/ ${stepGoal.toLocaleString()} 步</small></div>
          <div style="margin-top:4px;font-size:14px;color:var(--ink-secondary);">微信运动自动同步</div>
        </div>
        <div style="position:relative;width:82px;height:82px;flex-shrink:0;">
          <svg width="82" height="82" viewBox="0 0 82 82">
            <circle cx="41" cy="41" r="34" fill="none" stroke="#e4f3ee" stroke-width="9" />
            <circle cx="41" cy="41" r="34" fill="none" stroke="#0f6b54" stroke-width="9"
                    stroke-linecap="round"
                    stroke-dasharray="${stepCircum}"
                    stroke-dashoffset="${stepOffset}"
                    transform="rotate(-90 41 41)" />
          </svg>
          <div class="ring-center">
            <span class="tabular" style="font-size:16px;font-weight:800;color:var(--accent);">${stepPct}%</span>
          </div>
        </div>
      </div>

      <div style="border-top:1px solid var(--border-subtle);padding-top:14px;display:flex;flex-direction:column;gap:10px;">
        <div class="e-card-head">
          <span class="trend-conclusion">${trendText}</span>
        </div>
        <svg class="sparkline-box" viewBox="0 0 326 78" preserveAspectRatio="none">
          <!-- Normal reference shaded band -->
          <rect x="8" y="34" width="310" height="28" rx="6" fill="#e4f3ee" />
          <polyline fill="none" stroke="#0f6b54" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${polylinePoints}" />
          ${pts
            .map(
              (p) => `
              <circle cx="${p.x}" cy="${p.y}" r="${p.high ? 6 : 4.5}"
                      fill="${p.high ? "#b45309" : "#0f6b54"}" stroke="#ffffff" stroke-width="2" />
              <text x="${p.x}" y="76" text-anchor="middle" font-size="11" fill="#415750">${p.day}</text>
            `
            )
            .join("")}
        </svg>
        <div style="font-size:14px;color:var(--ink-secondary);">更详细 30 天曲线已同步至子女端查看</div>
      </div>
    </section>
  `;
}

/* Elder Bottom 3-Slot Tab Bar (事项 | Raised AI | 数据) */
export function renderElderTabbar() {
  return `
    <nav class="elder-tabbar" aria-label="主导航">
      <button class="e-tab-item ${state.elderTab === "tasks" ? "active" : ""}" data-action="elder-tab" data-tab="tasks">
        ${icons.checkList(24)}
        <span>事项</span>
      </button>

      <div class="e-tab-ai-slot">
        <button class="e-ai-fab" data-action="open-ai" aria-label="打开 AI 助手小安">
          ${icons.sparkle(22)}
          <span>问小安</span>
        </button>
      </div>

      <button class="e-tab-item ${state.elderTab === "panel" ? "active" : ""}" data-action="elder-tab" data-tab="panel">
        ${icons.chart(24)}
        <span>数据</span>
      </button>
    </nav>
  `;
}

/* iOS Layered Presentation Sheet for AI Assistant (前后浮层 + 全屏切换 + 明显退出) */
export function renderAISheet() {
  return `
    <div class="ai-scrim ${state.aiOpen ? "open" : ""}" data-action="close-ai"></div>
    <section class="ai-sheet ${state.aiOpen ? "open" : ""} ${state.aiFullscreen ? "fullscreen" : ""}"
             role="dialog" aria-label="AI 健康助手小安">
      <div class="ai-grabber" data-action="close-ai"></div>
      <div class="ai-sheet-header">
        <div class="ai-sheet-title">
          <span class="ai-avatar">安</span>
          <span>健康助手小安</span>
        </div>
        <div class="ai-header-controls">
          <button class="ai-ctrl-btn" data-action="toggle-ai-full" aria-label="${state.aiFullscreen ? "退出全屏" : "全屏显示"}">
            ${state.aiFullscreen ? icons.shrink(16) : icons.expand(16)}
            <span>${state.aiFullscreen ? "还原" : "全屏"}</span>
          </button>
          <button class="ai-ctrl-btn close-x" data-action="close-ai" aria-label="关闭小安">
            ${icons.close(19)}
          </button>
        </div>
      </div>

      <div class="ai-chat-stream" id="ai-chat-stream">
        ${state.aiMessages.map((msg) => renderAIMessage(msg)).join("")}
      </div>

      <div class="ai-sheet-footer">
        <div class="ai-quick-row">
          <button class="ai-quick-btn" data-action="ai-demo-meal">拍晚饭</button>
          <button class="ai-quick-btn" data-action="ai-demo-vital">语音记血压</button>
          <button class="ai-quick-btn warn-chip" data-action="ai-demo-guardrail">问停药(测围栏)</button>
        </div>

        <div class="ai-input-row">
          <button class="ai-cam-btn" data-action="open-modal" data-modal="meal" data-slot="晚餐" aria-label="拍照识餐">
            ${icons.camera(24)}
          </button>
          <button class="ai-voice-hold" data-action="ai-voice-sim">
            ${icons.mic(22)}
            <span>点一下说话</span>
          </button>
        </div>

        <button class="ai-exit-bar" data-action="close-ai">
          ${icons.close(18)}
          <span>关闭小安，返回页面</span>
        </button>
      </div>
    </section>
  `;
}

function renderAIMessage(msg) {
  if (msg.role === "user") {
    return `<div class="msg-bubble user">${msg.text}</div>`;
  }

  if (msg.type === "guardrail") {
    return `
      <div class="msg-bubble guardrail">
        <div class="guardrail-head">${icons.shield(21)}<span>${msg.ruleLabel}</span></div>
        <div>${msg.text}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="tts-btn ${state.speakingId === msg.id ? "playing" : ""}"
                  data-action="speak" data-speak-id="${msg.id}" data-text="${msg.text}">
            ${icons.speaker(17)}<span>朗读提示</span>
          </button>
          ${
            msg.severity === "critical"
              ? `<button class="sos-top-pill" data-action="open-sos">${icons.phone(15)}<span>立即联系女儿</span></button>`
              : ""
          }
        </div>
      </div>
    `;
  }

  if (msg.type === "meal-result") {
    const m = msg.meal;
    const speakText = `识别出 ${m.dishes.join("、")}，约 ${m.kcal} 千卡，${m.saltLevel}，含盐约 ${m.saltG} 克。${m.advice}`;
    return `
      <div class="msg-bubble assistant" style="max-width:96%;">
        ${m.image ? `<img class="ai-meal-img" src="${m.image}" alt="${m.dishes.join(" ")}" />` : ""}
        <div style="font-weight:800;">${m.mealType}：${m.dishes.join(" · ")}</div>
        <div class="ai-meal-stats">
          <div>
            <div class="ai-meal-stat-num tabular">${m.kcal}</div>
            <div class="ai-meal-stat-label">热量(千卡)</div>
          </div>
          <div>
            <div class="ai-meal-stat-num tabular">${m.carbs}g</div>
            <div class="ai-meal-stat-label">碳水</div>
          </div>
          <div>
            <div class="ai-meal-stat-num tabular" style="color:${m.saltLevel === "偏咸" ? "var(--warn)" : "var(--accent)"}">${m.saltLevel} ${m.saltG}g</div>
            <div class="ai-meal-stat-label">盐分(${m.sodiumMg}mg钠)</div>
          </div>
        </div>
        <div>${m.advice}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="tts-btn ${state.speakingId === msg.id ? "playing" : ""}"
                  data-action="speak" data-speak-id="${msg.id}" data-text="${speakText}">
            ${icons.speaker(17)}<span>语音朗读</span>
          </button>
          <button class="f-btn-ghost" style="min-height:44px;font-size:15px;padding:0 14px;"
                  data-action="open-dish-fix" data-meal-id="${m.id}">
            菜名不对？点我改
          </button>
        </div>
        <div class="msg-disclaimer">
          <span>《中国食物成分表》校准 · 仅供日常参考</span>
        </div>
      </div>
    `;
  }

  if (msg.type === "vital-confirm") {
    return `
      <div class="msg-bubble assistant" style="max-width:96%;">
        <div style="font-weight:800;">我听清了，请您核对：</div>
        <div class="tabular" style="font-size:22px;font-weight:800;color:var(--accent);">
          高压 ${msg.sys} · 低压 ${msg.dia} · 心率 ${msg.hr}
        </div>
        ${
          msg.saved
            ? `<div class="status-inline normal">✓ 已保存到健康面板</div>`
            : `<button class="e-btn-primary" data-action="confirm-voice-vital" data-msg-id="${msg.id}">
                ${icons.check(20)}<span>确认保存</span>
              </button>`
        }
      </div>
    `;
  }

  return `
    <div class="msg-bubble assistant">
      <div>${msg.text}</div>
      ${
        msg.disclaimer
          ? `<div class="msg-disclaimer">
              <span>仅供日常参考，不适请就医</span>
              <button class="tts-btn ${state.speakingId === msg.id ? "playing" : ""}"
                      style="min-height:36px;padding:0 12px;font-size:14px;"
                      data-action="speak" data-speak-id="${msg.id}" data-text="${msg.text}">
                ${icons.speaker(16)}<span>朗读</span>
              </button>
            </div>`
          : ""
      }
    </div>
  `;
}

/* Elder Interactive Modals (Vitals BLE/Manual/Voice, Meal Camera, Sleep, Exercise, Meds, Article, More) */
export function renderElderModals() {
  if (state.sosState) {
    const primary = state.contacts.find((c) => c.primary) || state.contacts[0];
    return `
      <div class="sos-overlay" role="alertdialog" aria-label="紧急求助">
        <div>
          <div style="font-size:20px;font-weight:700;opacity:0.9;">紧急求助已启动</div>
          <h2 style="margin:8px 0 0;font-size:28px;font-weight:800;">
            ${state.sosState.calling ? `正在呼叫 ${primary.relation}（${primary.name}）` : "即将自动拨打紧急联系人"}
          </h2>
        </div>

        <div>
          ${
            state.sosState.calling
              ? `
                <div class="sos-circle" style="font-size:42px;">${icons.phone(54)}</div>
                <div class="tabular" style="font-size:22px;font-weight:700;">${primary.phone}</div>
                <div style="margin-top:10px;font-size:16px;opacity:0.92;">
                  ✓ 已同步当前位置与最近体征给 2 位家属
                </div>
              `
              : `
                <div class="sos-circle tabular">${state.sosState.countdown}</div>
                <div style="font-size:17px;opacity:0.92;">如误触，请立即点下方“取消”</div>
              `
          }
        </div>

        <div style="width:100%;display:flex;flex-direction:column;gap:12px;">
          ${
            state.sosState.calling
              ? `<button class="e-btn-primary" style="background:#ffffff;color:#8f1111;" data-action="call-120">一键拨打 120 急救</button>`
              : `<button class="e-btn-primary" style="background:#ffffff;color:#8f1111;" data-action="sos-now">立即呼叫 ${primary.relation}</button>`
          }
          <button class="e-btn-soft" style="background:rgba(255,255,255,0.18);color:#ffffff;" data-action="cancel-sos">
            ${state.sosState.calling ? "挂断并返回" : "取消求助"}
          </button>
        </div>
      </div>
    `;
  }

  const m = state.activeModal;
  if (!m) return "";

  if (m === "vitals") {
    const mode = state.modalPayload?.mode || "ble";
    const bleStep = state.modalPayload?.bleStep || "idle";
    const sys = state.modalPayload?.sys ?? 134;
    const dia = state.modalPayload?.dia ?? 84;
    const hr = state.modalPayload?.hr ?? 74;
    const temp = state.modalPayload?.temp ?? 36.5;

    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3 class="modal-title">测体征 / 记体征</h3>
            <button class="modal-close" data-action="close-modal">${icons.close(20)}</button>
          </div>

          <div class="segmented">
            <button class="${mode === "ble" ? "active" : ""}" data-action="vitals-mode" data-mode="ble">蓝牙设备</button>
            <button class="${mode === "manual" ? "active" : ""}" data-action="vitals-mode" data-mode="manual">手动录入</button>
            <button class="${mode === "voice" ? "active" : ""}" data-action="vitals-mode" data-mode="voice">语音报数</button>
          </div>

          ${
            mode === "ble"
              ? `
                <div style="padding:16px;border-radius:16px;background:var(--app-bg);display:flex;flex-direction:column;gap:12px;">
                  <div style="font-size:18px;font-weight:800;display:flex;align-items:center;gap:8px;">
                    ${icons.bluetooth(20)}<span>鱼跃蓝牙血压计 BLE-BP02</span>
                  </div>
                  <div style="font-size:15px;color:var(--ink-secondary);">
                    ${
                      bleStep === "idle"
                        ? "已记住常用设备，点击下方按钮自动连接读取。"
                        : bleStep === "scanning"
                        ? "正在连接蓝牙并读取测量值..."
                        : `读取完成：高压 ${sys} / 低压 ${dia} mmHg，心率 ${hr} 次/分`
                    }
                  </div>
                  ${
                    bleStep === "done"
                      ? `<div class="gauge-band"><div class="gauge-pin" style="left:${gaugePercent(sys, 90, 195)}%"></div></div>`
                      : ""
                  }
                </div>
                ${
                  bleStep === "done"
                    ? `<button class="e-btn-primary" data-action="save-vital" data-source="BLE蓝牙同步">确认入库</button>`
                    : `
                      <button class="e-btn-primary" data-action="ble-read" data-sim="normal">一键蓝牙测血压</button>
                      <button class="e-btn-soft" style="color:var(--danger);" data-action="ble-read" data-sim="critical">
                        模拟危急值（186/112）测试报警
                      </button>
                    `
                }
              `
              : mode === "manual"
              ? `
                <div class="stepper-row">
                  <span style="font-size:17px;font-weight:700;">高压 (mmHg)</span>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <button class="stepper-btn" data-action="step-vital" data-field="sys" data-delta="-2">-</button>
                    <span class="stepper-val tabular">${sys}</span>
                    <button class="stepper-btn" data-action="step-vital" data-field="sys" data-delta="2">+</button>
                  </div>
                </div>
                <div class="stepper-row">
                  <span style="font-size:17px;font-weight:700;">低压 (mmHg)</span>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <button class="stepper-btn" data-action="step-vital" data-field="dia" data-delta="-2">-</button>
                    <span class="stepper-val tabular">${dia}</span>
                    <button class="stepper-btn" data-action="step-vital" data-field="dia" data-delta="2">+</button>
                  </div>
                </div>
                <div class="stepper-row">
                  <span style="font-size:17px;font-weight:700;">心率 (次/分)</span>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <button class="stepper-btn" data-action="step-vital" data-field="hr" data-delta="-2">-</button>
                    <span class="stepper-val tabular">${hr}</span>
                    <button class="stepper-btn" data-action="step-vital" data-field="hr" data-delta="2">+</button>
                  </div>
                </div>
                <div class="stepper-row">
                  <span style="font-size:17px;font-weight:700;">体温 (℃)</span>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <button class="stepper-btn" data-action="step-vital" data-field="temp" data-delta="-0.1">-</button>
                    <span class="stepper-val tabular">${temp.toFixed(1)}</span>
                    <button class="stepper-btn" data-action="step-vital" data-field="temp" data-delta="0.1">+</button>
                  </div>
                </div>
                <button class="e-btn-primary" data-action="save-vital" data-source="手动录入">保存本次体征</button>
              `
              : `
                <div style="padding:20px 14px;text-align:center;background:var(--app-bg);border-radius:16px;">
                  <div style="font-size:18px;font-weight:700;margin-bottom:8px;">直接说出您的数值</div>
                  <div style="font-size:15px;color:var(--ink-secondary);">例如：“今天高压 135，低压 85，心率 72”</div>
                </div>
                <button class="e-btn-primary ai" data-action="voice-vital-now">
                  ${icons.mic(22)}<span>模拟语音报数并识别</span>
                </button>
              `
          }
        </div>
      </div>
    `;
  }

  if (m === "meal") {
    const slot = state.modalPayload?.slot || "晚餐";
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3 class="modal-title">拍照识餐 · ${slot}</h3>
            <button class="modal-close" data-action="close-modal">${icons.close(20)}</button>
          </div>
          <div style="font-size:15px;color:var(--ink-secondary);">
            选择一张餐食照片演示多模态大模型识别 +《中国食物成分表》校准：
          </div>
          ${DEMO_MEAL_PRESETS.map(
            (p) => `
              <button class="e-card" style="padding:12px;gap:10px;text-align:left;"
                      data-action="analyze-meal" data-preset="${p.id}" data-slot="${slot}">
                <img class="ai-meal-img" src="${p.image}" alt="${p.label}" />
                <div style="font-size:17px;font-weight:700;color:var(--ink-primary);">${p.label}</div>
              </button>
            `
          ).join("")}
        </div>
      </div>
    `;
  }

  if (m === "dishFix") {
    const meal = state.meals.find((x) => x.id === state.modalPayload?.mealId);
    if (!meal) return "";
    const allDishes = Object.keys(FOOD_NUTRITION_REF);
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3 class="modal-title">修正识别菜名</h3>
            <button class="modal-close" data-action="close-modal">${icons.close(20)}</button>
          </div>
          <div style="font-size:15px;color:var(--ink-secondary);">点选或取消菜品，系统将实时重算热量与盐分：</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${allDishes
              .map((d) => {
                const picked = meal.dishes.includes(d);
                return `
                  <button style="min-height:44px;padding:0 14px;border-radius:12px;font-size:16px;font-weight:700;
                          background:${picked ? "var(--accent)" : "var(--surface-soft)"};
                          color:${picked ? "#fff" : "var(--ink-primary)"};"
                          data-action="toggle-meal-dish" data-meal-id="${meal.id}" data-dish="${d}">
                    ${picked ? "✓ " : ""}${d}
                  </button>
                `;
              })
              .join("")}
          </div>
          <button class="e-btn-primary" data-action="close-modal">完成修正并重算</button>
        </div>
      </div>
    `;
  }

  if (m === "sleep") {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3 class="modal-title">昨晚睡眠记录</h3>
            <button class="modal-close" data-action="close-modal">${icons.close(20)}</button>
          </div>
          <div style="font-size:17px;font-weight:700;">昨晚睡得怎么样？</div>
          <div class="cup-segmented">
            ${["睡得香", "一般", "没睡好"]
              .map(
                (feel) => `
                <button class="${state.sleep.feeling === feel ? "active" : ""}"
                        data-action="set-sleep-feel" data-feel="${feel}">${feel}</button>
              `
              )
              .join("")}
          </div>
          <div class="stepper-row">
            <span style="font-size:17px;font-weight:700;">睡眠时长 (小时)</span>
            <div style="display:flex;align-items:center;gap:12px;">
              <button class="stepper-btn" data-action="step-sleep" data-delta="-0.5">-</button>
              <span class="stepper-val tabular">${state.sleep.hours}</span>
              <button class="stepper-btn" data-action="step-sleep" data-delta="0.5">+</button>
            </div>
          </div>
          <button class="e-btn-primary" data-action="close-modal">保存睡眠</button>
        </div>
      </div>
    `;
  }

  if (m === "exercise") {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3 class="modal-title">今日活动打卡</h3>
            <button class="modal-close" data-action="close-modal">${icons.close(20)}</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            ${["散步", "太极", "广场舞", "八段锦"]
              .map(
                (t) => `
                <button class="e-btn-soft" style="${state.exercise.type === t ? "background:var(--accent);color:#fff;" : ""}"
                        data-action="set-ex-type" data-type="${t}">${t}</button>
              `
              )
              .join("")}
          </div>
          <div class="segmented">
            ${[15, 30, 45, 60]
              .map(
                (min) => `
                <button class="${state.exercise.minutes === min ? "active" : ""}"
                        data-action="set-ex-min" data-min="${min}">${min}分</button>
              `
              )
              .join("")}
          </div>
          <button class="e-btn-primary" data-action="save-exercise">完成打卡</button>
        </div>
      </div>
    `;
  }

  if (m === "medsAll") {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3 class="modal-title">今日用药清单</h3>
            <button class="modal-close" data-action="close-modal">${icons.close(20)}</button>
          </div>
          ${state.medications
            .filter((x) => x.enabled)
            .map(
              (med) => `
              <div style="padding:14px;border-radius:14px;background:var(--app-bg);display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <div>
                  <div style="font-size:19px;font-weight:800;">${med.name}</div>
                  <div style="font-size:15px;color:var(--ink-secondary);margin-top:3px;">${med.time} · ${med.dose} · ${med.note}</div>
                </div>
                ${
                  med.status === "TAKEN"
                    ? `<button class="med-undo-btn" data-action="undo-med" data-id="${med.id}">已服 · 撤回</button>`
                    : `<button class="f-btn-sm" style="min-height:44px;font-size:16px;" data-action="take-med" data-id="${med.id}">打卡</button>`
                }
              </div>
            `
            )
            .join("")}
          <div style="font-size:14px;color:var(--ink-secondary);line-height:1.5;">
            安全提示：请严格遵医嘱或说明书服用，切勿自行增减药量。如需修改药品计划，子女端可远程代配。
          </div>
        </div>
      </div>
    `;
  }

  if (m === "article") {
    const art = state.articles.find((a) => a.id === state.modalPayload?.id);
    if (!art) return "";
    const playing = state.speakingId === art.id;
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3 class="modal-title">${art.category}</h3>
            <button class="modal-close" data-action="close-modal">${icons.close(20)}</button>
          </div>
          <div style="font-size:var(--e-title);font-weight:800;line-height:1.35;">${art.title}</div>
          <div style="font-size:var(--e-body);line-height:1.65;color:var(--ink-primary);">${art.content}</div>
          <button class="e-btn-primary" data-action="speak" data-speak-id="${art.id}" data-text="${art.title}。${art.content}">
            ${playing ? icons.pause(22) : icons.speaker(22)}
            <span>${playing ? "暂停播报" : "语音播报全文"}</span>
          </button>
        </div>
      </div>
    `;
  }

  if (m === "more") {
    const elder = state.elders[0];
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3 class="modal-title">更多与亲情绑定</h3>
            <button class="modal-close" data-action="close-modal">${icons.close(20)}</button>
          </div>

          <div class="field-group">
            <span class="field-label">字号大小</span>
            <div class="segmented">
              <button class="${state.fontSize === "standard" ? "active" : ""}" data-action="set-font" data-size="standard">标准大字</button>
              <button class="${state.fontSize === "xl" ? "active" : ""}" data-action="set-font" data-size="xl">超大字</button>
            </div>
          </div>

          <div class="field-group">
            <span class="field-label">语音播报语速</span>
            <div class="segmented">
              <button class="${state.ttsSpeed === "slow" ? "active" : ""}" data-action="set-speed" data-speed="slow">慢速（推荐）</button>
              <button class="${state.ttsSpeed === "normal" ? "active" : ""}" data-action="set-speed" data-speed="normal">标准语速</button>
            </div>
          </div>

          <div style="padding:16px;border-radius:16px;background:var(--app-bg);text-align:center;">
            <div style="font-size:15px;color:var(--ink-secondary);">子女扫码或输入亲情码即可绑定</div>
            <div class="tabular" style="font-size:32px;font-weight:800;letter-spacing:0.14em;color:var(--accent);margin-top:6px;">
              ${elder.code}
            </div>
          </div>

          <button class="e-btn-soft" data-action="switch-role" data-role="FAMILY">
            切换至子女端视图
          </button>
        </div>
      </div>
    `;
  }

  return "";
}
