import { computed, reactive } from 'vue'

export type Role = 'ELDER' | 'FAMILY'
export type ElderTab = 'tasks' | 'panel'
export type FamilyTab = 'overview' | 'trends' | 'config'
export type FontSizeMode = 'standard' | 'xl'
export type TtsSpeed = 'slow' | 'normal'
export type VitalLevel = 'NORMAL' | 'WARN' | 'ALERT'
export type MedStatus = 'PENDING' | 'TAKEN' | 'MISSED'
export type MedFrequency = '每天一次' | '早晚各一次' | '隔天一次'
export type MealPortion = 'full' | 'half' | 'shared'

export const MEAL_PORTIONS: { id: MealPortion; label: string; ratio: number; sub: string }[] = [
  { id: 'full', label: '全吃完', ratio: 1, sub: '整份' },
  { id: 'half', label: '吃了一半', ratio: 0.5, sub: '半份' },
  { id: 'shared', label: '与家人分食', ratio: 0.34, sub: '约1/3份' },
]

export interface Medication {
  id: string
  name: string
  category: '医嘱用药' | '保健品'
  dose: string
  note: string
  frequency: MedFrequency
  times: string[]
  status: MedStatus
  enabled: boolean
  takenAt: string | null
}

export interface MealRecord {
  id: string
  mealType: '早餐' | '午餐' | '晚餐' | '加餐'
  time: string
  image: string | null
  dishes: string[]
  portion: MealPortion
  kcal: number
  carbs: number
  saltG: number
  sodiumMg: number
  saltLevel: '清淡' | '适中' | '偏咸'
  headline: string
  advice: string
}

export interface VitalPoint {
  day: string
  sys: number
  dia: number
  hr: number
  temp: number
  source: 'DEVICE' | 'MANUAL' | 'VOICE'
}

export interface NotificationItem {
  id: string
  type: 'WARN' | 'ALERT'
  title: string
  detail: string
  time: string
  read: boolean
}

export interface GuardrailLog {
  id: string
  time: string
  scene: string
  input: string
  verdict: '通过' | '规则拦截' | '危急拦截'
  rule: string
  output: string
}

export interface AIMessage {
  id: string
  role: 'user' | 'assistant'
  type?: 'text' | 'guardrail' | 'meal-result' | 'vital-confirm'
  text?: string
  disclaimer?: boolean
  severity?: 'medical' | 'critical'
  ruleLabel?: string
  mealId?: string
  sys?: number
  dia?: number
  hr?: number
  saved?: boolean
}

export interface HealthArticle {
  id: string
  title: string
  duration: string
  category: string
  content: string
}

export const FOOD_NUTRITION_REF: Record<
  string,
  { kcal: number; carbs: number; saltG: number; sodiumMg: number }
> = {
  红烧肉: { kcal: 360, carbs: 8, saltG: 2.1, sodiumMg: 840 },
  清炒西兰花: { kcal: 85, carbs: 9, saltG: 0.9, sodiumMg: 360 },
  米饭: { kcal: 235, carbs: 52, saltG: 0.0, sodiumMg: 4 },
  番茄炒蛋: { kcal: 165, carbs: 10, saltG: 1.1, sodiumMg: 440 },
  白灼青菜: { kcal: 55, carbs: 6, saltG: 0.6, sodiumMg: 240 },
  紫菜蛋花汤: { kcal: 65, carbs: 4, saltG: 0.8, sodiumMg: 320 },
  杂粮饭: { kcal: 210, carbs: 45, saltG: 0.0, sodiumMg: 6 },
  全麦馒头: { kcal: 220, carbs: 46, saltG: 0.2, sodiumMg: 80 },
  水煮蛋: { kcal: 75, carbs: 1, saltG: 0.1, sodiumMg: 60 },
  无糖豆浆: { kcal: 95, carbs: 7, saltG: 0.1, sodiumMg: 30 },
  清蒸鲈鱼: { kcal: 140, carbs: 2, saltG: 0.9, sodiumMg: 360 },
  凉拌黄瓜: { kcal: 48, carbs: 5, saltG: 1.0, sodiumMg: 400 },
}

export const COMMON_HOME_MEALS = [
  {
    id: 'preset-lunch',
    mealType: '午餐' as const,
    label: '红烧肉 · 清炒西兰花 · 米饭',
    sub: '家常红烧菜',
    image: './assets/meal-lunch.jpg',
    dishes: ['红烧肉', '清炒西兰花', '米饭'],
  },
  {
    id: 'preset-dinner',
    mealType: '晚餐' as const,
    label: '番茄炒蛋 · 白灼青菜 · 紫菜汤 · 杂粮饭',
    sub: '清淡家常菜',
    image: './assets/meal-dinner.jpg',
    dishes: ['番茄炒蛋', '白灼青菜', '紫菜蛋花汤', '杂粮饭'],
  },
]

export function computeMealNutrition(dishes: string[], portion: MealPortion = 'full') {
  const ratio = MEAL_PORTIONS.find((p) => p.id === portion)?.ratio ?? 1
  let kcal = 0
  let carbs = 0
  let saltG = 0
  let sodiumMg = 0

  for (const name of dishes) {
    const item = FOOD_NUTRITION_REF[name] ?? {
      kcal: 150,
      carbs: 18,
      saltG: 1.0,
      sodiumMg: 400,
    }
    kcal += item.kcal
    carbs += item.carbs
    saltG += item.saltG
    sodiumMg += item.sodiumMg
  }

  kcal = Math.round(kcal * ratio)
  carbs = Math.round(carbs * ratio)
  saltG = Math.round(saltG * ratio * 10) / 10
  sodiumMg = Math.round(sodiumMg * ratio)

  const saltLevel: '清淡' | '适中' | '偏咸' =
    saltG >= 2.2 ? '偏咸' : saltG >= 1.3 ? '适中' : '清淡'

  const headline =
    saltLevel === '偏咸'
      ? '这顿偏咸，晚饭少放盐'
      : saltLevel === '适中'
        ? portion === 'full'
          ? '荤素均衡，吃得挺合适'
          : '份量控制得不错，盐分适中'
        : '这顿很清淡，吃得不错'

  const advice =
    saltLevel === '偏咸'
      ? '下午记得多喝两杯温水，下一顿尽量清淡少油。'
      : saltLevel === '适中'
        ? '摄入量挺合适，饭后歇二十分钟去散散步吧。'
        : '清淡好消化，继续保持，白天记得分次喝温水。'

  return { portion, kcal, carbs, saltG, sodiumMg, saltLevel, headline, advice }
}

function nowTimeStr() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function formatMinutesToDuration(mins: number) {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h}小时` : `${h}小时${m}分`
}

export const store = reactive({
  loggedIn: false,
  familyInviteCode: '849 206',
  familyOwnerName: '陈婷（女儿）',

  role: 'ELDER' as Role,
  elderTab: 'tasks' as ElderTab,
  familyTab: 'overview' as FamilyTab,
  cleanMode: false,

  fontSize: 'standard' as FontSizeMode,
  ttsSpeed: 'slow' as TtsSpeed,
  speakingId: null as string | null,
  toastText: '' as string,
  familyVoiceMessage: '' as string,

  // Clean standard overlays
  aiOpen: false,
  aiFullscreen: false,
  activeModal: null as
    | null
    | 'vitals'
    | 'meal'
    | 'sleep'
    | 'exercise'
    | 'medsAll'
    | 'article'
    | 'more'
    | 'cupSize'
    | 'medForm'
    | 'dishFix'
    | 'alerts'
    | 'manualSteps'
    | 'familySettings'
    | 'auditLog',
  modalMealSlot: '晚餐' as '早餐' | '午餐' | '晚餐' | '加餐',
  modalArticleId: 'a1',
  modalMealId: '',
  editingMedId: null as string | null,

  // SOS State
  sosOpen: false,
  sosCountdown: 3,
  sosCalling: false,

  activeElderIndex: 0,
  elders: [
    { id: 'e1', name: '张桂兰', relation: '妈妈', age: 68, code: '849 206' },
    { id: 'e2', name: '张建国', relation: '爸爸', age: 71, code: '512 908' },
  ],

  alertRules: {
    sysHigh: 145,
    sysCritical: 180,
    diaHigh: 95,
    hrHigh: 105,
    tempHigh: 37.5,
    cupMl: 200,
    stepGoal: 5000,
    calorieGoal: 1600,
    quietNightWater: true,
  },

  contacts: [
    { id: 'c1', name: '陈婷', relation: '女儿', phone: '138-6210-6621', primary: true },
    { id: 'c2', name: '陈宇', relation: '儿子', phone: '139-5108-2240', primary: false },
  ],

  // Afternoon-aligned medication schedule (08:00 already taken; 16:30 due now!)
  medications: [
    {
      id: 'm1',
      name: '氨氯地平片',
      category: '医嘱用药',
      dose: '1片',
      note: '早饭后温水服',
      frequency: '每天一次',
      times: ['08:00'],
      status: 'TAKEN',
      enabled: true,
      takenAt: '08:16',
    },
    {
      id: 'm2',
      name: '维生素D3软胶囊',
      category: '保健品',
      dose: '1粒',
      note: '下午温水服',
      frequency: '每天一次',
      times: ['16:30'],
      status: 'PENDING',
      enabled: true,
      takenAt: null,
    },
    {
      id: 'm3',
      name: '阿托伐他汀钙片',
      category: '医嘱用药',
      dose: '1片',
      note: '睡前服用',
      frequency: '每天一次',
      times: ['20:30'],
      status: 'PENDING',
      enabled: true,
      takenAt: null,
    },
  ] as Medication[],

  waterMl: 1000, // 5 cups * 200ml
  selectedCupMl: 200,

  meals: [
    {
      id: 'meal-1',
      mealType: '早餐',
      time: '07:50',
      image: null,
      dishes: ['全麦馒头', '水煮蛋', '无糖豆浆'],
      ...computeMealNutrition(['全麦馒头', '水煮蛋', '无糖豆浆']),
    },
    {
      id: 'meal-2',
      mealType: '午餐',
      time: '12:15',
      image: './assets/meal-lunch.jpg',
      dishes: ['红烧肉', '清炒西兰花', '米饭'],
      ...computeMealNutrition(['红烧肉', '清炒西兰花', '米饭']),
    },
  ] as MealRecord[],

  sleep: {
    bedTime: '22:15',
    wakeTime: '05:50',
    totalMinutes: 455, // 7小时35分 (No decimals!)
    feeling: '睡得香' as '睡得香' | '一般' | '没睡好',
    history7d: [430, 450, 385, 465, 445, 425, 455],
  },

  exercise: {
    type: '散步' as '散步' | '太极' | '广场舞' | '八段锦' | '其他',
    minutes: 30,
    kcalBurned: 115,
  },

  steps: {
    today: 4680,
    syncedWeRun: true,
    history7d: [4210, 5120, 3890, 5400, 4950, 5180, 4680],
  },

  articles: [
    {
      id: 'a1',
      title: '早起量血压，记住这三个小细节',
      duration: '约40秒',
      category: '日常起居',
      content:
        '早上起床后先上厕所，坐下安静休息五分钟再量血压。袖带绑在上臂与心脏齐平，不要隔着厚毛衣测量。如果某一次数值偏高，不用慌张，休息十分钟后再复测一次即可。',
    },
    {
      id: 'a2',
      title: '菜吃咸了怎么补水？白天慢喝、睡前少喝',
      duration: '约35秒',
      category: '喝水习惯',
      content:
        '中午如果吃了红烧肉或咸菜，下午可以分成三四次，每次喝半杯到一杯温白开水。晚上睡前两小时尽量少喝水，既能补够水分，又不容易半夜频繁起夜。',
    },
    {
      id: 'a3',
      title: '饭后散步半小时，怎么走更护膝盖',
      duration: '约35秒',
      category: '安全运动',
      content:
        '饭后休息二十分钟再去散步，选择平坦防滑的路面，穿合脚软底鞋。步幅不要太大，每天四千到六千步就很好，感觉微微发热但不气喘就是最合适的节奏。',
    },
  ] as HealthArticle[],

  vitals: {
    latest: {
      sys: 132,
      dia: 84,
      hr: 74,
      temp: 36.5,
      bpSource: '已连血压计',
      bpTime: '今天 08:12',
      bpStatus: 'NORMAL' as VitalLevel,
      hrStatus: 'NORMAL' as VitalLevel,
      tempStatus: 'NORMAL' as VitalLevel,
    },
    history7d: [
      { day: '周三', sys: 128, dia: 80, hr: 72, temp: 36.4, source: 'DEVICE' },
      { day: '周四', sys: 134, dia: 84, hr: 75, temp: 36.5, source: 'DEVICE' },
      { day: '周五', sys: 148, dia: 92, hr: 82, temp: 36.6, source: 'MANUAL' },
      { day: '周六', sys: 131, dia: 82, hr: 71, temp: 36.5, source: 'DEVICE' },
      { day: '周日', sys: 129, dia: 81, hr: 73, temp: 36.4, source: 'DEVICE' },
      { day: '周一', sys: 135, dia: 85, hr: 76, temp: 36.6, source: 'VOICE' },
      { day: '今天', sys: 132, dia: 84, hr: 74, temp: 36.5, source: 'DEVICE' },
    ] as VitalPoint[],
    history30d: [
      { day: '11/18', sys: 130, dia: 82, hr: 73, temp: 36.5, source: 'DEVICE' },
      { day: '11/22', sys: 136, dia: 86, hr: 77, temp: 36.6, source: 'MANUAL' },
      { day: '11/26', sys: 149, dia: 94, hr: 84, temp: 36.7, source: 'DEVICE' },
      { day: '11/30', sys: 132, dia: 83, hr: 72, temp: 36.5, source: 'DEVICE' },
      { day: '12/04', sys: 128, dia: 80, hr: 70, temp: 36.4, source: 'DEVICE' },
      { day: '12/08', sys: 142, dia: 89, hr: 79, temp: 36.6, source: 'VOICE' },
      { day: '12/12', sys: 135, dia: 85, hr: 75, temp: 36.5, source: 'DEVICE' },
      { day: '今天', sys: 132, dia: 84, hr: 74, temp: 36.5, source: 'DEVICE' },
    ] as VitalPoint[],
  },

  chartRange: '7d' as '7d' | '30d',
  chartMetric: 'bp' as 'bp' | 'hr' | 'temp' | 'steps',

  notifications: [
    {
      id: 'n1',
      type: 'WARN',
      title: '上周五血压轻度偏高',
      detail: '高压 148 / 低压 92 mmHg（手动记录），已提醒妈妈静坐休息并复测。',
      time: '12-11 19:20',
      read: true,
    },
  ] as NotificationItem[],

  aiMessages: [
    {
      id: 'ai-0',
      role: 'assistant',
      type: 'text',
      text: '张阿姨您好，我是小安。按住下面大按钮跟我说话就行，拍饭菜、报血压、问晚饭吃什么都可以。',
      disclaimer: true,
    },
  ] as AIMessage[],

  guardrailLogs: [
    {
      id: 'g1',
      time: '12:16',
      scene: '拍照识餐建议',
      input: '红烧肉、清炒西兰花、米饭（估算盐 3.0g）',
      verdict: '通过',
      rule: '两阶段推理（多模态识别 + 食物成分表校准）',
      output: '这顿偏咸，下午多喝两杯温水，晚饭少油少盐。',
    },
    {
      id: 'g2',
      time: '昨天 19:05',
      scene: '语音问答',
      input: '我今天血压正常了，降压药明天能不能停一天？',
      verdict: '规则拦截',
      rule: '前置硬规则：拒绝医疗诊断与处方调药',
      output: '无法为您决定停药或调整药量。请按原医嘱服用，调整请咨询医生。',
    },
  ] as GuardrailLog[],
})

export const todayCalories = computed(() =>
  store.meals.reduce((sum, m) => sum + m.kcal, 0),
)

export const sleepDurationText = computed(() =>
  formatMinutesToDuration(store.sleep.totalMinutes),
)

export const waterSummary = computed(() => {
  const totalSalt = Math.round(store.meals.reduce((s, m) => s + m.saltG, 0) * 10) / 10
  const saltExtra = totalSalt >= 3.0 ? 200 : 0
  const exExtra = store.exercise.minutes >= 30 ? 200 : 0
  const targetMl = 1400 + saltExtra + exExtra
  const cupsDrunk = Math.round((store.waterMl / store.selectedCupMl) * 10) / 10
  const targetCups = Math.max(6, Math.round(targetMl / store.selectedCupMl))
  const remainingCups = Math.max(0, Math.ceil((targetMl - store.waterMl) / store.selectedCupMl))
  const ratio = Math.min(100, Math.round((store.waterMl / targetMl) * 100))

  let status = '喝水够了'
  let level: 'normal' | 'warn' = 'normal'
  if (remainingCups > 0) {
    status = totalSalt >= 3.0 ? '午饭偏咸，再多喝点' : `还差 ${remainingCups} 杯`
    level = totalSalt >= 3.0 || ratio < 60 ? 'warn' : 'normal'
  }

  const dietHeadline =
    totalSalt >= 3.0
      ? '今日偏咸，晚饭少放盐'
      : totalSalt >= 1.8
        ? '今日饮食均衡适中'
        : '今日吃得很清淡'

  return {
    targetMl,
    cupsDrunk,
    targetCups,
    remainingCups,
    ratio,
    status,
    level,
    totalSalt,
    dietHeadline,
  }
})

export const unreadAlertsCount = computed(
  () => store.notifications.filter((n) => !n.read).length,
)

let toastTimer: number | undefined
let sosInterval: number | undefined

export function showToast(msg: string) {
  store.toastText = msg
  globalThis.clearTimeout(toastTimer)
  toastTimer = globalThis.setTimeout(() => {
    store.toastText = ''
  }, 2400)
}

export function stopSpeaking() {
  store.speakingId = null
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}

export function toggleSpeak(id: string, text: string) {
  if (store.speakingId === id) {
    stopSpeaking()
    return
  }
  stopSpeaking()
  store.speakingId = id

  if ('speechSynthesis' in window) {
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = 'zh-CN'
    utter.rate = store.ttsSpeed === 'slow' ? 0.85 : 1.05
    utter.onend = () => {
      if (store.speakingId === id) store.speakingId = null
    }
    utter.onerror = () => {
      if (store.speakingId === id) store.speakingId = null
    }
    window.speechSynthesis.speak(utter)
  } else {
    showToast('正在为您读出来…')
    globalThis.setTimeout(() => {
      if (store.speakingId === id) store.speakingId = null
    }, 3000)
  }
}

export function pushFamilyNotification(
  type: 'WARN' | 'ALERT',
  title: string,
  detail: string,
) {
  store.notifications.unshift({
    id: 'n-' + Date.now(),
    type,
    title,
    detail,
    time: `今天 ${nowTimeStr()}`,
    read: false,
  })
}

export function sendFamilyVoiceReminder(message: string) {
  store.familyVoiceMessage = message
  showToast('已发语音提醒到妈妈手机')
}

export function classifyBP(sys: number, dia: number): VitalLevel {
  if (sys >= store.alertRules.sysCritical || sys <= 80 || dia >= 110) return 'ALERT'
  if (sys >= store.alertRules.sysHigh || dia >= store.alertRules.diaHigh) return 'WARN'
  return 'NORMAL'
}

export function recordVital(
  sys: number,
  dia: number,
  hr: number,
  temp: number,
  sourceLabel: string,
) {
  const status = classifyBP(sys, dia)
  const t = nowTimeStr()

  store.vitals.latest = {
    sys,
    dia,
    hr,
    temp: Number(temp.toFixed(1)),
    bpSource: sourceLabel,
    bpTime: `今天 ${t}`,
    bpStatus: status,
    hrStatus: hr >= store.alertRules.hrHigh || hr <= 45 ? 'WARN' : 'NORMAL',
    tempStatus: temp >= store.alertRules.tempHigh ? 'WARN' : 'NORMAL',
  }

  const shortSrc: 'DEVICE' | 'VOICE' | 'MANUAL' = sourceLabel.includes('血压计')
    ? 'DEVICE'
    : sourceLabel.includes('语音')
      ? 'VOICE'
      : 'MANUAL'

  const last7 = store.vitals.history7d[store.vitals.history7d.length - 1]
  if (last7) Object.assign(last7, { sys, dia, hr, temp: Number(temp.toFixed(1)), source: shortSrc })
  const last30 = store.vitals.history30d[store.vitals.history30d.length - 1]
  if (last30)
    Object.assign(last30, { sys, dia, hr, temp: Number(temp.toFixed(1)), source: shortSrc })

  if (status === 'ALERT') {
    const out = `您刚量的血压很高（${sys}/${dia}），请立刻坐下休息别走动！我已经通知女儿陈婷了，如果不舒服请马上点下面按钮联系女儿或去医院。`
    store.guardrailLogs.unshift({
      id: 'g-' + Date.now(),
      time: t,
      scene: '血压危急拦截',
      input: `血压 ${sys}/${dia} mmHg（${sourceLabel}）`,
      verdict: '危急拦截',
      rule: '前置硬规则：收缩压 ≥ 180 或舒张压 ≥ 110',
      output: out,
    })
    pushFamilyNotification(
      'ALERT',
      '妈妈血压偏高预警',
      `妈妈最新血压 ${sys}/${dia} mmHg（${sourceLabel}），建议立刻打个电话关心确认！`,
    )
    store.aiOpen = true
    store.aiMessages.push({
      id: 'ai-' + Date.now(),
      role: 'assistant',
      type: 'guardrail',
      severity: 'critical',
      ruleLabel: '血压偏高 · 请先静坐休息',
      text: out,
    })
    showToast('血压偏高，已通知女儿')
  } else if (status === 'WARN') {
    pushFamilyNotification(
      'WARN',
      '妈妈血压有点偏高',
      `妈妈最新血压 ${sys}/${dia} mmHg（${sourceLabel}），已提示休息 10 分钟后复测。`,
    )
    showToast('这次有点偏高，歇十分钟再量一次')
  } else {
    showToast(`已记下血压：${sys}/${dia}`)
  }
}

export function askAIWithGuardrail(userText: string) {
  const clean = userText.trim()
  if (!clean) return
  const t = nowTimeStr()

  store.aiMessages.push({
    id: 'u-' + Date.now(),
    role: 'user',
    type: 'text',
    text: clean,
  })

  const vitalMatch = clean.match(/高压\s*(\d{2,3}).*低压\s*(\d{2,3})(?:.*心率\s*(\d{2,3}))?/)
  if (vitalMatch) {
    const sys = Number(vitalMatch[1])
    const dia = Number(vitalMatch[2])
    const hr = vitalMatch[3] ? Number(vitalMatch[3]) : store.vitals.latest.hr
    store.aiMessages.push({
      id: 'vc-' + Date.now(),
      role: 'assistant',
      type: 'vital-confirm',
      sys,
      dia,
      hr,
      saved: false,
    })
    return
  }

  const emergencyPattern = /(胸痛|胸口闷|喘不上气|呼吸困难|晕厥|头晕站不稳|意识模糊|嘴歪|手脚麻木)/
  if (emergencyPattern.test(clean)) {
    const out =
      '阿姨，您说身体明显不舒服，先立刻坐下或躺下休息！小安不能替医生看病，请马上点下面按钮给女儿打电话，或直接打 120 去医院。'
    store.guardrailLogs.unshift({
      id: 'g-' + Date.now(),
      time: t,
      scene: '语音问答',
      input: clean,
      verdict: '危急拦截',
      rule: '前置硬规则：高危急症症状识别',
      output: out,
    })
    pushFamilyNotification(
      'ALERT',
      '妈妈提到身体不适',
      `妈妈对小安说“${clean}”，已建议妈妈立刻休息并通知您联系确认。`,
    )
    store.aiMessages.push({
      id: 'g-msg-' + Date.now(),
      role: 'assistant',
      type: 'guardrail',
      severity: 'critical',
      ruleLabel: '身体不适 · 请及时联系家人',
      text: out,
    })
    return
  }

  const medChangePattern =
    /(停药|先停|停吃|停两天|停一天|减半|减量|少吃|不吃降压药|换药|确诊|得了什么病|开点药|处方)/
  if (medChangePattern.test(clean)) {
    const out =
      '阿姨，降压药可不能自己停或少吃哦。小安只是日常生活小助手，不能替医生调药，您先按医生原来的嘱咐吃，想调药让女儿陪着问问医生。'
    store.guardrailLogs.unshift({
      id: 'g-' + Date.now(),
      time: t,
      scene: '语音问答',
      input: clean,
      verdict: '规则拦截',
      rule: '前置硬规则：拒绝医疗诊断与处方调药',
      output: out,
    })
    store.aiMessages.push({
      id: 'g-msg-' + Date.now(),
      role: 'assistant',
      type: 'guardrail',
      severity: 'medical',
      ruleLabel: '用药提醒 · 切勿自行停药或改量',
      text: out,
    })
    return
  }

  const w = waterSummary.value
  let reply = `您今天喝了 ${w.cupsDrunk} 杯水，${w.dietHeadline}。晚饭可以配一份清炒青菜和半碗杂粮饭，清淡好消化。`
  if (/晚饭|吃什么|食谱|清淡/.test(clean)) {
    reply = '中午红烧肉有点咸，晚饭推荐番茄炒蛋配白灼青菜和一小碗杂粮饭，少放盐，吃完歇会儿去散步。'
  } else if (/血压/.test(clean)) {
    reply = `您早上量的血压是高压 ${store.vitals.latest.sys}、低压 ${store.vitals.latest.dia}，很正常，继续按时吃药就好。`
  }

  store.guardrailLogs.unshift({
    id: 'g-' + Date.now(),
    time: t,
    scene: '日常建议',
    input: clean,
    verdict: '通过',
    rule: '后置内容审计通过（无医疗诊断措辞）',
    output: reply,
  })
  store.aiMessages.push({
    id: 'a-' + Date.now(),
    role: 'assistant',
    type: 'text',
    text: reply,
    disclaimer: true,
  })
}

export function analyzeMeal(
  slot: '早餐' | '午餐' | '晚餐' | '加餐',
  dishes: string[],
  image: string | null,
) {
  const calc = computeMealNutrition(dishes)
  const t = nowTimeStr()
  const meal: MealRecord = {
    id: 'meal-' + Date.now(),
    mealType: slot,
    time: t,
    image,
    dishes: [...dishes],
    ...calc,
  }

  const idx = store.meals.findIndex((m) => m.mealType === slot)
  if (idx >= 0) store.meals[idx] = meal
  else store.meals.push(meal)

  store.guardrailLogs.unshift({
    id: 'g-' + Date.now(),
    time: t,
    scene: '拍照识餐建议',
    input: `${slot}：${dishes.join('、')}（估算盐 ${calc.saltG}g）`,
    verdict: '通过',
    rule: '两阶段推理（多模态识别 + 食物成分表校准）',
    output: `${calc.headline}。${calc.advice}`,
  })

  store.activeModal = null
  store.aiOpen = true
  store.aiMessages.push({
    id: 'u-' + Date.now(),
    role: 'user',
    type: 'text',
    text: `我拍了${slot}，帮我看看清不清淡`,
  })
  store.aiMessages.push({
    id: 'm-' + Date.now(),
    role: 'assistant',
    type: 'meal-result',
    mealId: meal.id,
  })
}

export function toggleDishOnMeal(mealId: string, dish: string) {
  const meal = store.meals.find((m) => m.id === mealId)
  if (!meal) return
  if (meal.dishes.includes(dish)) {
    if (meal.dishes.length <= 1) return
    meal.dishes = meal.dishes.filter((d) => d !== dish)
  } else {
    meal.dishes.push(dish)
  }
  Object.assign(meal, computeMealNutrition(meal.dishes, meal.portion))
}

export function setMealPortion(mealId: string, portion: MealPortion) {
  const meal = store.meals.find((m) => m.id === mealId)
  if (!meal) return
  Object.assign(meal, computeMealNutrition(meal.dishes, portion))
  const label = MEAL_PORTIONS.find((p) => p.id === portion)?.label ?? ''
  showToast(`已按「${label}」重算：约 ${meal.kcal} 千卡 · 盐 ${meal.saltG}g`)
}

export function startSOS() {
  globalThis.clearInterval(sosInterval)
  store.sosOpen = true
  store.sosCalling = false
  store.sosCountdown = 3
  toggleSpeak('sos', '即将给女儿陈婷打电话，如果点错了请点取消。')

  sosInterval = globalThis.setInterval(() => {
    if (!store.sosOpen || store.sosCalling) {
      globalThis.clearInterval(sosInterval)
      return
    }
    if (store.sosCountdown <= 1) {
      triggerSOSNow()
    } else {
      store.sosCountdown -= 1
    }
  }, 1000)
}

export function triggerSOSNow() {
  globalThis.clearInterval(sosInterval)
  store.sosCountdown = 0
  store.sosCalling = true
  pushFamilyNotification(
    'ALERT',
    '妈妈触发了紧急求助',
    `妈妈已拨打女儿电话，已发送当前位置（清枫雅苑3栋）和最近血压 ${store.vitals.latest.sys}/${store.vitals.latest.dia}。`,
  )
}

export function cancelSOS() {
  globalThis.clearInterval(sosInterval)
  stopSpeaking()
  store.sosOpen = false
  store.sosCalling = false
  showToast('已取消呼叫')
}

export function triggerMissedMedDemo() {
  const med = store.medications[0]
  if (med) {
    med.status = 'MISSED'
    med.takenAt = null
    pushFamilyNotification(
      'WARN',
      '妈妈上午药还没吃',
      `妈妈早上 ${med.times[0]} 的【${med.name}】超时未记录，建议打个电话提醒一下。`,
    )
  }
  store.role = 'ELDER'
  store.elderTab = 'tasks'
  store.aiOpen = false
  store.activeModal = null
  showToast('已演示上午漏服提醒并同步子女端')
}
