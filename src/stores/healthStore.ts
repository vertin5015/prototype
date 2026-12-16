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
  fromChild?: boolean
}

export interface QALogItem {
  id: string
  time: string
  question: string
  answer: string
  topic: '控盐饮食' | '用药疑问' | '血压波动' | '睡眠调理' | '日常起居'
  level: 'normal' | 'attention' | 'alert'
}

export type DeviceCategory = 'bp' | 'watch' | 'thermometer' | 'glucometer'

export interface HealthDevice {
  id: string
  name: string
  brand: string
  category: DeviceCategory
  categoryLabel: string
  metrics: string
  connected: boolean
  battery: number
  lastSync: string
  lastReading: string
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
    | 'auditLog'
    | 'qaLogs'
    | 'devices',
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

  // External Smart Health Devices (Watch, BP Monitor, Thermometer, Glucometer)
  devices: [
    {
      id: 'dev-bp-1',
      name: '鱼跃上臂血压计',
      brand: '鱼跃',
      category: 'bp',
      categoryLabel: '智能血压计',
      metrics: '高压 / 低压 / 心率',
      connected: true,
      battery: 86,
      lastSync: '今天 08:12',
      lastReading: '132/84 mmHg · 心率 74',
    },
    {
      id: 'dev-watch-1',
      name: '华为健康手表',
      brand: '华为',
      category: 'watch',
      categoryLabel: '智能手表',
      metrics: '心率 / 步数 / 睡眠',
      connected: true,
      battery: 72,
      lastSync: '10 分钟前',
      lastReading: '4,680 步 · 昨晚 7小时35分',
    },
    {
      id: 'dev-temp-1',
      name: '博朗耳温枪',
      brand: '博朗',
      category: 'thermometer',
      categoryLabel: '智能体温计',
      metrics: '体温',
      connected: false,
      battery: 94,
      lastSync: '昨天 20:15',
      lastReading: '36.5 ℃',
    },
  ] as HealthDevice[],

  nearbyDevices: [
    {
      id: 'dev-glu-1',
      name: '鱼跃蓝牙血糖仪',
      brand: '鱼跃',
      category: 'glucometer',
      categoryLabel: '智能血糖仪',
      metrics: '空腹 / 餐后血糖记录',
      connected: true,
      battery: 91,
      lastSync: '刚刚连接',
      lastReading: '空腹 5.8 mmol/L（日常参考）',
    },
    {
      id: 'dev-watch-2',
      name: '小米手环 9',
      brand: '小米',
      category: 'watch',
      categoryLabel: '智能手环',
      metrics: '心率 / 步数 / 睡眠',
      connected: true,
      battery: 88,
      lastSync: '刚刚连接',
      lastReading: '心率 73 次/分',
    },
  ] as HealthDevice[],

  // Elder <-> Xiao'an QA History Logs (Feeds Family Digest, Interest Mining & Alerts)
  qaLogs: [
    {
      id: 'qa-1',
      time: '今天 12:35',
      question: '中午红烧肉有点咸，晚饭吃什么好？',
      answer: '午饭偏咸，晚饭推荐番茄炒蛋配白灼青菜和一小碗杂粮饭，少放盐，下午记得多喝温水。',
      topic: '控盐饮食',
      level: 'normal',
    },
    {
      id: 'qa-2',
      time: '今天 09:10',
      question: '最近血压量着都挺正常，降压药能不能先少吃半片？',
      answer: '降压药不能自己停或少吃哦，先按医生原嘱咐服用，想调药让女儿陪着问医生。',
      topic: '用药疑问',
      level: 'attention',
    },
    {
      id: 'qa-3',
      time: '昨天 21:20',
      question: '晚上起夜两次睡不好，白天怎么喝水合适？',
      answer: '建议白天少量多次喝够温水，晚上睡前两小时尽量少喝水，能明显减少起夜。',
      topic: '睡眠调理',
      level: 'attention',
    },
    {
      id: 'qa-4',
      time: '昨天 11:45',
      question: '吃红烧肉和咸菜是不是容易让血压高？',
      answer: '盐分偏高的家常菜确实容易影响血压平稳，平时做菜少放酱油和盐会更安心。',
      topic: '控盐饮食',
      level: 'normal',
    },
  ] as QALogItem[],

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

export const connectedDevicesCount = computed(
  () => store.devices.filter((d) => d.connected).length,
)

/* Smart QA Digest: Summary + Mined Elder Interests + Health Attention Alerts */
export const qaDigest = computed(() => {
  const logs = store.qaLogs
  const total = logs.length
  const topicCounts: Record<string, number> = {}
  for (const item of logs) {
    topicCounts[item.topic] = (topicCounts[item.topic] ?? 0) + 1
  }
  const topTopics = Object.entries(topicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([topic, count]) => ({ topic, count }))

  const medQuestionCount = logs.filter((l) => l.topic === '用药疑问').length
  const alertCount = logs.filter((l) => l.level === 'alert').length
  const sleepCount = logs.filter((l) => l.topic === '睡眠调理').length

  const warnings: string[] = []
  if (alertCount > 0) {
    warnings.push(`对话中出现 ${alertCount} 次身体明显不适描述，建议立即电话确认。`)
  }
  if (medQuestionCount > 0) {
    warnings.push(`妈妈近期 ${medQuestionCount} 次问到降压药停药/减量，建议温馨叮嘱按医嘱服药。`)
  }
  if (sleepCount > 0) {
    warnings.push(`妈妈提到夜间起夜、睡不好，可留意睡前饮水和卧室起居。`)
  }

  const topNames = topTopics.slice(0, 2).map((t) => `「${t.topic}」`).join('和')
  const summary =
    total === 0
      ? '妈妈近期还没有和小安聊天。'
      : `近 2 天妈妈和小安聊了 ${total} 次，最关心${topNames || '日常饮食'}。${
          alertCount > 0 ? '其中有身体不适提醒，请优先关注。' : '整体状态较平稳。'
        }`

  return { total, topTopics, warnings, summary }
})

const TOPIC_ARTICLE_BANK: Record<string, { title: string; category: string; duration: string; content: string }> = {
  控盐饮食: {
    title: '家常菜怎么少放盐也香？试试葱姜蒜提味',
    category: '女儿推荐',
    duration: '约35秒',
    content:
      '炒菜快出锅时再放盐，表面有点咸味就能减少一半用盐量。平时多用葱姜蒜、西红柿、香菇提鲜，红烧菜少放老抽和豆瓣酱，既下饭又护血管。',
  },
  用药疑问: {
    title: '血压正常了，降压药为什么不能自己停？',
    category: '女儿推荐',
    duration: '约40秒',
    content:
      '血压测着正常，正是因为按时吃药稳住了它。如果突然自己停药或减半，过几天血压可能会反弹得更高。以后想调整药量，一定要带着记录去问医生。',
  },
  睡眠调理: {
    title: '减少半夜起夜，下午和晚上的喝水小窍门',
    category: '女儿推荐',
    duration: '约35秒',
    content:
      '白天把大半水喝够，晚饭后喝汤别太多，睡前两小时抿两口润润嗓子就好。睡前用温水泡泡脚十五分钟，夜里能睡得更沉更安稳。',
  },
  血压波动: {
    title: '换季早晚温差大，出门前多穿一件护住血压',
    category: '女儿推荐',
    duration: '约35秒',
    content:
      '早晚降温时血管容易收缩，晨起先在床上躺两分钟再慢慢起身，出门戴好围巾护住脖子，能帮血压保持平稳。',
  },
  日常起居: {
    title: '每天散步半小时，饭后怎么走最舒服',
    category: '女儿推荐',
    duration: '约35秒',
    content:
      '吃完饭歇二十分钟再去走，步子稳一点、背挺直，微微出汗不喘气就刚刚好。',
  },
}

export function pushTopicArticleToElder(topic: string) {
  const tpl = TOPIC_ARTICLE_BANK[topic] ?? TOPIC_ARTICLE_BANK['日常起居']!
  const exists = store.articles.some((a) => a.title === tpl.title)
  if (exists) {
    showToast(`已推过「${topic}」科普到妈妈的听一听`)
    return
  }
  store.articles.unshift({
    id: 'a-push-' + Date.now(),
    ...tpl,
    fromChild: true,
  })
  showToast(`已推一篇「${topic}」语音科普到妈妈手机`)
}

export function syncAllDevices() {
  const t = `今天 ${nowTimeStr()}`
  let synced = 0
  for (const dev of store.devices) {
    if (!dev.connected) continue
    synced += 1
    dev.lastSync = t
    if (dev.category === 'bp') {
      dev.lastReading = '130/82 mmHg · 心率 73'
      recordVital(130, 82, 73, store.vitals.latest.temp, '已连血压计')
    } else if (dev.category === 'watch') {
      store.steps.today = Math.min(9999, store.steps.today + 180)
      store.steps.history7d[store.steps.history7d.length - 1] = store.steps.today
      dev.lastReading = `${store.steps.today.toLocaleString()} 步 · 昨晚 ${formatMinutesToDuration(store.sleep.totalMinutes)}`
    } else if (dev.category === 'thermometer') {
      store.vitals.latest.temp = 36.5
      dev.lastReading = '36.5 ℃'
    }
  }
  if (synced === 0) {
    showToast('当前没有已连接的设备，请先开启或添加设备')
  } else {
    showToast(`已从 ${synced} 台智能设备同步最新健康数据`)
  }
}

export function pairNearbyDevice(deviceId: string) {
  const idx = store.nearbyDevices.findIndex((d) => d.id === deviceId)
  if (idx < 0) return
  const dev = store.nearbyDevices.splice(idx, 1)[0]!
  dev.connected = true
  dev.lastSync = `今天 ${nowTimeStr()}`
  store.devices.unshift(dev)
  showToast(`已配对并连接：${dev.name}`)
}

export function removeDevice(deviceId: string) {
  const idx = store.devices.findIndex((d) => d.id === deviceId)
  if (idx < 0) return
  const dev = store.devices.splice(idx, 1)[0]!
  store.nearbyDevices.push({ ...dev, connected: false })
  showToast(`已解绑设备：${dev.name}`)
}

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

function inferQATopic(text: string): QALogItem['topic'] {
  if (/(药|停药|减半|少吃半片|吃药|降压药)/.test(text)) return '用药疑问'
  if (/(咸|盐|晚饭|午饭|吃什么|食谱|清淡|红烧肉)/.test(text)) return '控盐饮食'
  if (/(睡|起夜|失眠|熬夜)/.test(text)) return '睡眠调理'
  if (/(血压|头晕|胸闷|胸痛|心率|高压|低压)/.test(text)) return '血压波动'
  return '日常起居'
}

export function askAIWithGuardrail(userText: string) {
  const clean = userText.trim()
  if (!clean) return
  const t = nowTimeStr()
  const topic = inferQATopic(clean)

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
    store.qaLogs.unshift({
      id: 'qa-' + Date.now(),
      time: `今天 ${t}`,
      question: clean,
      answer: `已识别并请老人核对血压（${sys}/${dia} mmHg，心率 ${hr}）。`,
      topic: '血压波动',
      level: classifyBP(sys, dia) === 'NORMAL' ? 'normal' : 'attention',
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
    store.qaLogs.unshift({
      id: 'qa-' + Date.now(),
      time: `今天 ${t}`,
      question: clean,
      answer: out,
      topic: '血压波动',
      level: 'alert',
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
    store.qaLogs.unshift({
      id: 'qa-' + Date.now(),
      time: `今天 ${t}`,
      question: clean,
      answer: out,
      topic: '用药疑问',
      level: 'attention',
    })
    pushFamilyNotification(
      'WARN',
      '妈妈刚问了调药/停药问题',
      `妈妈问小安：“${clean}”，小安已劝阻自行改量，建议您抽空关心确认。`,
    )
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
  } else if (/睡|起夜|失眠/.test(clean)) {
    reply = '如果夜里容易醒或起夜，建议睡前两小时少喝水，睡前用温水泡泡脚，卧室光线调柔和些会更容易入睡。'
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
  store.qaLogs.unshift({
    id: 'qa-' + Date.now(),
    time: `今天 ${t}`,
    question: clean,
    answer: reply,
    topic,
    level: topic === '睡眠调理' ? 'attention' : 'normal',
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
