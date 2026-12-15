<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  DEMO_MEAL_PRESETS,
  FOOD_NUTRITION_REF,
  recordVital,
  analyzeMeal,
  toggleDishOnMeal,
  toggleSpeak,
  showToast,
  triggerSOSNow,
  cancelSOS,
  askAIWithGuardrail,
} from '../stores/healthStore'

/* Local Modal Form States */
const vitalMode = ref<'ble' | 'manual' | 'voice'>('ble')
const bleStep = ref<'idle' | 'scanning' | 'done'>('idle')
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
      vitalMode.value = 'ble'
      bleStep.value = 'idle'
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

function runBleSim(isCritical: boolean) {
  bleStep.value = 'scanning'
  window.setTimeout(() => {
    if (store.activeModal !== 'vitals') return
    bleStep.value = 'done'
    vSys.value = isCritical ? 186 : 130
    vDia.value = isCritical ? 112 : 82
    vHr.value = isCritical ? 118 : 73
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
  const kb = Math.max(85, Math.min(240, Math.round(file.size / 1024 / 4)))
  analyzeMeal(
    store.modalMealSlot,
    ['番茄炒蛋', '白灼青菜', '米饭'],
    url,
    `端侧已压缩 1024px · ${kb}KB`,
  )
}

function quickAddElderMed() {
  const name = quickMedName.value.trim()
  if (!name) return
  store.medications.unshift({
    id: 'm-' + Date.now(),
    name,
    category: '非处方保健品',
    dose: '1粒',
    note: '饭后温水服',
    time: '09:00',
    status: 'PENDING',
    enabled: true,
    takenAt: null,
  })
  quickMedName.value = ''
  showToast(`已添加：${name}`)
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
  <!-- Global SOS Fullscreen Countdown / Calling Overlay -->
  <Transition name="fade">
    <div
      v-if="store.sosOpen"
      class="absolute inset-0 z-50 flex flex-col items-center justify-between bg-[#8F241B] px-6 pb-9 pt-16 text-center text-white"
      role="alertdialog"
      aria-label="紧急求助"
    >
      <div>
        <div class="text-[18px] font-semibold text-white/85">紧急求助已启动</div>
        <h2 class="mt-2 text-[26px] font-bold">
          {{
            store.sosCalling
              ? `正在呼叫 ${primaryContact?.relation}（${primaryContact?.name}）`
              : '即将自动呼叫紧急联系人'
          }}
        </h2>
      </div>

      <div>
        <template v-if="store.sosCalling">
          <div
            class="mx-auto flex h-36 w-36 items-center justify-center rounded-full border-4 border-white/80 bg-white/15"
          >
            <Icon name="phone" :size="52" />
          </div>
          <div class="tabular mt-5 text-[22px] font-bold">{{ primaryContact?.phone }}</div>
          <div class="mt-2 text-[15px] text-white/90">
            ✓ 已向 {{ store.contacts.length }} 位家属发送当前位置与最近血压记录
          </div>
        </template>
        <template v-else>
          <div
            class="tabular mx-auto flex h-36 w-36 items-center justify-center rounded-full border-4 border-white/80 bg-white/15 text-[62px] font-bold"
          >
            {{ store.sosCountdown }}
          </div>
          <div class="mt-4 text-[17px] text-white/90">如不小心误点，请立即点下方“取消求助”</div>
        </template>
      </div>

      <div class="flex w-full flex-col gap-3">
        <button
          v-if="store.sosCalling"
          type="button"
          class="e-body min-h-[54px] w-full rounded-2xl bg-white font-bold text-[#8F241B]"
          @click="showToast('已调起系统拨号：120 急救中心')"
        >
          一键拨打 120 急救
        </button>
        <button
          v-else
          type="button"
          class="e-body min-h-[54px] w-full rounded-2xl bg-white font-bold text-[#8F241B]"
          @click="triggerSOSNow"
        >
          立即呼叫 {{ primaryContact?.relation }}
        </button>
        <button
          type="button"
          class="e-body min-h-[52px] w-full rounded-2xl bg-white/18 font-bold text-white"
          @click="cancelSOS"
        >
          {{ store.sosCalling ? '挂断并返回' : '取消求助' }}
        </button>
      </div>
    </div>
  </Transition>

  <!-- Standard Clean Bottom Modal Sheets (Direct Vue Events — 100% Reliable Close & Actions) -->
  <Transition name="fade">
    <div
      v-if="
        store.activeModal &&
        ['vitals', 'meal', 'dishFix', 'sleep', 'exercise', 'medsAll', 'article', 'more', 'manualSteps'].includes(
          store.activeModal,
        )
      "
      class="absolute inset-0 z-50 flex flex-col justify-end bg-ink/42 backdrop-blur-[2px]"
      @click.self="closeModal"
    >
      <Transition name="sheet" appear>
        <div
          class="no-scrollbar flex max-h-[86%] w-full flex-col gap-4 overflow-y-auto rounded-t-[26px] bg-surface px-5 pb-7 pt-5 shadow-2xl"
        >
          <!-- 1. Vitals Modal (BLE / Manual / Voice) -->
          <template v-if="store.activeModal === 'vitals'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">测体征 / 记体征</h3>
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
                  { id: 'ble' as const, label: '蓝牙设备' },
                  { id: 'manual' as const, label: '手动录入' },
                  { id: 'voice' as const, label: '语音报数' },
                ]"
                :key="tab.id"
                type="button"
                class="min-h-[42px] rounded-lg text-[15px] font-semibold transition-colors"
                :class="
                  vitalMode === tab.id ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'
                "
                @click="vitalMode = tab.id"
              >
                {{ tab.label }}
              </button>
            </div>

            <!-- BLE Tab -->
            <template v-if="vitalMode === 'ble'">
              <div class="flex flex-col gap-3 rounded-2xl bg-canvas p-4">
                <div class="flex items-center gap-2 text-[17px] font-bold text-ink">
                  <Icon name="bluetooth" :size="19" class="text-jade" />
                  <span>鱼跃蓝牙血压计 BLE-BP02</span>
                </div>
                <div class="e-sub text-ink-sub">
                  <template v-if="bleStep === 'idle'">
                    已记住常用设备，支持标准 GATT 协议自动重连读取。
                  </template>
                  <template v-else-if="bleStep === 'scanning'">
                    正在连接蓝牙设备并读取测量数值…
                  </template>
                  <template v-else>
                    读取成功：<strong class="tabular text-ink"
                      >高压 {{ vSys }} / 低压 {{ vDia }} mmHg，心率 {{ vHr }}</strong
                    >
                  </template>
                </div>
              </div>

              <template v-if="bleStep === 'done'">
                <button
                  type="button"
                  class="e-body min-h-[54px] w-full rounded-2xl bg-jade font-bold text-white"
                  @click="saveVital('BLE蓝牙同步')"
                >
                  确认入库
                </button>
              </template>
              <template v-else>
                <button
                  type="button"
                  class="e-body min-h-[54px] w-full rounded-2xl bg-jade font-bold text-white"
                  @click="runBleSim(false)"
                >
                  一键蓝牙读取血压
                </button>
                <button
                  type="button"
                  class="e-sub min-h-[48px] w-full rounded-2xl border border-crimson/25 bg-crimson-soft font-bold text-crimson"
                  @click="runBleSim(true)"
                >
                  模拟危急值（186/112）测试报警
                </button>
              </template>
            </template>

            <!-- Manual Tab -->
            <template v-else-if="vitalMode === 'manual'">
              <div
                v-for="row in [
                  { label: '高压 (mmHg)', val: vSys, field: 'sys' as const, delta: 2 },
                  { label: '低压 (mmHg)', val: vDia, field: 'dia' as const, delta: 2 },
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
                @click="saveVital('手动录入')"
              >
                保存本次体征
              </button>
            </template>

            <!-- Voice Tab -->
            <template v-else>
              <div class="rounded-2xl bg-canvas p-5 text-center">
                <div class="e-body font-bold text-ink">直接说出您的体征数值</div>
                <div class="e-sub mt-1.5 text-ink-sub">例如：“今天高压 135，低压 85，心率 72”</div>
              </div>
              <button
                type="button"
                class="e-body flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-ai-ink font-bold text-white"
                @click="triggerVoiceVital"
              >
                <Icon name="mic" :size="20" />
                <span>模拟语音报数并核对</span>
              </button>
            </template>
          </template>

          <!-- 2. Meal Photo Modal -->
          <template v-else-if="store.activeModal === 'meal'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">拍照识餐</h3>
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

            <!-- Real Phone Camera / Photo Album Upload -->
            <label
              class="e-body flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-jade font-bold text-white"
            >
              <Icon name="camera" :size="20" />
              <span>打开相机 / 相册拍照识别</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                class="hidden"
                @change="handlePhotoUpload"
              />
            </label>

            <div class="text-[14px] font-semibold text-ink-sub">或点选实拍家常菜样例体验：</div>
            <div class="flex flex-col gap-3">
              <button
                v-for="p in DEMO_MEAL_PRESETS"
                :key="p.id"
                type="button"
                class="flex items-center gap-3 rounded-2xl border border-ink/8 bg-canvas p-2.5 text-left active:bg-surface-soft"
                @click="analyzeMeal(store.modalMealSlot, p.dishes, p.image)"
              >
                <img
                  :src="p.image"
                  :alt="p.label"
                  class="h-[68px] w-[88px] shrink-0 rounded-xl object-cover"
                />
                <div class="min-w-0 flex-1">
                  <div class="e-sub font-bold text-ink">{{ p.label }}</div>
                  <div class="mt-1 text-[13px] font-semibold text-jade">{{ p.tag }} · 点击识别</div>
                </div>
              </button>
            </div>
          </template>

          <!-- 3. Dish Manual Correction Modal -->
          <template v-else-if="store.activeModal === 'dishFix' && currentFixMeal">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">修正识别菜名</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>
            <div class="e-sub text-ink-sub">
              点选或取消菜品，系统按《中国食物成分表》实时重算热量与盐分：
            </div>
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
              完成修正（当前 {{ currentFixMeal.kcal }} 千卡）
            </button>
          </template>

          <!-- 4. Sleep Modal -->
          <template v-else-if="store.activeModal === 'sleep'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">昨晚睡眠记录</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>

            <div class="e-sub font-bold text-ink">昨晚睡得怎么样？</div>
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
              <span class="e-sub font-bold text-ink">睡眠时长 (小时)</span>
              <div class="flex items-center gap-3">
                <button
                  type="button"
                  class="h-[46px] w-[46px] rounded-xl border border-ink/12 bg-white text-[22px] font-bold"
                  @click="store.sleep.hours = Math.max(3, Number((store.sleep.hours - 0.5).toFixed(1)))"
                >
                  −
                </button>
                <span class="tabular min-w-[46px] text-center text-[22px] font-bold">{{
                  store.sleep.hours
                }}</span>
                <button
                  type="button"
                  class="h-[46px] w-[46px] rounded-xl border border-ink/12 bg-white text-[22px] font-bold"
                  @click="store.sleep.hours = Math.min(12, Number((store.sleep.hours + 0.5).toFixed(1)))"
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
                  showToast(`已记录睡眠：${store.sleep.hours}小时 · ${store.sleep.feeling}`)
                }
              "
            >
              保存睡眠记录
            </button>
          </template>

          <!-- 5. Exercise Modal -->
          <template v-else-if="store.activeModal === 'exercise'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">今日活动打卡</h3>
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
                  showToast(`已打卡：${store.exercise.type} ${store.exercise.minutes}分钟`)
                }
              "
            >
              完成打卡
            </button>
          </template>

          <!-- 6. All Medications List + Elder Simple Add -->
          <template v-else-if="store.activeModal === 'medsAll'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">今日用药清单</h3>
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
                    {{ med.time }} · {{ med.dose }} · {{ med.note }}
                  </div>
                </div>
                <button
                  v-if="med.status === 'TAKEN'"
                  type="button"
                  class="min-h-[42px] shrink-0 rounded-full border border-ink/10 bg-white px-3.5 text-[14.5px] font-semibold text-ink"
                  @click="med.status = 'PENDING'"
                >
                  已服 · 撤回
                </button>
                <button
                  v-else
                  type="button"
                  class="min-h-[42px] shrink-0 rounded-xl bg-jade px-4 text-[15px] font-bold text-white"
                  @click="
                    () => {
                      med.status = 'TAKEN'
                      showToast(`已记录服用：${med.name}`)
                    }
                  "
                >
                  打卡
                </button>
              </div>
            </div>

            <form class="flex gap-2 pt-1" @submit.prevent="quickAddElderMed">
              <input
                v-model="quickMedName"
                type="text"
                placeholder="简单添加常用药或保健品..."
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
              安全提示：请严格遵医嘱或说明书服用，切勿自行增减药量。完整用药计划可在子女端远程代配。
            </div>
          </template>

          <!-- 7. Health Article Full Reader -->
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
                :name="store.speakingId === currentArticle.id ? 'pause' : 'speaker'"
                :size="20"
              />
              <span>{{
                store.speakingId === currentArticle.id ? '暂停语音播报' : '语音播报全文'
              }}</span>
            </button>
          </template>

          <!-- 8. Manual Steps Fallback -->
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
                  showToast(`已更新今日步数：${manualStepsVal} 步`)
                }
              "
            >
              保存步数
            </button>
          </template>

          <!-- 9. Compact More / Settings / Family Binding Code -->
          <template v-else-if="store.activeModal === 'more'">
            <div class="flex items-center justify-between">
              <h3 class="text-[20px] font-bold text-ink">更多设置与亲情码</h3>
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
              <span class="text-[14.5px] font-bold text-ink-sub">老人端字号大小</span>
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
              <span class="text-[14.5px] font-bold text-ink-sub">语音播报语速</span>
              <div class="grid grid-cols-2 gap-1 rounded-xl bg-surface-soft p-1">
                <button
                  type="button"
                  class="min-h-[44px] rounded-lg text-[15px] font-semibold"
                  :class="store.ttsSpeed === 'slow' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
                  @click="store.ttsSpeed = 'slow'"
                >
                  慢速（推荐）
                </button>
                <button
                  type="button"
                  class="min-h-[44px] rounded-lg text-[15px] font-semibold"
                  :class="store.ttsSpeed === 'normal' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
                  @click="store.ttsSpeed = 'normal'"
                >
                  标准语速
                </button>
              </div>
            </div>

            <div class="flex items-center justify-between gap-4 rounded-2xl bg-canvas p-4">
              <div>
                <div class="text-[14px] text-ink-sub">子女扫码或输入亲情码绑定</div>
                <div class="tabular mt-1 text-[28px] font-bold tracking-[0.12em] text-jade">
                  {{ store.elders[0]?.code }}
                </div>
              </div>
              <!-- Clean Stylized QR Visual -->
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
              切换至子女端视图
            </button>
          </template>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
