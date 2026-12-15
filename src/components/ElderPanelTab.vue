<script setup lang="ts">
import { computed } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  todayCalories,
  waterSummary,
  toggleSpeak,
  type VitalLevel,
} from '../stores/healthStore'

const calPct = computed(() =>
  Math.min(100, Math.round((todayCalories.value / store.alertRules.calorieGoal) * 100)),
)
const calCircum = 2 * Math.PI * 46
const calOffset = computed(() => calCircum * (1 - calPct.value / 100))

const stepPct = computed(() =>
  Math.min(100, Math.round((store.steps.today / store.alertRules.stepGoal) * 100)),
)
const stepCircum = 2 * Math.PI * 32
const stepOffset = computed(() => stepCircum * (1 - stepPct.value / 100))

function statusMeta(level: VitalLevel) {
  if (level === 'ALERT') return { cls: 'text-crimson', icon: '!', label: '异常警示' }
  if (level === 'WARN') return { cls: 'text-ochre', icon: '▲', label: '偏高留意' }
  return { cls: 'text-jade', icon: '✓', label: '正常' }
}

const bpMeta = computed(() => statusMeta(store.vitals.latest.bpStatus))
const hrMeta = computed(() => statusMeta(store.vitals.latest.hrStatus))
const tempMeta = computed(() => statusMeta(store.vitals.latest.tempStatus))

const bpGaugeLeft = computed(() => {
  const sys = store.vitals.latest.sys
  return Math.max(8, Math.min(94, Math.round(((sys - 90) / 105) * 100)))
})

const highCount7d = computed(
  () => store.vitals.history7d.filter((d) => d.sys >= store.alertRules.sysHigh).length,
)

const trendSummary = computed(() =>
  highCount7d.value === 0
    ? '近 7 天血压全部平稳，继续保持。'
    : `近 7 天血压整体平稳，有 ${highCount7d.value} 次偏高。`,
)

const panelSpeech = computed(
  () =>
    `今日已摄入 ${todayCalories.value} 千卡，盐分 ${waterSummary.value.totalSalt} 克，${waterSummary.value.status}。最新血压 ${store.vitals.latest.sys} 舒张压 ${store.vitals.latest.dia}，${bpMeta.value.label}。${trendSummary.value}`,
)

const sparkPoints = computed(() =>
  store.vitals.history7d.map((d, i) => {
    const x = 18 + i * 48
    const y = 62 - Math.max(6, Math.min(54, ((d.sys - 110) / 80) * 52))
    return { x, y, day: d.day, high: d.sys >= store.alertRules.sysHigh }
  }),
)

const sparkPolyline = computed(() => sparkPoints.value.map((p) => `${p.x},${p.y}`).join(' '))
</script>

<template>
  <div class="flex flex-col gap-4">
    <!-- 1. MyFitnessPal 风格今日饮食与水分总览环 -->
    <section
      class="rounded-[22px] border border-ink/[0.06] bg-surface p-5 shadow-[0_1px_4px_rgba(22,35,31,0.03)]"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 class="e-body font-bold text-ink">今日饮食与水分</h2>
        <button
          type="button"
          class="inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-3.5 font-semibold transition-colors"
          :class="
            store.speakingId === 'panel' ? 'bg-jade text-white' : 'bg-jade-soft text-jade'
          "
          @click="toggleSpeak('panel', panelSpeech)"
        >
          <Icon :name="store.speakingId === 'panel' ? 'pause' : 'speaker'" :size="17" />
          <span class="e-sub">{{ store.speakingId === 'panel' ? '暂停' : '听总结' }}</span>
        </button>
      </div>

      <div class="mt-4 flex items-center gap-5">
        <div class="relative h-[112px] w-[112px] shrink-0">
          <svg width="112" height="112" viewBox="0 0 112 112">
            <circle cx="56" cy="56" r="46" fill="none" stroke="#ecf4f1" stroke-width="10" />
            <circle
              cx="56"
              cy="56"
              r="46"
              fill="none"
              stroke="#1f5e4d"
              stroke-width="10"
              stroke-linecap="round"
              :stroke-dasharray="calCircum"
              :stroke-dashoffset="calOffset"
              transform="rotate(-90 56 56)"
            />
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span class="tabular text-[23px] font-bold leading-none text-ink">{{
              todayCalories
            }}</span>
            <span class="mt-1 text-[13px] font-medium text-ink-sub">千卡</span>
          </div>
        </div>

        <div class="flex min-w-0 flex-1 flex-col gap-3">
          <div>
            <div class="text-[14px] text-ink-sub">今日盐分</div>
            <div
              class="e-body tabular mt-0.5 font-bold"
              :class="waterSummary.totalSalt >= 3 ? 'text-ochre' : 'text-jade'"
            >
              {{ waterSummary.totalSalt >= 3 ? '▲ 偏咸' : '✓ 适中' }}
              {{ waterSummary.totalSalt }}g
            </div>
          </div>
          <div>
            <div class="text-[14px] text-ink-sub">水分平衡</div>
            <div class="e-body tabular mt-0.5 font-bold text-water">
              {{ waterSummary.remaining > 0 ? `还差 ${waterSummary.remaining}ml` : '今日已达标' }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. 最新体征色带与蓝牙/手动测量 -->
    <section
      class="rounded-[22px] border border-ink/[0.06] bg-surface p-5 shadow-[0_1px_4px_rgba(22,35,31,0.03)]"
    >
      <div class="flex items-baseline justify-between gap-2">
        <h2 class="e-body flex items-center gap-2 font-bold text-ink">
          <Icon name="heart" :size="20" class="text-jade" />
          <span>最新体征</span>
        </h2>
        <span class="text-[13.5px] font-medium text-ink-sub">{{
          store.vitals.latest.bpSource
        }}</span>
      </div>

      <div class="mt-4">
        <div class="flex items-baseline justify-between gap-2">
          <span class="e-sub font-semibold text-ink-sub">血压</span>
          <span class="e-title tabular font-bold text-ink">
            {{ store.vitals.latest.sys }}/{{ store.vitals.latest.dia }}
            <span class="text-[14px] font-medium text-ink-sub">mmHg</span>
          </span>
        </div>

        <!-- 3-Zone High-Contrast Color Band (Refined Muted Semantic Stops) -->
        <div
          class="relative mt-2.5 h-2.5 w-full rounded-full"
          style="
            background: linear-gradient(
              90deg,
              #2a7d65 0%,
              #2a7d65 54%,
              #cf7b2a 54%,
              #cf7b2a 78%,
              #c2382b 78%,
              #c2382b 100%
            );
          "
        >
          <div
            class="absolute top-1/2 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px] border-ink bg-white shadow-sm"
            :style="{ left: bpGaugeLeft + '%' }"
          />
        </div>

        <div class="mt-2 flex items-center justify-between text-[14px]">
          <span class="font-bold" :class="bpMeta.cls">{{ bpMeta.icon }} {{ bpMeta.label }}</span>
          <span class="text-ink-faint">{{ store.vitals.latest.bpTime }}</span>
        </div>
      </div>

      <div class="mt-4 border-t border-ink/[0.07] pt-3.5">
        <div class="flex items-baseline justify-between gap-2">
          <span class="e-sub font-semibold text-ink-sub">心率 · 体温</span>
          <span class="e-body tabular font-bold text-ink">
            {{ store.vitals.latest.hr }}<span class="text-[13.5px] font-medium text-ink-sub">次/分</span>
            · {{ store.vitals.latest.temp }}<span class="text-[13.5px] font-medium text-ink-sub">℃</span>
          </span>
        </div>
        <div class="mt-1.5 flex items-center justify-between text-[14px] font-semibold">
          <span :class="hrMeta.cls">{{ hrMeta.icon }} 心率{{ hrMeta.label }}</span>
          <span :class="tempMeta.cls">{{ tempMeta.icon }} 体温{{ tempMeta.label }}</span>
        </div>
      </div>

      <button
        type="button"
        class="e-body mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-jade/18 bg-jade-soft font-bold text-jade transition-colors active:bg-jade/15"
        @click="store.activeModal = 'vitals'"
      >
        <Icon name="bluetooth" :size="19" />
        <span>测一测 / 记体征</span>
      </button>
    </section>

    <!-- 3. 今日步数与 7 天大字结论 -->
    <section
      class="rounded-[22px] border border-ink/[0.06] bg-surface p-5 shadow-[0_1px_4px_rgba(22,35,31,0.03)]"
    >
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="e-body flex items-center gap-2 font-bold text-ink">
            <Icon name="walk" :size="20" class="text-jade" />
            <span>今日步数</span>
          </h2>
          <div class="e-title tabular mt-1.5 font-bold text-ink">
            {{ store.steps.today.toLocaleString() }}
            <span class="text-[14px] font-medium text-ink-sub"
              >/ {{ store.alertRules.stepGoal.toLocaleString() }}</span
            >
          </div>
          <div class="mt-1 flex items-center gap-3 text-[13.5px] text-ink-sub">
            <span>微信运动已同步</span>
            <button
              type="button"
              class="font-semibold text-jade underline underline-offset-2"
              @click="store.activeModal = 'manualSteps'"
            >
              手动补录
            </button>
          </div>
        </div>

        <div class="relative h-[78px] w-[78px] shrink-0">
          <svg width="78" height="78" viewBox="0 0 78 78">
            <circle cx="39" cy="39" r="32" fill="none" stroke="#ecf4f1" stroke-width="8" />
            <circle
              cx="39"
              cy="39"
              r="32"
              fill="none"
              stroke="#1f5e4d"
              stroke-width="8"
              stroke-linecap="round"
              :stroke-dasharray="stepCircum"
              :stroke-dashoffset="stepOffset"
              transform="rotate(-90 39 39)"
            />
          </svg>
          <div class="absolute inset-0 flex items-center justify-center">
            <span class="tabular text-[15px] font-bold text-jade">{{ stepPct }}%</span>
          </div>
        </div>
      </div>

      <div class="mt-4 border-t border-ink/[0.07] pt-4">
        <div class="e-body font-bold text-ink">{{ trendSummary }}</div>
        <svg class="mt-2.5 h-[76px] w-full" viewBox="0 0 326 76" preserveAspectRatio="none">
          <rect x="8" y="30" width="310" height="28" rx="6" fill="#ecf4f1" />
          <polyline
            fill="none"
            stroke="#1f5e4d"
            stroke-width="2.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            :points="sparkPolyline"
          />
          <template v-for="p in sparkPoints" :key="p.day">
            <circle
              :cx="p.x"
              :cy="p.y"
              :r="p.high ? 5.5 : 4"
              :fill="p.high ? '#b45a1a' : '#1f5e4d'"
              stroke="#ffffff"
              stroke-width="2"
            />
            <text :x="p.x" y="74" text-anchor="middle" font-size="11" fill="#4d5e58">
              {{ p.day }}
            </text>
          </template>
        </svg>
        <div class="mt-1 text-[13.5px] text-ink-faint">
          更详细的 30 天多曲线已同步至子女端
        </div>
      </div>
    </section>
  </div>
</template>
