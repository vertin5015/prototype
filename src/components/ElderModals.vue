<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  COMMON_HOME_MEALS,
  FOOD_NUTRITION_REF,
  sleepDurationText,
  recordVital,
  analyzeMeal,
  toggleDishOnMeal,
  toggleSpeak,
  showToast,
  triggerSOSNow,
  cancelSOS,
  askAIWithGuardrail,
} from '../stores/healthStore'

const vitalMode = ref<'device' | 'manual' | 'voice'>('device')
const deviceStep = ref<'idle' | 'scanning' | 'done'>('idle')
const vSys = ref(134)
const vDia = ref(84)
const vHr = ref(74)
const vTemp = ref(36.5)

const quickMedName = ref('')
const manualStepsVal = ref(store.steps.today)

watch(
  () => store.activeModal,
  (m) => {
    if (m === 'vitals') {
      vitalMode.value = 'device'
      deviceStep.value = 'idle'
      vSys.value = store.vitals.latest.sys
      vDia.value = store.vitals.latest.dia
      vHr.value = store.vitals.latest.hr
      vTemp.value = store.vitals.latest.temp
    } else if (m === 'manualSteps') {
      manualStepsVal.value = store.steps.today
    }
  },
)

function closeModal() {
  store.activeModal = null
}

function runDeviceRead() {
  deviceStep.value = 'scanning'
  globalThis.setTimeout(() => {
    if (store.activeModal !== 'vitals') return
    deviceStep.value = 'done'
    vSys.value = 130
    vDia.value = 82
    vHr.value = 73
  }, 600)
}

function stepVital(field: 'sys' | 'dia' | 'hr' | 'temp', delta: number) {
  if (field === 'sys') vSys.value = Math.max(60, Math.min(260, vSys.value + delta))
  if (field === 'dia') vDia.value = Math.max(40, Math.min(150, vDia.value + delta))
  if (field === 'hr') vHr.value = Math.max(40, Math.min(180, vHr.value + delta))
  if (field === 'temp')
    vTemp.value = Math.max(34.0, Math.min(43.0, Number((vTemp.value + delta).toFixed(1))))
}

function saveVital(source: string) {
  recordVital(vSys.value, vDia.value, vHr.value, vTemp.value, source)
  closeModal()
}

function triggerVoiceVital() {
  closeModal()
  store.aiOpen = true
  askAIWithGuardrail('今天高压 135，低压 85，心率 72')
}

function handlePhotoUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const url = URL.createObjectURL(file)
  analyzeMeal(store.modalMealSlot, ['番茄炒蛋', '白灼青菜', '米饭'], url)
}

function quickAddElderMed() {
  const name = quickMedName.value.trim()
  if (!name) return
  store.medications.unshift({
    id: 'm-' + Date.now(),
    name,
    category: '保健品',
    dose: '1粒',
    note: '饭后温水服',
    frequency: '每天一次',
    times: ['09:00'],
    status: 'PENDING',
    enabled: true,
    takenAt: null,
  })
  quickMedName.value = ''
  showToast(`已添好：${name}`)
}

const currentArticle = computed(() =>
  store.articles.find((a) => a.id === store.modalArticleId),
)

const currentFixMeal = computed(() =>
  store.meals.find((m) => m.id === store.modalMealId),
)

const primaryContact = computed(
  () => store.contacts.find((c) => c.primary) ?? store.contacts[0],
)

const allDishNames = Object.keys(FOOD_NUTRITION_REF)
</script>

<template>
  <!-- Global SOS Overlay (3s anti-mistouch + Pulsing Ripple Calling + Hands-Free + Anti-Misclick Hangup) -->
  <Transition name="fade">
    <div
      v-if="store.sosOpen"
      class="absolute inset-0 z-50 flex flex-col items-center justify-between bg-[#A8271E] px-6 pb-8 pt-14 text-center text-white"
      role="alertdialog"
      aria-label="紧急求助"
    >
      <div>
        <div class="text-[17px] font-semibold text-white/85">紧急求助</div>
        <h2 class="mt-2 text-[26px] font-bold">
          {{
            store.sosCalling
              ? `正在呼叫 ${primaryContact?.relation}（${primaryContact?.name}）`
              : '即将自动呼叫家人'
          }}
        </h2>
      </div>

      <div class="flex flex-col items-center">
        <template v-if="store.sosCalling">
          <!-- Pulsing water ripple around phone icon -->
          <div class="relative flex h-44 w-44 items-center justify-center">
            <span class="sos-ripple absolute h-32 w-32 rounded-full border-2 border-white/60" />
            <span class="sos-ripple-delay absolute h-32 w-32 rounded-full border-2 border-white/45" />
            <div
              class="relative z-10 flex h-32 w-32 items-center justify-center rounded-full border-4 border-white/85 bg-white/18"
            >
              <Icon name="phone" :size="48" />
            </div>
          </div>

          <div class="tabular mt-2 text-[22px] font-bold">{{ primaryContact?.phone }}</div>
          <div class="mt-2 rounded-full bg-white/18 px-4 py-1.5 text-[16px] font-bold">
            已自动开启免提，直接说话就行
          </div>
          <div class="mt-2.5 text-[14.5px] text-white/85">
            ✓ 已把位置和最近血压发给 {{ store.contacts.length }} 位家人
          </div>
        </template>

        <template v-else>
          <div
            class="tabular flex h-36 w-36 items-center justify-center rounded-full border-4 border-white/85 bg-white/15 text-[62px] font-bold"
          >
            {{ store.sosCountdown }}
          </div>
          <div class="mt-4 text-[17px] text-white/90">如果不小心点错了，请点下面“取消”</div>
        </template>
      </div>

      <!-- Wide separation between primary 120 CTA and subdued hangup button -->
      <div class="flex w-full flex-col items-center">
        <template v-if="store.sosCalling">
          <button
            type="button"
            class="e-body min-h-[56px] w-full rounded-2xl bg-white font-bold text-[#A8271E] shadow-lg"
            @click="showToast('已拨打 120 急救电话')"
          >
            一键拨打 120 急救
          </button>
          <button
            type="button"
            class="mt-7 min-h-[42px] rounded-full border border-white/30 px-6 text-[15px] font-medium text-white/85 active:bg-white/15"
            @click="cancelSOS"
          >
            挂断电话
          </button>
        </template>

        <template v-else>
          <button
            type="button"
            class="e-body min-h-[54px] w-full rounded-2xl bg-white font-bold text-[#A8271E]"
            @click="triggerSOSNow"
          >
            立即呼叫 {{ primaryContact?.relation }}
          </button>
          <button
            type="button"
            class="e-body mt-3.5 min-h-[52px] w-full rounded-2xl bg-white/18 font-bold text-white"
            @click="cancelSOS"
          >
            取消求助
          </button>
        </template>
      </div>
    </div>
  </Transition>

  <!-- Standard Clean Bottom Modals -->
  <Transition name="fade">
    <div
      v-if="
        store.activeModal &&
        [
          'vitals',
          'meal',
          'dishFix',
          'sleep',
          'exercise',
          'medsAll',
          'article',
          'more',
          'cupSize',
          'manualSteps',
        ].includes(store.activeModal)
      "
      class="absolute inset-0 z-50 flex flex-col justify-end bg-ink/38 backdrop-blur-[2px]"
      @click.self="closeModal"
    >
      <Transition name="sheet" appear>
        <div
          class="no-scrollbar flex max-h-[86%] w-full flex-col gap-4 overflow-y-auto rounded-t-[28px] bg-surface px-5 pb-7 pt-5 shadow-2xl"
        >
          <!-- 1. 去量血压 (无 BLE/GATT 缩写) -->
          <template v-if="store.activeModal === 'vitals'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">去量血压</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>

            <div class="grid grid-cols-3 gap-1 rounded-xl bg-surface-soft p-1">
              <button
                v-for="tab in [
                  { id: 'device' as const, label: '连血压计' },
                  { id: 'manual' as const, label: '手动记' },
                  { id: 'voice' as const, label: '说出来' },
                ]"
                :key="tab.id"
                type="button"
                class="min-h-[42px] rounded-lg text-[15px] font-semibold transition-colors"
                :class="vitalMode === tab.id ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
                @click="vitalMode = tab.id"
              >
                {{ tab.label }}
              </button>
            </div>

            <template v-if="vitalMode === 'device'">
              <div class="flex flex-col gap-2.5 rounded-2xl bg-canvas p-4">
                <div class="flex items-center gap-2 text-[17px] font-bold text-ink">
                  <Icon name="heart" :size="20" />
                  <span>鱼跃家用血压计 · 已连好</span>
                </div>
                <div class="e-sub text-ink-sub">
                  <template v-if="deviceStep === 'idle'">
                    戴好袖带量完后，点下面按钮就能自动把数值传进来。
                  </template>
                  <template v-else-if="deviceStep === 'scanning'">
                    正在接收血压计的测量结果…
                  </template>
                  <template v-else>
                    已收到：<strong class="tabular text-ink"
                      >高压 {{ vSys }} / 低压 {{ vDia }}，心率 {{ vHr }}</strong
                    >
                  </template>
                </div>
              </div>

              <button
                v-if="deviceStep === 'done'"
                type="button"
                class="e-body min-h-[54px] w-full rounded-2xl bg-jade font-bold text-white"
                @click="saveVital('已连血压计')"
              >
                记到身体记录里
              </button>
              <button
                v-else
                type="button"
                class="e-body min-h-[54px] w-full rounded-2xl bg-jade font-bold text-white"
                @click="runDeviceRead"
              >
                读取血压计数值
              </button>
            </template>

            <template v-else-if="vitalMode === 'manual'">
              <div
                v-for="row in [
                  { label: '高压', val: vSys, field: 'sys' as const, delta: 2 },
                  { label: '低压', val: vDia, field: 'dia' as const, delta: 2 },
                  { label: '心率 (次/分)', val: vHr, field: 'hr' as const, delta: 2 },
                  { label: '体温 (℃)', val: vTemp.toFixed(1), field: 'temp' as const, delta: 0.1 },
                ]"
                :key="row.field"
                class="flex items-center justify-between rounded-2xl bg-canvas px-4 py-3"
              >
                <span class="e-sub font-bold text-ink">{{ row.label }}</span>
                <div class="flex items-center gap-3">
                  <button
                    type="button"
                    class="h-[46px] w-[46px] rounded-xl border border-ink/12 bg-white text-[22px] font-bold text-ink"
                    @click="stepVital(row.field, -row.delta)"
                  >
                    −
                  </button>
                  <span class="tabular min-w-[54px] text-center text-[22px] font-bold text-ink">{{
                    row.val
                  }}</span>
                  <button
                    type="button"
                    class="h-[46px] w-[46px] rounded-xl border border-ink/12 bg-white text-[22px] font-bold text-ink"
                    @click="stepVital(row.field, row.delta)"
                  >
                    +
                  </button>
                </div>
              </div>
              <button
                type="button"
                class="e-body min-h-[54px] w-full rounded-2xl bg-jade font-bold text-white"
                @click="saveVital('手动记录')"
              >
                保存本次记录
              </button>
            </template>

            <template v-else>
              <div class="rounded-2xl bg-canvas p-5 text-center">
                <div class="e-body font-bold text-ink">直接念出血压就行</div>
                <div class="e-sub mt-1.5 text-ink-sub">比如：“高压 135，低压 85，心率 72”</div>
              </div>
              <button
                type="button"
                class="e-body flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-jade font-bold text-white"
                @click="triggerVoiceVital"
              >
                <Icon name="mic" :size="20" />
                <span>按住报数</span>
              </button>
            </template>
          </template>

          <!-- 2. 拍一拍饭菜（拆开相机主按钮 + 相册小字链接 + 去掉“样例体验”） -->
          <template v-else-if="store.activeModal === 'meal'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">记一顿饭</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>

            <div class="grid grid-cols-4 gap-1 rounded-xl bg-surface-soft p-1">
              <button
                v-for="s in (['早餐', '午餐', '晚餐', '加餐'] as const)"
                :key="s"
                type="button"
                class="min-h-[40px] rounded-lg text-[15px] font-semibold"
                :class="store.modalMealSlot === s ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
                @click="store.modalMealSlot = s"
              >
                {{ s }}
              </button>
            </div>

            <label
              class="e-body flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-jade font-bold text-white shadow-[0_4px_12px_rgba(22,155,132,0.22)]"
            >
              <Icon name="camera" :size="22" />
              <span>拍一拍饭菜</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                class="hidden"
                @change="handlePhotoUpload"
              />
            </label>

            <label
              class="mx-auto cursor-pointer py-1 text-[15px] font-semibold text-jade underline underline-offset-4"
            >
              <span>从相册选照片</span>
              <input type="file" accept="image/*" class="hidden" @change="handlePhotoUpload" />
            </label>

            <div class="border-t border-ink/[0.07] pt-3">
              <div class="mb-2.5 text-[14.5px] font-semibold text-ink-sub">
                常吃家常菜，点一下快记
              </div>
              <div class="flex flex-col gap-2.5">
                <button
                  v-for="p in COMMON_HOME_MEALS"
                  :key="p.id"
                  type="button"
                  class="flex items-center gap-3 rounded-2xl border border-ink/8 bg-canvas p-2.5 text-left active:bg-surface-soft"
                  @click="analyzeMeal(store.modalMealSlot, p.dishes, p.image)"
                >
                  <img
                    :src="p.image"
                    :alt="p.label"
                    class="h-[64px] w-[84px] shrink-0 rounded-xl object-cover"
                  />
                  <div class="min-w-0 flex-1">
                    <div class="e-sub font-bold text-ink">{{ p.label }}</div>
                    <div class="mt-1 text-[13.5px] font-medium text-ink-sub">{{ p.sub }}</div>
                  </div>
                </button>
              </div>
            </div>
          </template>

          <!-- 3. 改杯量弹窗 -->
          <template v-else-if="store.activeModal === 'cupSize'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">选择常用水杯大小</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>
            <div class="flex flex-col gap-2.5">
              <button
                v-for="cup in [
                  { name: '小杯（半杯）', ml: 100 },
                  { name: '普通水杯（一杯）', ml: 200 },
                  { name: '大保温杯（大杯）', ml: 350 },
                ]"
                :key="cup.ml"
                type="button"
                class="flex min-h-[54px] items-center justify-between rounded-2xl border px-4 text-left font-bold transition-colors"
                :class="
                  store.selectedCupMl === cup.ml
                    ? 'border-jade bg-jade-soft text-jade'
                    : 'border-ink/10 bg-canvas text-ink'
                "
                @click="
                  () => {
                    store.selectedCupMl = cup.ml
                    closeModal()
                    showToast(`已改为：${cup.name}`)
                  }
                "
              >
                <span class="e-body">{{ cup.name }}</span>
                <span class="tabular text-[15px]">约 {{ cup.ml }}ml</span>
              </button>
            </div>
          </template>

          <!-- 4. 修正识别菜名 -->
          <template v-else-if="store.activeModal === 'dishFix' && currentFixMeal">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">修改这顿吃的菜</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>
            <div class="e-sub text-ink-sub">点选或取消菜品，系统会自动重新评价清淡程度：</div>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="dish in allDishNames"
                :key="dish"
                type="button"
                class="min-h-[44px] rounded-xl px-3.5 text-[15.5px] font-semibold transition-colors"
                :class="
                  currentFixMeal.dishes.includes(dish)
                    ? 'bg-jade text-white'
                    : 'bg-surface-soft text-ink'
                "
                @click="toggleDishOnMeal(currentFixMeal.id, dish)"
              >
                {{ currentFixMeal.dishes.includes(dish) ? '✓ ' : '' }}{{ dish }}
              </button>
            </div>
            <button
              type="button"
              class="e-body min-h-[52px] w-full rounded-2xl bg-jade font-bold text-white"
              @click="closeModal"
            >
              改好了（{{ currentFixMeal.saltLevel }} · 约 {{ currentFixMeal.kcal }} 千卡）
            </button>
          </template>

          <!-- 5. 昨晚睡眠（无小数点，15分钟步进） -->
          <template v-else-if="store.activeModal === 'sleep'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">昨晚睡得怎么样</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>

            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="feel in (['睡得香', '一般', '没睡好'] as const)"
                :key="feel"
                type="button"
                class="e-sub min-h-[50px] rounded-2xl font-bold transition-colors"
                :class="
                  store.sleep.feeling === feel
                    ? 'bg-jade text-white'
                    : 'bg-surface-soft text-ink'
                "
                @click="store.sleep.feeling = feel"
              >
                {{ feel }}
              </button>
            </div>

            <div class="flex items-center justify-between rounded-2xl bg-canvas px-4 py-3">
              <span class="e-sub font-bold text-ink">睡了多久</span>
              <div class="flex items-center gap-3">
                <button
                  type="button"
                  class="h-[46px] w-[46px] rounded-xl border border-ink/12 bg-white text-[22px] font-bold"
                  @click="store.sleep.totalMinutes = Math.max(180, store.sleep.totalMinutes - 15)"
                >
                  −
                </button>
                <span class="tabular min-w-[92px] text-center text-[20px] font-bold">{{
                  sleepDurationText
                }}</span>
                <button
                  type="button"
                  class="h-[46px] w-[46px] rounded-xl border border-ink/12 bg-white text-[22px] font-bold"
                  @click="store.sleep.totalMinutes = Math.min(720, store.sleep.totalMinutes + 15)"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              class="e-body min-h-[52px] w-full rounded-2xl bg-jade font-bold text-white"
              @click="
                () => {
                  closeModal()
                  showToast(`已记下睡眠：${sleepDurationText} · ${store.sleep.feeling}`)
                }
              "
            >
              保存睡眠
            </button>
          </template>

          <!-- 6. 今日活动 -->
          <template v-else-if="store.activeModal === 'exercise'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">记一笔今日活动</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <button
                v-for="t in (['散步', '太极', '广场舞', '八段锦'] as const)"
                :key="t"
                type="button"
                class="e-body min-h-[50px] rounded-2xl font-bold transition-colors"
                :class="
                  store.exercise.type === t ? 'bg-jade text-white' : 'bg-surface-soft text-ink'
                "
                @click="store.exercise.type = t"
              >
                {{ t }}
              </button>
            </div>

            <div class="grid grid-cols-4 gap-1 rounded-xl bg-surface-soft p-1">
              <button
                v-for="min in [15, 30, 45, 60]"
                :key="min"
                type="button"
                class="min-h-[44px] rounded-lg text-[15px] font-semibold"
                :class="
                  store.exercise.minutes === min ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'
                "
                @click="store.exercise.minutes = min"
              >
                {{ min }}分
              </button>
            </div>

            <button
              type="button"
              class="e-body min-h-[52px] w-full rounded-2xl bg-jade font-bold text-white"
              @click="
                () => {
                  closeModal()
                  showToast(`已记下：${store.exercise.type} ${store.exercise.minutes}分钟`)
                }
              "
            >
              保存活动
            </button>
          </template>

          <!-- 7. 今日全部用药 -->
          <template v-else-if="store.activeModal === 'medsAll'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">今天要吃的药</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>

            <div class="flex flex-col gap-2.5">
              <div
                v-for="med in store.medications.filter((m) => m.enabled)"
                :key="med.id"
                class="flex items-center justify-between gap-3 rounded-2xl bg-canvas p-3.5"
              >
                <div>
                  <div class="e-body font-bold text-ink">{{ med.name }}</div>
                  <div class="text-[14px] text-ink-sub">
                    {{ med.times.join(' / ') }} · {{ med.dose }} · {{ med.note }}
                  </div>
                </div>
                <button
                  v-if="med.status === 'TAKEN'"
                  type="button"
                  class="min-h-[42px] shrink-0 rounded-full border border-ink/10 bg-white px-3.5 text-[14.5px] font-semibold text-ink"
                  @click="med.status = 'PENDING'"
                >
                  已吃 · 撤回
                </button>
                <button
                  v-else
                  type="button"
                  class="min-h-[42px] shrink-0 rounded-xl bg-jade px-4 text-[15px] font-bold text-white"
                  @click="
                    () => {
                      med.status = 'TAKEN'
                      showToast(`已记下吃药：${med.name}`)
                    }
                  "
                >
                  已吃
                </button>
              </div>
            </div>

            <form class="flex gap-2 pt-1" @submit.prevent="quickAddElderMed">
              <input
                v-model="quickMedName"
                type="text"
                placeholder="添一个常用药或保健品…"
                class="min-h-[46px] min-w-0 flex-1 rounded-xl border border-ink/12 bg-canvas px-3.5 text-[15px]"
              />
              <button
                type="submit"
                class="min-h-[46px] shrink-0 rounded-xl bg-jade-soft px-4 text-[15px] font-bold text-jade"
              >
                添加
              </button>
            </form>

            <div class="text-[13.5px] leading-relaxed text-ink-faint">
              温馨提示：请按医生嘱咐或说明书服用，切勿自行增减药量。
            </div>
          </template>

          <!-- 8. 健康听一听全文 -->
          <template v-else-if="store.activeModal === 'article' && currentArticle">
            <div class="flex items-center justify-between">
              <h3 class="text-[18px] font-bold text-ink-sub">{{ currentArticle.category }}</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>
            <div class="e-title font-bold text-ink">{{ currentArticle.title }}</div>
            <div class="e-body leading-relaxed text-ink">{{ currentArticle.content }}</div>
            <button
              type="button"
              class="e-body flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-jade font-bold text-white"
              @click="
                toggleSpeak(
                  currentArticle.id,
                  `${currentArticle.title}。${currentArticle.content}`,
                )
              "
            >
              <Icon
                :name="store.speakingId === currentArticle.id ? 'pause' : 'play'"
                :size="18"
              />
              <span>{{ store.speakingId === currentArticle.id ? '暂停播放' : '读给我听' }}</span>
            </button>
          </template>

          <!-- 9. 手动记步 -->
          <template v-else-if="store.activeModal === 'manualSteps'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">手动补充今日步数</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>
            <div class="flex items-center justify-between rounded-2xl bg-canvas px-4 py-3">
              <span class="e-sub font-bold text-ink">今日步数</span>
              <div class="flex items-center gap-3">
                <button
                  type="button"
                  class="h-[46px] w-[46px] rounded-xl border border-ink/12 bg-white text-[20px] font-bold"
                  @click="manualStepsVal = Math.max(0, manualStepsVal - 500)"
                >
                  −
                </button>
                <span class="tabular min-w-[68px] text-center text-[22px] font-bold">{{
                  manualStepsVal
                }}</span>
                <button
                  type="button"
                  class="h-[46px] w-[46px] rounded-xl border border-ink/12 bg-white text-[20px] font-bold"
                  @click="manualStepsVal = Math.min(30000, manualStepsVal + 500)"
                >
                  +
                </button>
              </div>
            </div>
            <button
              type="button"
              class="e-body min-h-[52px] w-full rounded-2xl bg-jade font-bold text-white"
              @click="
                () => {
                  store.steps.today = manualStepsVal
                  store.steps.history7d[store.steps.history7d.length - 1] = manualStepsVal
                  closeModal()
                  showToast(`已记下今日步数：${manualStepsVal} 步`)
                }
              "
            >
              保存步数
            </button>
          </template>

          <!-- 10. 更多设置与亲情码 -->
          <template v-else-if="store.activeModal === 'more'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">设置与亲情绑定</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>

            <div class="flex flex-col gap-2">
              <span class="text-[14.5px] font-bold text-ink-sub">字体大小</span>
              <div class="grid grid-cols-2 gap-1 rounded-xl bg-surface-soft p-1">
                <button
                  type="button"
                  class="min-h-[44px] rounded-lg text-[15px] font-semibold"
                  :class="store.fontSize === 'standard' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
                  @click="
                    () => {
                      store.fontSize = 'standard'
                      showToast('已切换为标准大字')
                    }
                  "
                >
                  标准大字
                </button>
                <button
                  type="button"
                  class="min-h-[44px] rounded-lg text-[15px] font-semibold"
                  :class="store.fontSize === 'xl' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
                  @click="
                    () => {
                      store.fontSize = 'xl'
                      showToast('已切换为超大字模式')
                    }
                  "
                >
                  超大字
                </button>
              </div>
            </div>

            <div class="flex flex-col gap-2">
              <span class="text-[14.5px] font-bold text-ink-sub">语音语速</span>
              <div class="grid grid-cols-2 gap-1 rounded-xl bg-surface-soft p-1">
                <button
                  type="button"
                  class="min-h-[44px] rounded-lg text-[15px] font-semibold"
                  :class="store.ttsSpeed === 'slow' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
                  @click="store.ttsSpeed = 'slow'"
                >
                  慢一点（推荐）
                </button>
                <button
                  type="button"
                  class="min-h-[44px] rounded-lg text-[15px] font-semibold"
                  :class="store.ttsSpeed === 'normal' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
                  @click="store.ttsSpeed = 'normal'"
                >
                  正常语速
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between gap-4 rounded-2xl bg-canvas p-4">
              <div>
                <div class="text-[14px] text-ink-sub">让子女扫码或输入亲情码</div>
                <div class="tabular mt-1 text-[28px] font-bold tracking-[0.12em] text-jade">
                  {{ store.elders[0]?.code }}
                </div>
              </div>
              <svg width="64" height="64" viewBox="0 0 64 64" class="shrink-0 rounded-lg bg-white p-1.5 text-ink">
                <rect x="4" y="4" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="4" />
                <rect x="10" y="10" width="6" height="6" fill="currentColor" />
                <rect x="42" y="4" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="4" />
                <rect x="48" y="10" width="6" height="6" fill="currentColor" />
                <rect x="4" y="42" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="4" />
                <rect x="10" y="48" width="6" height="6" fill="currentColor" />
                <rect x="28" y="28" width="8" height="8" fill="currentColor" />
                <rect x="42" y="34" width="6" height="6" fill="currentColor" />
                <rect x="52" y="46" width="8" height="8" fill="currentColor" />
                <rect x="30" y="48" width="10" height="6" fill="currentColor" />
              </svg>
            </div>

            <button
              type="button"
              class="e-body min-h-[52px] w-full rounded-2xl border border-jade/20 bg-jade-soft font-bold text-jade"
              @click="
                () => {
                  closeModal()
                  store.role = 'FAMILY'
                }
              "
            >
              切换到子女视角
            </button>
          </template>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
