/* ==========================================================================
   Family / Children View Renderer — Remote Care, 7/30d Charts & Config
   ========================================================================== */

import { icons } from "./icons.js";
import { state, getWaterSummary, getTodayCalories } from "./state.js";

export function renderFamilyNavbar() {
  const elder = state.elders[state.activeElderIndex];
  const unread = state.notifications.filter((n) => !n.read).length;

  return `
    <div class="wx-navbar">
      <div class="wx-nav-left">
        <button class="f-elder-switch" data-action="cycle-elder" title="切换绑定老人">
          <span>${elder.relation} · ${elder.name}</span>
          <span style="font-size:12px;color:var(--ink-secondary);">切换</span>
        </button>
      </div>
      <div class="wx-nav-right">
        <button class="nav-icon-btn" data-action="open-modal" data-modal="alerts" aria-label="异常通知">
          ${icons.bell(18)}
          ${unread > 0 ? `<span class="nav-badge-dot"></span>` : ""}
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

export function renderFamilyBody() {
  if (state.familyTab === "overview") return renderFamilyOverview();
  if (state.familyTab === "trends") return renderFamilyTrends();
  return renderFamilyConfig();
}

function renderFamilyOverview() {
  const water = getWaterSummary();
  const cal = getTodayCalories();
  const v = state.vitals.latest;
  const enabledMeds = state.medications.filter((m) => m.enabled);
  const takenCount = enabledMeds.filter((m) => m.status === "TAKEN").length;
  const unreadAlerts = state.notifications.filter((n) => !n.read);

  return `
    ${
      unreadAlerts.length > 0
        ? unreadAlerts
            .slice(0, 2)
            .map(
              (n) => `
              <div class="f-alert-banner">
                <div class="f-alert-top">
                  <span style="display:flex;align-items:center;gap:6px;">${icons.alert(18)}<span>${n.title}</span></span>
                  <button class="f-btn-ghost" style="min-height:30px;font-size:12px;" data-action="read-alert" data-id="${n.id}">标为已读</button>
                </div>
                <div class="f-alert-desc">${n.detail}</div>
                <div style="font-size:12px;color:var(--ink-secondary);">${n.time} · 微信服务通知已推送</div>
              </div>
            `
            )
            .join("")
        : ""
    }

    <section class="f-card">
      <div class="f-card-head">
        <h2 class="f-card-title">今日健康概览</h2>
        <button class="f-btn-ghost" data-action="switch-role" data-role="ELDER">切回老人端</button>
      </div>
      <div class="f-kpi-grid">
        <div class="f-kpi">
          <span class="f-kpi-label">最新血压（${v.bpSource}）</span>
          <span class="f-kpi-val tabular">${v.sys}/${v.dia}</span>
          <span class="f-kpi-sub ${v.bpStatus === "ALERT" ? "alert" : v.bpStatus === "WARN" ? "warn" : ""}">
            ${v.bpStatus === "ALERT" ? "! 危急异常" : v.bpStatus === "WARN" ? "▲ 轻度偏高" : "✓ 正常范围"}
          </span>
        </div>
        <div class="f-kpi">
          <span class="f-kpi-label">心率 / 体温</span>
          <span class="f-kpi-val tabular">${v.hr} / ${v.temp}℃</span>
          <span class="f-kpi-sub">✓ 指标平稳</span>
        </div>
        <div class="f-kpi">
          <span class="f-kpi-label">饮食热量与盐分</span>
          <span class="f-kpi-val tabular">${cal} 千卡</span>
          <span class="f-kpi-sub ${water.totalSalt >= 3 ? "warn" : ""}">盐分约 ${water.totalSalt}g</span>
        </div>
        <div class="f-kpi">
          <span class="f-kpi-label">饮水与水分平衡</span>
          <span class="f-kpi-val tabular">${state.waterMl}/${water.targetMl}ml</span>
          <span class="f-kpi-sub ${water.level}">${water.status}</span>
        </div>
        <div class="f-kpi">
          <span class="f-kpi-label">今日服药打卡</span>
          <span class="f-kpi-val tabular">${takenCount} / ${enabledMeds.length} 次</span>
          <span class="f-kpi-sub ${takenCount < enabledMeds.length ? "warn" : ""}">
            ${takenCount === enabledMeds.length ? "✓ 全部已服" : `待服 ${enabledMeds.length - takenCount} 次`}
          </span>
        </div>
        <div class="f-kpi">
          <span class="f-kpi-label">昨晚睡眠 / 今日步数</span>
          <span class="f-kpi-val tabular">${state.sleep.hours}h · ${state.steps.today}</span>
          <span class="f-kpi-sub">${state.sleep.feeling} · ${state.exercise.type}${state.exercise.minutes}分</span>
        </div>
      </div>
    </section>

    <section class="f-card">
      <div class="f-card-head">
        <h2 class="f-card-title">今日三餐识别记录</h2>
        <span style="font-size:12px;color:var(--ink-secondary);">多模态 + 营养库校准</span>
      </div>
      ${state.meals
        .map(
          (m) => `
          <div style="display:flex;gap:12px;padding-top:10px;border-top:1px solid var(--border-subtle);">
            ${
              m.image
                ? `<img src="${m.image}" alt="${m.mealType}" style="width:74px;height:58px;object-fit:cover;border-radius:10px;flex-shrink:0;" />`
                : `<div style="width:74px;height:58px;border-radius:10px;background:var(--surface-soft);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:var(--ink-secondary);flex-shrink:0;">${m.mealType}</div>`
            }
            <div style="flex:1;min-width:0;">
              <div style="font-size:15px;font-weight:700;color:var(--ink-primary);">${m.mealType} · ${m.dishes.join("、")}</div>
              <div class="tabular" style="font-size:13px;color:var(--ink-secondary);margin-top:3px;">
                ${m.kcal}千卡 · 碳水${m.carbs}g · 盐${m.saltG}g（${m.saltLevel}）
              </div>
              <div style="font-size:12px;color:var(--accent);margin-top:3px;">✓ 已通过安全围栏审核</div>
            </div>
          </div>
        `
        )
        .join("")}
    </section>
  `;
}

function renderFamilyTrends() {
  const series = state.chartRange === "7d" ? state.vitals.history7d : state.vitals.history30d;
  const metric = state.chartMetric;

  return `
    <section class="f-card">
      <div class="f-card-head">
        <h2 class="f-card-title">体征与步数趋势</h2>
        <div class="segmented" style="width:142px;">
          <button class="${state.chartRange === "7d" ? "active" : ""}" style="padding:5px 8px;font-size:13px;"
                  data-action="chart-range" data-range="7d">近7天</button>
          <button class="${state.chartRange === "30d" ? "active" : ""}" style="padding:5px 8px;font-size:13px;"
                  data-action="chart-range" data-range="30d">近30天</button>
        </div>
      </div>

      <div class="segmented">
        <button class="${metric === "bp" ? "active" : ""}" style="padding:7px 4px;font-size:13px;" data-action="chart-metric" data-metric="bp">血压</button>
        <button class="${metric === "hr" ? "active" : ""}" style="padding:7px 4px;font-size:13px;" data-action="chart-metric" data-metric="hr">心率</button>
        <button class="${metric === "temp" ? "active" : ""}" style="padding:7px 4px;font-size:13px;" data-action="chart-metric" data-metric="temp">体温</button>
        <button class="${metric === "steps" ? "active" : ""}" style="padding:7px 4px;font-size:13px;" data-action="chart-metric" data-metric="steps">步数</button>
      </div>

      <div class="chart-svg-wrap">
        ${renderTrendSVG(series, metric)}
      </div>

      <div class="chart-legend">
        <span><i class="legend-dot" style="background:#0f6b54;"></i>实心点=BLE蓝牙</span>
        <span><i class="legend-dot" style="background:#ffffff;border:2px solid #0f6b54;"></i>空心点=手动/语音</span>
        <span><i class="legend-dot" style="background:#c81e1e;"></i>红/橙=超阈值</span>
      </div>
    </section>

    <section class="f-card">
      <div class="f-card-head">
        <h2 class="f-card-title">测量明细记录</h2>
        <span style="font-size:12px;color:var(--ink-secondary);">最新 ${series.length} 条</span>
      </div>
      <div>
        ${[...series]
          .reverse()
          .slice(0, 5)
          .map((row) => {
            const high = row.sys >= state.alertRules.sysHigh;
            return `
              <div class="log-row">
                <div>
                  <div style="font-weight:700;" class="tabular">${row.sys}/${row.dia} mmHg · 心率 ${row.hr}</div>
                  <div style="font-size:12px;color:var(--ink-secondary);">${row.day} · ${row.source === "BLE" ? "BLE蓝牙同步" : row.source === "VOICE" ? "语音录入" : "手动录入"}</div>
                </div>
                <span class="status-inline ${high ? "warn" : "normal"}" style="font-size:13px;">
                  ${high ? "▲ 偏高" : "✓ 正常"}
                </span>
              </div>
            `;
          })
          .join("")}
      </div>
    </section>

    <section class="f-card">
      <div class="f-card-head">
        <h2 class="f-card-title">${icons.shield(17)} 安全围栏审计日志</h2>
        <span style="font-size:12px;color:var(--ink-secondary);">共 ${state.guardrailLogs.length} 条</span>
      </div>
      <div>
        ${state.guardrailLogs
          .slice(0, 4)
          .map(
            (g) => `
            <div class="log-row" style="flex-direction:column;align-items:stretch;gap:4px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:13px;">${g.scene} · ${g.time}</strong>
                <span class="status-inline ${g.verdict === "通过" ? "normal" : "alert"}" style="font-size:12px;">
                  ${g.verdict}
                </span>
              </div>
              <div style="font-size:13px;color:var(--ink-secondary);">输入：${g.input}</div>
              <div style="font-size:12px;color:var(--ink-primary);">命中：${g.rule}</div>
            </div>
          `
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderTrendSVG(series, metric) {
  const W = 320;
  const H = 164;
  const padL = 32;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  if (metric === "steps") {
    const vals = state.steps.history7d;
    const labels = ["周三", "周四", "周五", "周六", "周日", "周一", "今天"];
    const maxV = 6500;
    const barW = 24;
    const gap = (plotW - vals.length * barW) / (vals.length - 1);
    const goalY = padT + plotH * (1 - state.alertRules.stepGoal / maxV);

    return `
      <svg width="100%" viewBox="0 0 ${W} ${H}">
        <line x1="${padL}" y1="${goalY}" x2="${W - padR}" y2="${goalY}" stroke="#0f6b54" stroke-dasharray="4 3" stroke-width="1.3" />
        <text x="${W - padR}" y="${goalY - 4}" text-anchor="end" font-size="10" fill="#0f6b54">目标 ${state.alertRules.stepGoal}</text>
        ${vals
          .map((v, i) => {
            const x = padL + i * (barW + gap);
            const h = (v / maxV) * plotH;
            const y = padT + plotH - h;
            return `
              <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="${v >= state.alertRules.stepGoal ? "#0f6b54" : "#89bcae"}" />
              <text x="${x + barW / 2}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#415750">${labels[i]}</text>
            `;
          })
          .join("")}
      </svg>
    `;
  }

  let minV = 60,
    maxV = 190,
    bandLow = 90,
    bandHigh = state.alertRules.sysHigh;
  if (metric === "hr") {
    minV = 50;
    maxV = 120;
    bandLow = 60;
    bandHigh = 100;
  } else if (metric === "temp") {
    minV = 35.5;
    maxV = 39.0;
    bandLow = 36.0;
    bandHigh = 37.3;
  }

  const mapY = (val) => padT + plotH - ((val - minV) / (maxV - minV)) * plotH;
  const stepX = plotW / Math.max(1, series.length - 1);

  const bandY1 = mapY(bandHigh);
  const bandY2 = mapY(bandLow);

  const primaryPoints = series.map((d, i) => {
    const val = metric === "bp" ? d.sys : metric === "hr" ? d.hr : d.temp;
    const isAbn = val >= bandHigh || val <= bandLow;
    return { x: padL + i * stepX, y: mapY(val), val, day: d.day, source: d.source, isAbn };
  });

  const diaPoints =
    metric === "bp"
      ? series.map((d, i) => ({ x: padL + i * stepX, y: mapY(d.dia), val: d.dia }))
      : [];

  return `
    <svg width="100%" viewBox="0 0 ${W} ${H}">
      <!-- Normal Reference Band -->
      <rect x="${padL}" y="${bandY1}" width="${plotW}" height="${Math.max(8, bandY2 - bandY1)}" fill="#e4f3ee" rx="4" />
      <text x="${W - padR - 4}" y="${bandY2 - 4}" text-anchor="end" font-size="9.5" fill="#0f6b54">正常参考带</text>

      <!-- Y Axis Ticks -->
      <text x="${padL - 5}" y="${padT + 4}" text-anchor="end" font-size="10" fill="#586d66">${maxV}</text>
      <text x="${padL - 5}" y="${padT + plotH}" text-anchor="end" font-size="10" fill="#586d66">${minV}</text>

      ${
        diaPoints.length
          ? `<polyline fill="none" stroke="#4f9b86" stroke-width="2" stroke-dasharray="4 3"
                       points="${diaPoints.map((p) => `${p.x},${p.y}`).join(" ")}" />`
          : ""
      }

      <polyline fill="none" stroke="#0f6b54" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"
                points="${primaryPoints.map((p) => `${p.x},${p.y}`).join(" ")}" />

      ${primaryPoints
        .map((p) => {
          const strokeColor = p.isAbn ? "#c81e1e" : "#0f6b54";
          const fillColor = p.source === "BLE" ? strokeColor : "#ffffff";
          return `
            <circle cx="${p.x}" cy="${p.y}" r="${p.isAbn ? 5.5 : 4.2}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="2.2" />
            <text x="${p.x}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#415750">${p.day}</text>
          `;
        })
        .join("")}
    </svg>
  `;
}

function renderFamilyConfig() {
  const elder = state.elders[state.activeElderIndex];
  return `
    <section class="f-card">
      <div class="f-card-head">
        <h2 class="f-card-title">用药与保健品计划（同步老人端）</h2>
        <button class="f-btn-sm" data-action="open-modal" data-modal="addMed">${icons.plus(15)}<span>添加</span></button>
      </div>
      <div>
        ${state.medications
          .map(
            (med) => `
            <div class="log-row">
              <div style="flex:1;min-width:0;">
                <div style="font-size:15px;font-weight:700;">${med.name} <span style="font-size:12px;font-weight:500;color:var(--ink-secondary);">(${med.category})</span></div>
                <div style="font-size:13px;color:var(--ink-secondary);margin-top:2px;">${med.time} · ${med.dose} · ${med.note}</div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <button class="switch ${med.enabled ? "on" : ""}" data-action="toggle-med" data-id="${med.id}" aria-label="开关提醒"></button>
                <button class="f-btn-danger-ghost" data-action="delete-med" data-id="${med.id}">删</button>
              </div>
            </div>
          `
          )
          .join("")}
      </div>
    </section>

    <section class="f-card">
      <div class="f-card-head">
        <h2 class="f-card-title">体征预警阈值与日常目标</h2>
      </div>
      <div class="log-row">
        <div>
          <div style="font-weight:700;">收缩压偏高预警线</div>
          <div style="font-size:12px;color:var(--ink-secondary);">超线自动提示并标黄</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <button class="f-btn-ghost" data-action="adj-rule" data-key="sysHigh" data-delta="-5">-</button>
          <strong class="tabular" style="min-width:44px;text-align:center;">${state.alertRules.sysHigh}</strong>
          <button class="f-btn-ghost" data-action="adj-rule" data-key="sysHigh" data-delta="5">+</button>
        </div>
      </div>

      <div class="log-row">
        <div>
          <div style="font-weight:700;">老人每日步数目标</div>
          <div style="font-size:12px;color:var(--ink-secondary);">适老建议 4000~6000 步</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <button class="f-btn-ghost" data-action="adj-rule" data-key="stepGoal" data-delta="-500">-</button>
          <strong class="tabular" style="min-width:48px;text-align:center;">${state.alertRules.stepGoal}</strong>
          <button class="f-btn-ghost" data-action="adj-rule" data-key="stepGoal" data-delta="500">+</button>
        </div>
      </div>
    </section>

    <section class="f-card">
      <div class="f-card-head">
        <h2 class="f-card-title">亲情绑定与紧急联系人</h2>
        <span class="tabular" style="font-size:13px;font-weight:700;color:var(--accent);">码：${elder.code}</span>
      </div>
      ${state.contacts
        .map(
          (c) => `
          <div class="log-row">
            <div>
              <div style="font-weight:700;">${c.name}（${c.relation}）</div>
              <div class="tabular" style="font-size:13px;color:var(--ink-secondary);">${c.phone}</div>
            </div>
            <span style="font-size:13px;font-weight:700;color:${c.primary ? "var(--danger)" : "var(--ink-secondary)"};">
              ${c.primary ? "首选 SOS 联系人" : "备选联系人"}
            </span>
          </div>
        `
        )
        .join("")}
    </section>

    <section class="f-card" style="background:var(--surface-tint);border-color:var(--accent-border);">
      <div style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:800;color:var(--accent);">
        ${icons.shield(18)}<span>健康数据安全加密保护中</span>
      </div>
      <div style="font-size:13px;color:var(--ink-secondary);line-height:1.5;">
        体征记录、药品清单、定位与手机号均采用 AES-256-GCM 落盘加密与绑定关系越权校验。
      </div>
    </section>
  `;
}

export function renderFamilyTabbar() {
  return `
    <nav class="f-tabbar" aria-label="子女端导航">
      <button class="f-tab-item ${state.familyTab === "overview" ? "active" : ""}" data-action="family-tab" data-tab="overview">
        ${icons.home(21)}<span>监护概览</span>
      </button>
      <button class="f-tab-item ${state.familyTab === "trends" ? "active" : ""}" data-action="family-tab" data-tab="trends">
        ${icons.chart(21)}<span>趋势分析</span>
      </button>
      <button class="f-tab-item ${state.familyTab === "config" ? "active" : ""}" data-action="family-tab" data-tab="config">
        ${icons.sliders(21)}<span>代配管理</span>
      </button>
    </nav>
  `;
}

export function renderFamilyModals() {
  if (state.activeModal === "addMed") {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3 class="modal-title">代老人添加用药提醒</h3>
            <button class="modal-close" data-action="close-modal">${icons.close(20)}</button>
          </div>
          <form id="add-med-form" style="display:flex;flex-direction:column;gap:12px;">
            <div class="field-group">
              <label class="field-label" for="med-name">药品/保健品名称</label>
              <input class="field-input" id="med-name" name="name" placeholder="例如：钙尔奇碳酸钙D3片" required />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div class="field-group">
                <label class="field-label" for="med-cat">分类</label>
                <select class="field-select" id="med-cat" name="category">
                  <option value="医嘱用药">医嘱用药</option>
                  <option value="非处方保健品">非处方保健品</option>
                </select>
              </div>
              <div class="field-group">
                <label class="field-label" for="med-time">提醒时间</label>
                <input class="field-input" id="med-time" name="time" value="18:30" required />
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div class="field-group">
                <label class="field-label" for="med-dose">每次用量</label>
                <input class="field-input" id="med-dose" name="dose" value="1片" required />
              </div>
              <div class="field-group">
                <label class="field-label" for="med-note">服法备注</label>
                <input class="field-input" id="med-note" name="note" value="晚饭后" required />
              </div>
            </div>
            <button type="submit" class="e-btn-primary">保存并同步至老人端</button>
          </form>
        </div>
      </div>
    `;
  }

  if (state.activeModal === "alerts") {
    return `
      <div class="modal-backdrop" data-action="close-modal">
        <div class="modal-sheet" onclick="event.stopPropagation()">
          <div class="modal-head">
            <h3 class="modal-title">异常与安全通知中心</h3>
            <button class="modal-close" data-action="close-modal">${icons.close(20)}</button>
          </div>
          ${state.notifications
            .map(
              (n) => `
              <div style="padding:12px 14px;border-radius:14px;background:${n.read ? "var(--app-bg)" : "var(--danger-soft)"};display:flex;flex-direction:column;gap:4px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:15px;color:${n.read ? "var(--ink-primary)" : "var(--danger)"};">${n.title}</strong>
                  <span style="font-size:12px;color:var(--ink-secondary);">${n.time}</span>
                </div>
                <div style="font-size:14px;color:var(--ink-primary);line-height:1.45;">${n.detail}</div>
              </div>
            `
            )
            .join("")}
          <button class="e-btn-soft" data-action="read-all-alerts">全部标为已读</button>
        </div>
      </div>
    `;
  }

  return "";
}
