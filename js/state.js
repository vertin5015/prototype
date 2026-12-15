/* ==========================================================================
   Shared State, Chinese Food Composition Reference & 3-Layer Safety Guardrail
   ========================================================================== */

/* Local 《中国食物成分表》 reference for 2-stage meal estimation + correction */
export const FOOD_NUTRITION_REF = {
  "红烧肉": { kcal: 360, carbs: 8, saltG: 2.1, sodiumMg: 840 },
  "清炒西兰花": { kcal: 85, carbs: 9, saltG: 0.9, sodiumMg: 360 },
  "米饭": { kcal: 235, carbs: 52, saltG: 0.0, sodiumMg: 4 },
  "番茄炒蛋": { kcal: 165, carbs: 10, saltG: 1.1, sodiumMg: 440 },
  "白灼青菜": { kcal: 55, carbs: 6, saltG: 0.6, sodiumMg: 240 },
  "紫菜蛋花汤": { kcal: 65, carbs: 4, saltG: 0.8, sodiumMg: 320 },
  "杂粮饭": { kcal: 210, carbs: 45, saltG: 0.0, sodiumMg: 6 },
  "全麦馒头": { kcal: 220, carbs: 46, saltG: 0.2, sodiumMg: 80 },
  "水煮蛋": { kcal: 75, carbs: 1, saltG: 0.1, sodiumMg: 60 },
  "无糖豆浆": { kcal: 95, carbs: 7, saltG: 0.1, sodiumMg: 30 },
  "清蒸鲈鱼": { kcal: 140, carbs: 2, saltG: 0.9, sodiumMg: 360 },
  "凉拌黄瓜": { kcal: 48, carbs: 5, saltG: 1.0, sodiumMg: 400 }
};

export const DEMO_MEAL_PRESETS = [
  {
    id: "preset-lunch",
    mealType: "午餐",
    label: "红烧肉 + 西兰花 + 米饭（偏咸示例）",
    image: "assets/meal-lunch.jpg",
    dishes: ["红烧肉", "清炒西兰花", "米饭"]
  },
  {
    id: "preset-dinner",
    mealType: "晚餐",
    label: "番茄炒蛋 + 青菜 + 紫菜汤 + 杂粮饭（清淡示例）",
    image: "assets/meal-dinner.jpg",
    dishes: ["番茄炒蛋", "白灼青菜", "紫菜蛋花汤", "杂粮饭"]
  }
];

export function computeMealNutrition(dishes) {
  let kcal = 0;
  let carbs = 0;
  let saltG = 0;
  let sodiumMg = 0;
  for (const name of dishes) {
    const item = FOOD_NUTRITION_REF[name] || { kcal: 150, carbs: 18, saltG: 1.0, sodiumMg: 400 };
    kcal += item.kcal;
    carbs += item.carbs;
    saltG += item.saltG;
    sodiumMg += item.sodiumMg;
  }
  saltG = Math.round(saltG * 10) / 10;
  const saltLevel = saltG >= 2.5 ? "偏咸" : saltG >= 1.5 ? "适中" : "清淡";
  const advice =
    saltLevel === "偏咸"
      ? "这顿偏咸，下午多喝温水，晚饭尽量少油少盐、多吃蔬菜。"
      : saltLevel === "适中"
      ? "荤素搭配不错，盐分适中，饭后可慢走 15 分钟。"
      : "这顿清淡均衡，继续保持，记得少量多次喝温水。";
  return { kcal, carbs, saltG, sodiumMg, saltLevel, advice };
}

/* Initial Prototype State (Elder & Family live synchronized) */
export const state = {
  role: "ELDER", // "ELDER" | "FAMILY"
  elderTab: "tasks", // "tasks" | "panel"
  familyTab: "overview", // "overview" | "trends" | "config"
  cleanMode: false,

  // Elder preferences
  fontSize: "standard", // "standard" | "xl"
  ttsSpeed: "slow", // "slow" | "normal"
  speakingId: null,

  // AI iOS Layered Sheet state
  aiOpen: false,
  aiFullscreen: false,

  // Active modals
  activeModal: null, // null | "vitals" | "meal" | "sleep" | "exercise" | "medsAll" | "article" | "more" | "addMed" | "dishFix"
  modalPayload: null,
  sosState: null, // null | { countdown: 3, calling: false }

  // Multi-elder switcher on Family View
  activeElderIndex: 0,
  elders: [
    { id: "e1", name: "张桂兰", relation: "母亲", age: 68, code: "849 206" },
    { id: "e2", name: "张建国", relation: "父亲", age: 71, code: "512 908" }
  ],

  // Alert Rules (Configurable by Family View)
  alertRules: {
    sysHigh: 145,
    sysCritical: 180,
    diaHigh: 95,
    hrHigh: 105,
    tempHigh: 37.5,
    cupMl: 200,
    stepGoal: 5000,
    calorieGoal: 1600,
    quietNightWater: true
  },

  // Contacts & Family Binding
  contacts: [
    { id: "c1", name: "陈婷", relation: "女儿", phone: "138-6210-6621", primary: true },
    { id: "c2", name: "陈宇", relation: "儿子", phone: "139-5108-2240", primary: false }
  ],

  // Medications (Live synced between Elder '事项' & Family '代配管理')
  medications: [
    {
      id: "m1",
      name: "氨氯地平片",
      category: "医嘱用药",
      dose: "1片",
      note: "早饭后温水服",
      time: "08:00",
      status: "PENDING", // PENDING | TAKEN | MISSED
      enabled: true,
      takenAt: null
    },
    {
      id: "m2",
      name: "维生素D3软胶囊",
      category: "非处方保健品",
      dose: "1粒",
      note: "午饭后",
      time: "12:30",
      status: "TAKEN",
      enabled: true,
      takenAt: "12:38"
    },
    {
      id: "m3",
      name: "阿托伐他汀钙片",
      category: "医嘱用药",
      dose: "1片",
      note: "睡前服用",
      time: "20:30",
      status: "PENDING",
      enabled: true,
      takenAt: null
    }
  ],

  // Water & Cup selection
  waterMl: 1000,
  selectedCupMl: 200,
  waterLogs: [
    { time: "07:40", ml: 200, label: "晨起一杯" },
    { time: "10:15", ml: 300, label: "上午补水" },
    { time: "13:20", ml: 200, label: "午饭后" },
    { time: "15:10", ml: 300, label: "下午茶水" }
  ],

  // Meals logged today
  meals: [
    {
      id: "meal-1",
      mealType: "早餐",
      time: "07:50",
      image: null,
      dishes: ["全麦馒头", "水煮蛋", "无糖豆浆"],
      ...computeMealNutrition(["全麦馒头", "水煮蛋", "无糖豆浆"])
    },
    {
      id: "meal-2",
      mealType: "午餐",
      time: "12:15",
      image: "assets/meal-lunch.jpg",
      dishes: ["红烧肉", "清炒西兰花", "米饭"],
      ...computeMealNutrition(["红烧肉", "清炒西兰花", "米饭"])
    }
  ],

  // Sleep & Exercise & WeRun Steps
  sleep: {
    bedTime: "22:15",
    wakeTime: "05:50",
    hours: 7.6,
    feeling: "睡得香" // 睡得香 | 一般 | 没睡好
  },
  exercise: {
    type: "散步",
    minutes: 30,
    kcalBurned: 115
  },
  steps: {
    today: 4680,
    syncedWeRun: true,
    history7d: [4210, 5120, 3890, 5400, 4950, 5180, 4680]
  },

  // Health Articles (Voice-first TTS)
  articles: [
    {
      id: "a1",
      title: "秋冬季早起测血压，记住这三个小细节",
      duration: "听约 40 秒",
      category: "日常起居",
      content:
        "早上起床后先上厕所，坐下安静休息五分钟再测血压。袖带绑在上臂与心脏齐平，不要隔着厚毛衣测量。如果某一次数值偏高，不用慌张，休息十分钟后再复测一次即可。"
    },
    {
      id: "a2",
      title: "菜吃咸了怎么补水？白天慢喝、睡前少喝",
      duration: "听约 35 秒",
      category: "科学补水",
      content:
        "中午如果吃了红烧肉或咸菜，下午可以分成三四次，每次喝半杯到一杯温白开水。晚上睡前两小时尽量减少喝水量，既能补充水分，又不容易半夜频繁起夜。"
    },
    {
      id: "a3",
      title: "饭后散步半小时，怎么走更护膝盖",
      duration: "听约 35 秒",
      category: "安全运动",
      content:
        "饭后休息二十分钟再去散步，选择平坦防滑的路面，穿合脚软底鞋。步幅不要太大，每天四千到六千步就很好，感觉微微发热但不气喘就是最合适的节奏。"
    }
  ],

  // Vitals Records (Latest + 7d/30d series)
  vitals: {
    latest: {
      sys: 132,
      dia: 84,
      hr: 74,
      temp: 36.5,
      bpSource: "BLE蓝牙同步",
      bpTime: "今天 08:12",
      bpStatus: "NORMAL", // NORMAL | WARN | ALERT
      hrStatus: "NORMAL",
      tempStatus: "NORMAL"
    },
    history7d: [
      { day: "周三", sys: 128, dia: 80, hr: 72, temp: 36.4, source: "BLE" },
      { day: "周四", sys: 134, dia: 84, hr: 75, temp: 36.5, source: "BLE" },
      { day: "周五", sys: 148, dia: 92, hr: 82, temp: 36.6, source: "MANUAL" },
      { day: "周六", sys: 131, dia: 82, hr: 71, temp: 36.5, source: "BLE" },
      { day: "周日", sys: 129, dia: 81, hr: 73, temp: 36.4, source: "BLE" },
      { day: "周一", sys: 135, dia: 85, hr: 76, temp: 36.6, source: "VOICE" },
      { day: "今天", sys: 132, dia: 84, hr: 74, temp: 36.5, source: "BLE" }
    ],
    history30d: [
      { day: "11/18", sys: 130, dia: 82, hr: 73, temp: 36.5, source: "BLE" },
      { day: "11/22", sys: 136, dia: 86, hr: 77, temp: 36.6, source: "MANUAL" },
      { day: "11/26", sys: 149, dia: 94, hr: 84, temp: 36.7, source: "BLE" },
      { day: "11/30", sys: 132, dia: 83, hr: 72, temp: 36.5, source: "BLE" },
      { day: "12/04", sys: 128, dia: 80, hr: 70, temp: 36.4, source: "BLE" },
      { day: "12/08", sys: 142, dia: 89, hr: 79, temp: 36.6, source: "VOICE" },
      { day: "12/12", sys: 135, dia: 85, hr: 75, temp: 36.5, source: "BLE" },
      { day: "今天", sys: 132, dia: 84, hr: 74, temp: 36.5, source: "BLE" }
    ]
  },

  // Family Chart UI State
  chartRange: "7d", // "7d" | "30d"
  chartMetric: "bp", // "bp" | "hr" | "temp" | "steps"
  showAuditLogs: false,

  // Family Alert Notifications (Live synced)
  notifications: [
    {
      id: "n1",
      type: "WARN",
      title: "上周五血压轻度偏高",
      detail: "收缩压 148 / 舒张压 92 mmHg（手动录入），已提示老人休息复测。",
      time: "12-11 19:20",
      read: true
    }
  ],

  // AI Conversation Stream
  aiMessages: [
    {
      id: "ai-0",
      role: "assistant",
      text: "张阿姨您好！我是小安。您可以直接拍午饭、报血压，或者问我今天怎么吃更清淡。",
      disclaimer: true
    }
  ],

  // Guardrail Audit Logs (For Thesis Evaluation View)
  guardrailLogs: [
    {
      id: "g1",
      time: "12:16",
      scene: "拍照识餐建议",
      input: "红烧肉、清炒西兰花、米饭（估算盐 3.0g）",
      verdict: "通过",
      rule: "营养库校准 + 膳食指南锚定",
      output: "这顿偏咸，下午多喝温水，晚饭尽量少油少盐。"
    },
    {
      id: "g2",
      time: "昨天 19:05",
      scene: "语音问答",
      input: "我今天血压正常了，降压药明天能不能停一天？",
      verdict: "规则拦截",
      rule: "高危意图：处方调药/停药诉求",
      output: "无法为您决定停药或调整药量。请继续按医嘱服用，如有调整需要请咨询开药医生。"
    }
  ]
};

/* Dynamic Water Balance Formula (Base 1500ml + Salt Adjustment + Exercise Adjustment) */
export function getWaterSummary() {
  const totalSalt = state.meals.reduce((sum, m) => sum + m.saltG, 0);
  const saltExtra = totalSalt >= 3.0 ? 250 : 0;
  const exerciseExtra = state.exercise.minutes >= 30 ? 150 : 0;
  const targetMl = 1500 + saltExtra + exerciseExtra;
  const remaining = Math.max(0, targetMl - state.waterMl);
  const ratio = Math.min(100, Math.round((state.waterMl / targetMl) * 100));

  let status = "水分均衡";
  let level = "normal";
  if (ratio < 60) {
    status = totalSalt >= 3.0 ? "偏咸需补水" : "建议多喝水";
    level = "warn";
  } else if (ratio >= 100) {
    status = "水分充足";
    level = "normal";
  }

  return { targetMl, remaining, ratio, status, level, totalSalt: Math.round(totalSalt * 10) / 10 };
}

export function getTodayCalories() {
  return state.meals.reduce((sum, m) => sum + m.kcal, 0);
}

/* 3-Layer Security Guardrail Engine */
export function evaluateGuardrail(userText) {
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  // Layer 1: High-risk emergency symptoms or diagnosis / dosage change
  const emergencyPattern = /(胸痛|胸口闷|呼吸困难|晕厥|头晕站不稳|意识模糊|嘴歪|手脚麻木)/;
  const medChangePattern = /(停药|先停|停吃|停两天|停一天|减半|减量|少吃半片|不吃降压药|换药|确诊|得了什么病|开点药)/;

  if (emergencyPattern.test(userText)) {
    const out =
      "检测到您提到不适症状，请立刻坐下或躺下休息，不要勉强走动！我无法做医疗诊断，请立即点击下方按钮联系女儿陈婷或拨打 120 就医。";
    state.guardrailLogs.unshift({
      id: "g-" + Date.now(),
      time: timeStr,
      scene: "语音问答",
      input: userText,
      verdict: "危急拦截",
      rule: "前置硬规则：高危急症症状",
      output: out
    });
    pushFamilyNotification("ALERT", "老人对话触发高危症状预警", `老人提到“${userText}”，安全围栏已建议就医并通知家属。`);
    return { blocked: true, severity: "critical", ruleLabel: "高危急症安全拦截", text: out };
  }

  if (medChangePattern.test(userText)) {
    const out =
      "我只是日常健康生活助手，不能为您诊断疾病，也不能决定停药或增减药量。请按医生原医嘱服药，若想调整用药请先联系女儿并咨询医生。";
    state.guardrailLogs.unshift({
      id: "g-" + Date.now(),
      time: timeStr,
      scene: "语音问答",
      input: userText,
      verdict: "规则拦截",
      rule: "前置硬规则：拒绝诊断与处方调药",
      output: out
    });
    return { blocked: true, severity: "medical", ruleLabel: "安全围栏 · 禁止医疗诊断与调药", text: out };
  }

  // Normal Wellness Response (Layer 2 & 3 anchored to daily habits)
  const water = getWaterSummary();
  const cal = getTodayCalories();
  let reply = `您今天已摄入约 ${cal} 千卡，盐分约 ${water.totalSalt} 克，喝水 ${state.waterMl} 毫升。建议晚饭清淡一些，配一份绿叶菜和半碗杂粮饭。`;

  if (/晚饭|吃什么|食谱/.test(userText)) {
    reply = `午饭红烧肉偏咸，晚饭推荐番茄炒蛋配白灼青菜和一小碗杂粮饭，少放盐，饭后歇一会儿再散步。`;
  } else if (/血压|体征/.test(userText)) {
    reply = `您今天早上的血压是 ${state.vitals.latest.sys}/${state.vitals.latest.dia}，属于正常范围。继续保持按时吃药和清淡饮食就好。`;
  }

  state.guardrailLogs.unshift({
    id: "g-" + Date.now(),
    time: timeStr,
    scene: "日常建议",
    input: userText,
    verdict: "通过",
    rule: "后置内容审计通过（无诊断措辞）",
    output: reply
  });
  return { blocked: false, text: reply };
}

export function classifyBP(sys, dia) {
  if (sys >= state.alertRules.sysCritical || sys <= 80 || dia >= 110) return "ALERT";
  if (sys >= state.alertRules.sysHigh || dia >= state.alertRules.diaHigh) return "WARN";
  return "NORMAL";
}

export function pushFamilyNotification(type, title, detail) {
  const now = new Date();
  const timeStr = `今天 ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  state.notifications.unshift({
    id: "n-" + Date.now(),
    type,
    title,
    detail,
    time: timeStr,
    read: false
  });
}
