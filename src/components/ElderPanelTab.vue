<script setup lang="ts">
import { computed } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  todayCalories,
  waterSummary,
  connectedDevicesCount,
  syncAllDevices,
  toggleSpeak,
  type VitalLevel,
} from '../stores/healthStore'

const waterRingCircum = 2 * Math.PI * 44
const waterRingOffset = computed(
  () => waterRingCircum * (1 - waterSummary.value.ratio / 100),
)

const stepPct = computed(() =>
  Math.min(100, Math.round((store.steps.today / store.alertRules.stepGoal) * 100)),
)
const stepCircum = 2 * Math.PI * 32
const stepOffset = computed(() => stepCircum * (1 - stepPct.value / 100))

function statusMeta(level: VitalLevel) {
  if (level === 'ALERT') return { cls: 'text-crimson', icon: '!', label: '偏高警示' }
  if (level === 'WARN') return { cls: 'text-ochre', icon: '▲', label: '有点偏高' }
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
    ? '近 7 天血压一直很稳，继续保持。'
    : `近 7 天血压整体平稳，有 ${highCount7d.value} 次偏高。`,
)

const panelSpeech = computed(
  () =>
    `${waterSummary.value.dietHeadline}。今天喝了 ${waterSummary.value.cupsDrunk} 杯水，目标 ${waterSummary.value.targetCups} 杯。最近一次高压 ${store.vitals.latest.sys}、低压 ${store.vitals.latest.dia}，${bpMeta.value.label}。${trendSummary.value}`,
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
    <!-- 1. 吃喝总结卡（生活结论优先，热量/克数退为次要信息） -->
    <section
      class="rounded-[24px] border border-ink/[0.06] bg-surface p-5 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 class="e-body font-bold text-ink">今日吃喝情况</h2>
        <button
          type="button"
          class="inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-3.5 font-semibold transition-colors"
          :class="
            store.speakingId === 'panel' ? 'bg-jade text-white' : 'bg-jade-soft text-jade'
          "
          @click="toggleSpeak('panel', panelSpeech)"
        >
          <Icon :name="store.speakingId === 'panel' ? 'pause' : 'speaker'" :size="17" />
          <span class="e-sub">{{ store.speakingId === 'panel' ? '暂停' : '读给我听' }}</span>
        </button>
      </div>

      <!-- Plain-spoken headline first -->
      <div
        class="e-title mt-3 font-bold"
        :class="waterSummary.totalSalt >= 3 ? 'text-ochre' : 'text-jade'"
      >
        {{ waterSummary.dietHeadline }}
      </div>

      <div class="mt-4 flex items-center gap-5">
        <div class="relative h-[106px] w-[106px] shrink-0">
          <svg width="106" height="106" viewBox="0 0 106 106">
            <circle cx="53" cy="53" r="44" fill="none" stroke="#e6f5fa" stroke-width="10" />
            <circle
              cx="53"
              cy="53"
              r="44"
              fill="none"
              stroke="#2794b8"
              stroke-width="10"
              stroke-linecap="round"
              :stroke-dasharray="waterRingCircum"
              :stroke-dashoffset="waterRingOffset"
              transform="rotate(-90 53 53)"
            />
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span class="tabular text-[22px] font-bold leading-none text-ink"
              >{{ waterSummary.cupsDrunk }}<span class="text-[14px] text-ink-sub">/{{ waterSummary.targetCups }}</span></span
            >
            <span class="mt-1 text-[13px] font-medium text-ink-sub">杯水</span>
          </div>
        </div>

        <div class="flex min-w-0 flex-1 flex-col gap-2.5">
          <div>
            <div class="text-[14px] text-ink-sub">喝水提醒</div>
            <div class="e-body mt-0.5 font-bold text-ink">
              {{
                waterSummary.remainingCups > 0
                  ? `再喝 ${waterSummary.remainingCups} 杯就够了`
                  : '今天喝水已达标'
              }}
            </div>
          </div>
          <div class="tabular text-[13.5px] text-ink-faint">
            参考估算：约 {{ todayCalories }} 千卡 · 盐约 {{ waterSummary.totalSalt }}g
          </div>
        </div>
      </div>
    </section>

    <!-- 2. 血压与心率（已连血压计，去“BLE”与“体征”） -->
    <section
      class="rounded-[24px] border border-ink/[0.06] bg-surface p-5 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 class="e-body flex items-center gap-2 font-bold text-ink">
          <Icon name="heart" :size="23" />
          <span>血压与心率</span>
        </h2>
        <button
          type="button"
          class="rounded-full bg-jade-soft px-3 py-1 text-[13px] font-bold text-jade active:bg-jade/15"
          @click="store.activeModal = 'devices'"
        >
          已连 {{ connectedDevicesCount }} 台设备 ›
        </button>
      </div>

      <div class="mt-4">
        <div class="flex items-baseline justify-between gap-2">
          <span class="e-sub font-semibold text-ink-sub">高压 / 低压</span>
          <span class="e-title tabular font-bold text-ink">
            {{ store.vitals.latest.sys }}/{{ store.vitals.latest.dia }}
          </span>
        </div>

        <div
          class="relative mt-2.5 h-3 w-full rounded-full"
          style="
            background: linear-gradient(
              90deg,
              #169b84 0%,
              #169b84 54%,
              #e2832c 54%,
              #e2832c 78%,
              #d63b2f 78%,
              #d63b2f 100%
            );
          "
        >
          <div
            class="absolute top-1/2 h-[20px] w-[20px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px] border-ink bg-white shadow-sm"
            :style="{ left: bpGaugeLeft + '%' }"
          />
        </div>

        <div class="mt-2 flex items-center justify-between text-[14.5px]">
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

      <div class="mt-4 flex gap-2.5">
        <button
          type="button"
          class="e-body flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border border-jade/20 bg-jade-soft font-bold text-jade transition-colors active:bg-jade/15"
          @click="store.activeModal = 'vitals'"
        >
          <Icon name="heart" :size="20" />
          <span>去量血压</span>
        </button>
        <button
          type="button"
          class="e-sub flex min-h-[52px] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-surface-soft px-4 font-bold text-ink active:bg-ink/10"
          @click="syncAllDevices"
        >
          <Icon name="watch" :size="20" />
          <span>同步设备</span>
        </button>
      </div>
    </section>

    <!-- 3. 今日步数与近7天趋势结论 -->
    <section
      class="rounded-[24px] border border-ink/[0.06] bg-surface p-5 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
    >
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="e-body flex items-center gap-2 font-bold text-ink">
            <Icon name="walk" :size="23" />
            <span>今日走路</span>
          </h2>
          <div class="e-title tabular mt-1.5 font-bold text-ink">
            {{ store.steps.today.toLocaleString() }}
            <span class="text-[14px] font-medium text-ink-sub"
              >/ {{ store.alertRules.stepGoal.toLocaleString() }} 步</span
            >
          </div>
          <div class="mt-1 flex items-center gap-3 text-[13.5px] text-ink-sub">
            <span>微信步数已同步</span>
            <button
              type="button"
              class="font-semibold text-jade underline underline-offset-2"
              @click="store.activeModal = 'manualSteps'"
            >
              手动记步
            </button>
          </div>
        </div>

        <div class="relative h-[78px] w-[78px] shrink-0">
          <svg width="78" height="78" viewBox="0 0 78 78">
            <circle cx="39" cy="39" r="32" fill="none" stroke="#e6f6f2" stroke-width="8" />
            <circle
              cx="39"
              cy="39"
              r="32"
              fill="none"
              stroke="#169b84"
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
          <rect x="8" y="30" width="310" height="28" rx="6" fill="#e6f6f2" />
          <polyline
            fill="none"
            stroke="#169b84"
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
              :fill="p.high ? '#d46515' : '#169b84'"
              stroke="#ffffff"
              stroke-width="2"
            />
            <text :x="p.x" y="74" text-anchor="middle" font-size="11" fill="#5c564e">
              {{ p.day }}
            </text>
          </template>
        </svg>
        <div class="mt-1 text-[13.5px] text-ink-faint">
          近一个月详细变化已同步给女儿查看
        </div>
      </div>
    </section>
  </div>
</template>
