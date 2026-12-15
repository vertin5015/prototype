<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  waterSummary,
  todayCalories,
  showToast,
} from '../stores/healthStore'

const bindCodeInput = ref('')

const activeElder = computed(() => store.elders[store.activeElderIndex] ?? store.elders[0])
const enabledMeds = computed(() => store.medications.filter((m) => m.enabled))
const takenCount = computed(() => enabledMeds.value.filter((m) => m.status === 'TAKEN').length)
const unreadAlerts = computed(() => store.notifications.filter((n) => !n.read))

const currentSeries = computed(() =>
  store.chartRange === '7d' ? store.vitals.history7d : store.vitals.history30d,
)

const chartConfig = computed(() => {
  const W = 320
  const H = 166
  const padL = 34
  const padR = 14
  const padT = 16
  const padB = 26
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const series = currentSeries.value
  const metric = store.chartMetric

  let minV = 60
  let maxV = 190
  let bandLow = 90
  let bandHigh = store.alertRules.sysHigh

  if (metric === 'hr') {
    minV = 50
    maxV = 120
    bandLow = 60
    bandHigh = 100
  } else if (metric === 'temp') {
    minV = 35.5
    maxV = 39.0
    bandLow = 36.0
    bandHigh = 37.3
  }

  const mapY = (v: number) => padT + plotH - ((v - minV) / (maxV - minV)) * plotH
  const stepX = plotW / Math.max(1, series.length - 1)

  const bandY1 = mapY(bandHigh)
  const bandY2 = mapY(bandLow)

  const primary = series.map((d, i) => {
    const val = metric === 'bp' ? d.sys : metric === 'hr' ? d.hr : d.temp
    const isAbn = val >= bandHigh || val <= bandLow
    return {
      x: padL + i * stepX,
      y: mapY(val),
      val,
      day: d.day,
      source: d.source,
      isAbn,
    }
  })

  const dia =
    metric === 'bp'
      ? series.map((d, i) => ({ x: padL + i * stepX, y: mapY(d.dia) }))
      : []

  return { W, H, padL, padR, padT, plotW, plotH, minV, maxV, bandY1, bandY2, primary, dia }
})

const blockedRate = computed(() => {
  const total = store.guardrailLogs.length
  if (!total) return '100%'
  const blocked = store.guardrailLogs.filter((g) => g.verdict !== '通过').length
  return `${blocked}/${total} 条已拦截`
})

function deleteMed(id: string) {
  store.medications = store.medications.filter((m) => m.id !== id)
  showToast('已删除该药品提醒（已同步老人端）')
}

function setPrimaryContact(id: string) {
  store.contacts.forEach((c) => {
    c.primary = c.id === id
  })
  showToast('已更新首选 SOS 紧急联系人')
}

function bindByCode() {
  const c = bindCodeInput.value.replace(/\s+/g, '')
  if (c.length < 6) {
    showToast('请输入 6 位亲情绑定码')
    return
  }
  bindCodeInput.value = ''
  showToast('亲情绑定成功，已同步长辈健康档案')
}
</script>

<template>
  <div class="flex flex-col gap-3.5">
    <!-- TAB 1: 监护概览 -->
    <template v-if="store.familyTab === 'overview'">
      <!-- Unread Alerts Banner -->
      <div
        v-for="alert in unreadAlerts.slice(0, 2)"
        :key="alert.id"
        class="flex flex-col gap-2 rounded-2xl border border-crimson/25 bg-crimson-soft p-4"
      >
        <div class="flex items-center justify-between gap-2 text-[15px] font-bold text-crimson">
          <span class="flex items-center gap-1.5">
            <Icon name="alert" :size="17" />
            <span>{{ alert.title }}</span>
          </span>
          <button
            type="button"
            class="min-h-[30px] rounded-lg bg-white/85 px-2.5 text-[12.5px] font-semibold text-ink"
            @click="alert.read = true"
          >
            标为已读
          </button>
        </div>
        <div class="text-[14px] leading-relaxed text-ink">{{ alert.detail }}</div>
        <div class="text-[12px] text-ink-sub">{{ alert.time }} · 微信服务通知已推送</div>
      </div>

      <!-- Today's 6-KPI Grid -->
      <section class="rounded-[20px] border border-ink/[0.06] bg-surface p-4 shadow-[0_1px_4px_rgba(22,35,31,0.03)]">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-[16px] font-bold text-ink">今日健康概览</h2>
          <button
            type="button"
            class="min-h-[34px] rounded-lg bg-surface-soft px-3 text-[13px] font-semibold text-ink"
            @click="store.role = 'ELDER'"
          >
            切回老人端
          </button>
        </div>

        <div class="mt-3 grid grid-cols-2 gap-2.5">
          <div class="rounded-2xl bg-canvas p-3">
            <div class="text-[12.5px] text-ink-sub">血压（{{ store.vitals.latest.bpSource }}）</div>
            <div class="tabular mt-1 text-[20px] font-bold text-ink">
              {{ store.vitals.latest.sys }}/{{ store.vitals.latest.dia }}
            </div>
            <div
              class="mt-0.5 text-[12.5px] font-semibold"
              :class="
                store.vitals.latest.bpStatus === 'ALERT'
                  ? 'text-crimson'
                  : store.vitals.latest.bpStatus === 'WARN'
                    ? 'text-ochre'
                    : 'text-jade'
              "
            >
              {{
                store.vitals.latest.bpStatus === 'ALERT'
                  ? '! 危急异常'
                  : store.vitals.latest.bpStatus === 'WARN'
                    ? '▲ 轻度偏高'
                    : '✓ 正常范围'
              }}
            </div>
          </div>

          <div class="rounded-2xl bg-canvas p-3">
            <div class="text-[12.5px] text-ink-sub">心率 / 体温</div>
            <div class="tabular mt-1 text-[20px] font-bold text-ink">
              {{ store.vitals.latest.hr }} / {{ store.vitals.latest.temp }}℃
            </div>
            <div class="mt-0.5 text-[12.5px] font-semibold text-jade">✓ 指标平稳</div>
          </div>

          <div class="rounded-2xl bg-canvas p-3">
            <div class="text-[12.5px] text-ink-sub">饮食热量与盐分</div>
            <div class="tabular mt-1 text-[20px] font-bold text-ink">{{ todayCalories }} 千卡</div>
            <div
              class="mt-0.5 text-[12.5px] font-semibold"
              :class="waterSummary.totalSalt >= 3 ? 'text-ochre' : 'text-jade'"
            >
              盐分约 {{ waterSummary.totalSalt }}g
            </div>
          </div>

          <div class="rounded-2xl bg-canvas p-3">
            <div class="text-[12.5px] text-ink-sub">饮水与水分平衡</div>
            <div class="tabular mt-1 text-[20px] font-bold text-ink">
              {{ store.waterMl }}/{{ waterSummary.targetMl }}ml
            </div>
            <div
              class="mt-0.5 text-[12.5px] font-semibold"
              :class="waterSummary.level === 'warn' ? 'text-ochre' : 'text-jade'"
            >
              {{ waterSummary.status }}
            </div>
          </div>

          <div class="rounded-2xl bg-canvas p-3">
            <div class="text-[12.5px] text-ink-sub">今日服药打卡</div>
            <div class="tabular mt-1 text-[20px] font-bold text-ink">
              {{ takenCount }} / {{ enabledMeds.length }} 次
            </div>
            <div
              class="mt-0.5 text-[12.5px] font-semibold"
              :class="takenCount < enabledMeds.length ? 'text-ochre' : 'text-jade'"
            >
              {{ takenCount === enabledMeds.length ? '✓ 全部已服' : `待服 ${enabledMeds.length - takenCount} 次` }}
            </div>
          </div>

          <div class="rounded-2xl bg-canvas p-3">
            <div class="text-[12.5px] text-ink-sub">昨晚睡眠 / 步数</div>
            <div class="tabular mt-1 text-[20px] font-bold text-ink">
              {{ store.sleep.hours }}h · {{ store.steps.today }}
            </div>
            <div class="mt-0.5 text-[12.5px] font-semibold text-jade">
              {{ store.sleep.feeling }} · {{ store.exercise.type }}{{ store.exercise.minutes }}分
            </div>
          </div>
        </div>
      </section>

      <!-- Meal Records Breakdown -->
      <section class="rounded-[20px] border border-ink/[0.06] bg-surface p-4 shadow-[0_1px_4px_rgba(22,35,31,0.03)]">
        <div class="flex items-center justify-between gap-2 pb-2">
          <h2 class="text-[16px] font-bold text-ink">今日三餐识别记录</h2>
          <span class="text-[12px] text-ink-faint">多模态 + 营养库校准</span>
        </div>

        <div class="divide-y divide-ink/[0.07]">
          <div
            v-for="m in store.meals"
            :key="m.id"
            class="flex gap-3 py-3 first:pt-1 last:pb-0"
          >
            <img
              v-if="m.image"
              :src="m.image"
              :alt="m.mealType"
              class="h-[58px] w-[74px] shrink-0 rounded-xl object-cover"
            />
            <div
              v-else
              class="flex h-[58px] w-[74px] shrink-0 items-center justify-center rounded-xl bg-surface-soft text-[13px] font-bold text-ink-sub"
            >
              {{ m.mealType }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="truncate text-[14.5px] font-bold text-ink">
                {{ m.mealType }} · {{ m.dishes.join('、') }}
              </div>
              <div class="tabular mt-0.5 text-[13px] text-ink-sub">
                {{ m.kcal }}千卡 · 碳水{{ m.carbs }}g · 盐{{ m.saltG }}g（{{ m.saltLevel }}）
              </div>
              <div class="mt-0.5 text-[12px] font-medium text-jade">✓ 已通过安全围栏审核</div>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- TAB 2: 趋势分析 & 安全围栏审计日志 -->
    <template v-else-if="store.familyTab === 'trends'">
      <section class="rounded-[20px] border border-ink/[0.06] bg-surface p-4 shadow-[0_1px_4px_rgba(22,35,31,0.03)]">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-[16px] font-bold text-ink">体征与步数趋势</h2>
          <div class="grid w-[136px] grid-cols-2 gap-0.5 rounded-lg bg-surface-soft p-0.5">
            <button
              type="button"
              class="rounded-md py-1 text-[13px] font-semibold"
              :class="store.chartRange === '7d' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
              @click="store.chartRange = '7d'"
            >
              近7天
            </button>
            <button
              type="button"
              class="rounded-md py-1 text-[13px] font-semibold"
              :class="store.chartRange === '30d' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
              @click="store.chartRange = '30d'"
            >
              近30天
            </button>
          </div>
        </div>

        <div class="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-surface-soft p-1">
          <button
            v-for="tab in [
              { id: 'bp' as const, label: '血压' },
              { id: 'hr' as const, label: '心率' },
              { id: 'temp' as const, label: '体温' },
              { id: 'steps' as const, label: '步数' },
            ]"
            :key="tab.id"
            type="button"
            class="rounded-lg py-1.5 text-[13px] font-semibold"
            :class="store.chartMetric === tab.id ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
            @click="store.chartMetric = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <!-- Interactive SVG Chart -->
        <div class="mt-3">
          <svg
            v-if="store.chartMetric === 'steps'"
            class="w-full"
            viewBox="0 0 320 166"
          >
            <line
              x1="34"
              :y1="16 + 124 * (1 - store.alertRules.stepGoal / 6500)"
              x2="306"
              :y2="16 + 124 * (1 - store.alertRules.stepGoal / 6500)"
              stroke="#1f5e4d"
              stroke-dasharray="4 3"
              stroke-width="1.3"
            />
            <text
              x="306"
              :y="12 + 124 * (1 - store.alertRules.stepGoal / 6500)"
              text-anchor="end"
              font-size="10"
              fill="#1f5e4d"
            >
              目标 {{ store.alertRules.stepGoal }}
            </text>
            <template
              v-for="(val, i) in store.steps.history7d"
              :key="i"
            >
              <rect
                :x="38 + i * 38"
                :y="16 + 124 - (val / 6500) * 124"
                width="24"
                :height="(val / 6500) * 124"
                rx="6"
                :fill="val >= store.alertRules.stepGoal ? '#1f5e4d' : '#96bfb2'"
              />
              <text
                :x="50 + i * 38"
                y="158"
                text-anchor="middle"
                font-size="10"
                fill="#4d5e58"
              >
                {{ ['周三', '周四', '周五', '周六', '周日', '周一', '今天'][i] }}
              </text>
            </template>
          </svg>

          <svg v-else class="w-full" :viewBox="`0 0 ${chartConfig.W} ${chartConfig.H}`">
            <rect
              :x="chartConfig.padL"
              :y="chartConfig.bandY1"
              :width="chartConfig.plotW"
              :height="Math.max(10, chartConfig.bandY2 - chartConfig.bandY1)"
              rx="4"
              fill="#ecf4f1"
            />
            <text
              :x="chartConfig.W - chartConfig.padR - 4"
              :y="chartConfig.bandY2 - 4"
              text-anchor="end"
              font-size="9.5"
              fill="#1f5e4d"
            >
              正常参考带
            </text>

            <text :x="chartConfig.padL - 5" :y="chartConfig.padT + 4" text-anchor="end" font-size="10" fill="#677771">
              {{ chartConfig.maxV }}
            </text>
            <text
              :x="chartConfig.padL - 5"
              :y="chartConfig.padT + chartConfig.plotH"
              text-anchor="end"
              font-size="10"
              fill="#677771"
            >
              {{ chartConfig.minV }}
            </text>

            <polyline
              v-if="chartConfig.dia.length"
              fill="none"
              stroke="#5c9b88"
              stroke-width="2"
              stroke-dasharray="4 3"
              :points="chartConfig.dia.map((p) => `${p.x},${p.y}`).join(' ')"
            />

            <polyline
              fill="none"
              stroke="#1f5e4d"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              :points="chartConfig.primary.map((p) => `${p.x},${p.y}`).join(' ')"
            />

            <template v-for="p in chartConfig.primary" :key="p.day">
              <circle
                :cx="p.x"
                :cy="p.y"
                :r="p.isAbn ? 5.5 : 4"
                :fill="p.source === 'BLE' ? (p.isAbn ? '#c2382b' : '#1f5e4d') : '#ffffff'"
                :stroke="p.isAbn ? '#c2382b' : '#1f5e4d'"
                stroke-width="2.2"
              />
              <text :x="p.x" :y="chartConfig.H - 6" text-anchor="middle" font-size="10" fill="#4d5e58">
                {{ p.day }}
              </text>
            </template>
          </svg>
        </div>

        <div class="mt-2 flex flex-wrap items-center gap-3 text-[12px] text-ink-sub">
          <span class="flex items-center gap-1"
            ><i class="inline-block h-2 w-2 rounded-full bg-jade" />实心=BLE蓝牙</span
          >
          <span class="flex items-center gap-1"
            ><i class="inline-block h-2 w-2 rounded-full border-2 border-jade bg-white" />空心=手动/语音</span
          >
          <span class="flex items-center gap-1"
            ><i class="inline-block h-2 w-2 rounded-full bg-crimson" />红色=超阈值</span
          >
        </div>
      </section>

      <!-- Measurement Detail Table -->
      <section class="rounded-[20px] border border-ink/[0.06] bg-surface p-4 shadow-[0_1px_4px_rgba(22,35,31,0.03)]">
        <div class="flex items-center justify-between pb-1">
          <h2 class="text-[16px] font-bold text-ink">体征测量明细</h2>
          <span class="text-[12px] text-ink-faint">共 {{ currentSeries.length }} 条</span>
        </div>
        <div class="divide-y divide-ink/[0.07]">
          <div
            v-for="row in [...currentSeries].reverse().slice(0, 5)"
            :key="row.day"
            class="flex items-center justify-between py-2.5 text-[14px] last:pb-0"
          >
            <div>
              <div class="tabular font-bold text-ink">
                {{ row.sys }}/{{ row.dia }} mmHg · 心率 {{ row.hr }}
              </div>
              <div class="text-[12px] text-ink-sub">
                {{ row.day }} ·
                {{
                  row.source === 'BLE'
                    ? 'BLE蓝牙同步'
                    : row.source === 'VOICE'
                      ? '语音录入'
                      : '手动录入'
                }}
              </div>
            </div>
            <span
              class="text-[13px] font-bold"
              :class="row.sys >= store.alertRules.sysHigh ? 'text-ochre' : 'text-jade'"
            >
              {{ row.sys >= store.alertRules.sysHigh ? '▲ 偏高' : '✓ 正常' }}
            </span>
          </div>
        </div>
      </section>

      <!-- Guardrail Audit Log (Thesis Evaluation View) -->
      <section class="rounded-[20px] border border-ink/[0.06] bg-surface p-4 shadow-[0_1px_4px_rgba(22,35,31,0.03)]">
        <div class="flex items-center justify-between pb-1">
          <h2 class="flex items-center gap-1.5 text-[16px] font-bold text-ink">
            <Icon name="shield" :size="17" class="text-jade" />
            <span>安全围栏审计日志</span>
          </h2>
          <span class="text-[12px] font-semibold text-ink-sub">{{ blockedRate }}</span>
        </div>
        <div class="divide-y divide-ink/[0.07]">
          <div
            v-for="log in store.guardrailLogs.slice(0, 5)"
            :key="log.id"
            class="flex flex-col gap-1 py-2.5 last:pb-0"
          >
            <div class="flex items-center justify-between text-[13px]">
              <strong class="text-ink">{{ log.scene }} · {{ log.time }}</strong>
              <span
                class="font-bold"
                :class="log.verdict === '通过' ? 'text-jade' : 'text-crimson'"
              >
                {{ log.verdict }}
              </span>
            </div>
            <div class="text-[13px] text-ink-sub">输入：{{ log.input }}</div>
            <div class="text-[12px] text-ink">规则：{{ log.rule }}</div>
          </div>
        </div>
      </section>
    </template>

    <!-- TAB 3: 代配管理 -->
    <template v-else>
      <!-- Medication CRUD -->
      <section class="rounded-[20px] border border-ink/[0.06] bg-surface p-4 shadow-[0_1px_4px_rgba(22,35,31,0.03)]">
        <div class="flex items-center justify-between gap-2 pb-2">
          <h2 class="text-[16px] font-bold text-ink">用药与保健品计划</h2>
          <button
            type="button"
            class="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-jade px-3 text-[13px] font-bold text-white"
            @click="store.activeModal = 'addMed'"
          >
            <Icon name="plus" :size="15" />
            <span>添加</span>
          </button>
        </div>

        <div class="divide-y divide-ink/[0.07]">
          <div
            v-for="med in store.medications"
            :key="med.id"
            class="flex items-center justify-between gap-2.5 py-3 last:pb-0"
          >
            <div class="min-w-0 flex-1">
              <div class="truncate text-[15px] font-bold text-ink">
                {{ med.name }}
                <span class="text-[12px] font-normal text-ink-sub">({{ med.category }})</span>
              </div>
              <div class="mt-0.5 text-[13px] text-ink-sub">
                {{ med.time }} · {{ med.dose }} · {{ med.note }}
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              <button
                type="button"
                role="switch"
                :aria-checked="med.enabled"
                class="relative h-7 w-12 rounded-full transition-colors"
                :class="med.enabled ? 'bg-jade' : 'bg-ink/20'"
                @click="med.enabled = !med.enabled"
              >
                <span
                  class="absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow-xs transition-transform"
                  :class="med.enabled ? 'translate-x-5' : 'translate-x-0'"
                />
              </button>
              <button
                type="button"
                class="min-h-[34px] rounded-lg bg-crimson-soft px-2.5 text-[13px] font-bold text-crimson"
                @click="deleteMed(med.id)"
              >
                删
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Thresholds & Daily Targets -->
      <section class="rounded-[20px] border border-ink/[0.06] bg-surface p-4 shadow-[0_1px_4px_rgba(22,35,31,0.03)]">
        <h2 class="pb-1 text-[16px] font-bold text-ink">预警阈值与日常目标</h2>
        <div class="divide-y divide-ink/[0.07]">
          <div class="flex items-center justify-between py-2.5">
            <div>
              <div class="text-[14.5px] font-bold text-ink">收缩压偏高预警线</div>
              <div class="text-[12px] text-ink-sub">超线自动提醒并标记</div>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="h-9 w-9 rounded-lg bg-surface-soft font-bold"
                @click="store.alertRules.sysHigh = Math.max(120, store.alertRules.sysHigh - 5)"
              >
                −
              </button>
              <span class="tabular w-11 text-center font-bold">{{ store.alertRules.sysHigh }}</span>
              <button
                type="button"
                class="h-9 w-9 rounded-lg bg-surface-soft font-bold"
                @click="store.alertRules.sysHigh = Math.min(175, store.alertRules.sysHigh + 5)"
              >
                +
              </button>
            </div>
          </div>

          <div class="flex items-center justify-between py-2.5">
            <div>
              <div class="text-[14.5px] font-bold text-ink">老人每日步数目标</div>
              <div class="text-[12px] text-ink-sub">建议 4000~6000 步</div>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="h-9 w-9 rounded-lg bg-surface-soft font-bold"
                @click="store.alertRules.stepGoal = Math.max(2000, store.alertRules.stepGoal - 500)"
              >
                −
              </button>
              <span class="tabular w-12 text-center font-bold">{{ store.alertRules.stepGoal }}</span>
              <button
                type="button"
                class="h-9 w-9 rounded-lg bg-surface-soft font-bold"
                @click="store.alertRules.stepGoal = Math.min(10000, store.alertRules.stepGoal + 500)"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Emergency Contacts & Binding -->
      <section class="rounded-[20px] border border-ink/[0.06] bg-surface p-4 shadow-[0_1px_4px_rgba(22,35,31,0.03)]">
        <div class="flex items-center justify-between pb-1">
          <h2 class="text-[16px] font-bold text-ink">紧急联系人与亲情绑定</h2>
          <span class="tabular text-[13px] font-bold text-jade">码：{{ activeElder?.code }}</span>
        </div>

        <div class="divide-y divide-ink/[0.07]">
          <div
            v-for="c in store.contacts"
            :key="c.id"
            class="flex items-center justify-between py-2.5"
          >
            <div>
              <div class="text-[14.5px] font-bold text-ink">{{ c.name }}（{{ c.relation }}）</div>
              <div class="tabular text-[13px] text-ink-sub">{{ c.phone }}</div>
            </div>
            <button
              type="button"
              class="min-h-[34px] rounded-lg px-2.5 text-[12.5px] font-bold"
              :class="c.primary ? 'bg-crimson-soft text-crimson' : 'bg-surface-soft text-ink-sub'"
              @click="setPrimaryContact(c.id)"
            >
              {{ c.primary ? '首选 SOS' : '设为首选' }}
            </button>
          </div>
        </div>

        <form class="mt-3 flex gap-2" @submit.prevent="bindByCode">
          <input
            v-model="bindCodeInput"
            type="text"
            maxlength="7"
            placeholder="输入 6 位亲情邀请码绑定新长辈"
            class="min-h-[40px] min-w-0 flex-1 rounded-xl border border-ink/12 bg-canvas px-3 text-[13.5px]"
          />
          <button
            type="submit"
            class="min-h-[40px] shrink-0 rounded-xl bg-jade-soft px-3.5 text-[13.5px] font-bold text-jade"
          >
            绑定
          </button>
        </form>
      </section>

      <!-- AES-256-GCM Security Banner -->
      <section class="rounded-[20px] border border-jade/18 bg-jade-soft p-4">
        <div class="flex items-center gap-2 text-[14.5px] font-bold text-jade">
          <Icon name="shield" :size="18" />
          <span>健康数据加密与权限隔离保护中</span>
        </div>
        <p class="mt-1.5 text-[13px] leading-relaxed text-ink-sub">
          敏感体征、用药清单、手机号与定位采用 AES-256-GCM 应用层落盘加密，接口强制校验亲情绑定关系防越权查询。
        </p>
      </section>
    </template>
  </div>
</template>
