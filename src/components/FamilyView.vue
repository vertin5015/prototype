<script setup lang="ts">
import { computed } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  MEAL_PORTIONS,
  waterSummary,
  todayCalories,
  sleepDurationText,
  qaDigest,
  connectedDevicesCount,
  showToast,
  sendFamilyVoiceReminder,
  pushTopicArticleToElder,
  syncAllDevices,
} from '../stores/healthStore'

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

function openAddMed() {
  store.editingMedId = null
  store.activeModal = 'medForm'
}

function openEditMed(id: string) {
  store.editingMedId = id
  store.activeModal = 'medForm'
}

function setPrimaryContact(id: string) {
  store.contacts.forEach((c) => {
    c.primary = c.id === id
  })
  showToast('已更新首选紧急联系人')
}

function copyInviteCode() {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(store.familyInviteCode.replace(/\s+/g, '')).catch(() => {})
  }
  showToast(`已复制家庭亲情码 ${store.familyInviteCode}，可发给爸妈加入`)
}

function portionLabel(portion: 'full' | 'half' | 'shared') {
  return MEAL_PORTIONS.find((p) => p.id === portion)?.label ?? ''
}

function callMom() {
  showToast(`正在呼叫 ${activeElder.value?.relation}（${activeElder.value?.name}）…`)
}
</script>

<template>
  <div class="flex flex-col gap-3.5">
    <!-- TAB 1: 今天（亲情监护概览 — 去 Demo 按钮、加关怀行动出口） -->
    <template v-if="store.familyTab === 'overview'">
      <!-- Unread Care Alerts with Direct Call / Voice Action -->
      <div
        v-for="alert in unreadAlerts.slice(0, 2)"
        :key="alert.id"
        class="flex flex-col gap-2.5 rounded-[22px] border border-crimson/22 bg-crimson-soft p-4"
      >
        <div class="flex items-center justify-between gap-2 text-[15px] font-bold text-crimson">
          <span class="flex items-center gap-1.5">
            <Icon name="alert" :size="18" />
            <span>{{ alert.title }}</span>
          </span>
          <button
            type="button"
            class="text-[12.5px] font-semibold text-ink-sub"
            @click="alert.read = true"
          >
            知道了
          </button>
        </div>
        <div class="text-[14px] leading-relaxed text-ink">{{ alert.detail }}</div>
        <div class="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            class="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-crimson px-3.5 text-[13px] font-bold text-white"
            @click="callMom"
          >
            <Icon name="phone" :size="14" />
            <span>给{{ activeElder?.relation }}打个电话</span>
          </button>
          <button
            type="button"
            class="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-white px-3.5 text-[13px] font-semibold text-ink shadow-xs"
            @click="
              sendFamilyVoiceReminder('妈，刚看到提醒，记得先坐下歇会儿别着急，等会我给您回电话。')
            "
          >
            <Icon name="mic" :size="14" class="text-jade" />
            <span>发语音叮嘱</span>
          </button>
        </div>
      </div>

      <!-- Today's 6-KPI Care Grid -->
      <section
        class="rounded-[22px] border border-ink/[0.06] bg-surface p-4 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-[16px] font-bold text-ink">今日状态</h2>
          <span class="text-[12.5px] text-ink-faint">{{ store.vitals.latest.bpTime }} 更新</span>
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
                  ? '! 血压偏高'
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
            <div class="text-[12.5px] text-ink-sub">今日饮食</div>
            <div class="tabular mt-1 text-[18px] font-bold text-ink">
              {{ waterSummary.totalSalt >= 3 ? '盐分偏高' : '饮食清淡' }}
            </div>
            <div class="mt-0.5 flex items-center justify-between gap-1">
              <span
                class="tabular text-[12px] font-semibold"
                :class="waterSummary.totalSalt >= 3 ? 'text-ochre' : 'text-jade'"
              >
                盐约 {{ waterSummary.totalSalt }}g · {{ todayCalories }}千卡
              </span>
            </div>
          </div>

          <div class="rounded-2xl bg-canvas p-3">
            <div class="text-[12.5px] text-ink-sub">今日喝水</div>
            <div class="tabular mt-1 text-[20px] font-bold text-ink">
              {{ waterSummary.cupsDrunk }} / {{ waterSummary.targetCups }} 杯
            </div>
            <div
              class="mt-0.5 text-[12.5px] font-semibold"
              :class="waterSummary.level === 'warn' ? 'text-ochre' : 'text-jade'"
            >
              {{ waterSummary.status }}
            </div>
          </div>

          <div class="rounded-2xl bg-canvas p-3">
            <div class="text-[12.5px] text-ink-sub">吃药打卡</div>
            <div class="tabular mt-1 text-[20px] font-bold text-ink">
              {{ takenCount }} / {{ enabledMeds.length }} 次
            </div>
            <div
              class="mt-0.5 text-[12.5px] font-semibold"
              :class="takenCount < enabledMeds.length ? 'text-ochre' : 'text-jade'"
            >
              {{
                takenCount === enabledMeds.length
                  ? '✓ 今日已全服'
                  : `还有 ${enabledMeds.length - takenCount} 次待服`
              }}
            </div>
          </div>

          <div class="rounded-2xl bg-canvas p-3">
            <div class="text-[12.5px] text-ink-sub">睡眠与步数</div>
            <div class="tabular mt-1 text-[17px] font-bold text-ink">
              {{ sleepDurationText }}
            </div>
            <div class="mt-0.5 text-[12.5px] font-semibold text-jade">
              {{ store.sleep.feeling }} · {{ store.steps.today }}步
            </div>
          </div>
        </div>
      </section>

      <!-- Elder <-> Xiao'an QA Summary, Interest Mining & Health Attention Card -->
      <section
        class="rounded-[22px] border border-ink/[0.06] bg-surface p-4 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
      >
        <div class="flex items-center justify-between gap-2">
          <h2 class="flex items-center gap-1.5 text-[16px] font-bold text-ink">
            <Icon name="chatBubble" :size="20" />
            <span>{{ activeElder?.relation }}近期和小安聊了什么</span>
          </h2>
          <button
            type="button"
            class="text-[13px] font-bold text-jade"
            @click="store.activeModal = 'qaLogs'"
          >
            全部 ({{ qaDigest.total }}) ›
          </button>
        </div>

        <!-- Plain-language QA summary -->
        <p class="mt-2.5 rounded-2xl bg-canvas p-3 text-[13.5px] leading-relaxed text-ink">
          {{ qaDigest.summary }}
        </p>

        <!-- Health Warnings Mined from QA Logs -->
        <div v-if="qaDigest.warnings.length" class="mt-2.5 flex flex-col gap-2">
          <div
            v-for="(w, idx) in qaDigest.warnings.slice(0, 2)"
            :key="idx"
            class="flex flex-col gap-2 rounded-2xl border border-ochre/20 bg-ochre-soft p-3"
          >
            <div class="text-[13px] font-semibold leading-snug text-ochre">▲ {{ w }}</div>
            <div class="flex gap-2">
              <button
                type="button"
                class="inline-flex min-h-[30px] items-center gap-1 rounded-full bg-white px-3 text-[12px] font-bold text-ochre shadow-xs"
                @click="
                  sendFamilyVoiceReminder('妈，听小安说您最近问到药和睡眠的事，咱先按医嘱吃药，周末我陪您复查呀。')
                "
              >
                <Icon name="mic" :size="12" />
                <span>发语音叮嘱</span>
              </button>
              <button
                type="button"
                class="inline-flex min-h-[30px] items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-ink shadow-xs"
                @click="callMom"
              >
                <Icon name="phone" :size="12" class="text-jade" />
                <span>打个电话</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Mined Interests -> One-tap push audio article to Elder -->
        <div class="mt-3 border-t border-ink/[0.06] pt-2.5">
          <div class="text-[12.5px] font-semibold text-ink-sub">
            {{ activeElder?.relation }}最近最关心的话题（可一键推语音科普）：
          </div>
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="t in qaDigest.topTopics"
              :key="t.topic"
              type="button"
              class="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-jade-soft px-3 text-[12.5px] font-bold text-jade active:bg-jade/15"
              @click="pushTopicArticleToElder(t.topic)"
            >
              <span>{{ t.topic }} ({{ t.count }}次)</span>
              <span class="rounded-full bg-white px-1.5 py-0.5 text-[11px] text-jade">推科普</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Meal Records with Warm Tableware Placeholder & Voice Reminder Action -->
      <section
        class="rounded-[22px] border border-ink/[0.06] bg-surface p-4 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
      >
        <div class="flex items-center justify-between gap-2 pb-2">
          <h2 class="text-[16px] font-bold text-ink">今日三餐记录</h2>
          <span class="text-[12px] text-ink-faint">营养估算仅供参考</span>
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
              class="h-[62px] w-[76px] shrink-0 rounded-xl object-cover"
            />
            <div
              v-else
              class="flex h-[62px] w-[76px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl bg-canvas"
            >
              <Icon name="utensils" :size="26" />
              <span class="text-[11px] font-semibold text-ink-sub">{{ m.mealType }}</span>
            </div>

            <div class="min-w-0 flex-1">
              <div class="truncate text-[14.5px] font-bold text-ink">
                {{ m.mealType }} · {{ m.dishes.join('、') }}
              </div>
              <div class="tabular mt-0.5 text-[12.5px] text-ink-sub">
                {{ m.portion !== 'full' ? `${portionLabel(m.portion)} · ` : '' }}约 {{ m.kcal }} 千卡 · 盐约 {{ m.saltG }}g（{{ m.saltLevel }}）
              </div>
              <div class="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                <span
                  class="text-[12.5px] font-semibold"
                  :class="m.saltLevel === '偏咸' ? 'text-ochre' : 'text-jade'"
                >
                  {{ m.headline }}
                </span>
                <button
                  v-if="m.saltLevel === '偏咸'"
                  type="button"
                  class="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-ochre-soft px-2.5 text-[12px] font-bold text-ochre"
                  @click="
                    sendFamilyVoiceReminder('妈，中午红烧肉偏咸，下午多喝两杯温水，晚饭少放点盐呀。')
                  "
                >
                  <Icon name="mic" :size="12" />
                  <span>发语音提醒{{ activeElder?.relation }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- TAB 2: 趋势（零 BLE / 超阈值等工程术语，偏高记录带关怀出口） -->
    <template v-else-if="store.familyTab === 'trends'">
      <section
        class="rounded-[22px] border border-ink/[0.06] bg-surface p-4 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
      >
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-[16px] font-bold text-ink">血压与步数趋势</h2>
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

        <div class="mt-3">
          <svg v-if="store.chartMetric === 'steps'" class="w-full" viewBox="0 0 320 166">
            <line
              x1="34"
              :y1="16 + 124 * (1 - store.alertRules.stepGoal / 6500)"
              x2="306"
              :y2="16 + 124 * (1 - store.alertRules.stepGoal / 6500)"
              stroke="#169b84"
              stroke-dasharray="4 3"
              stroke-width="1.3"
            />
            <text
              x="306"
              :y="12 + 124 * (1 - store.alertRules.stepGoal / 6500)"
              text-anchor="end"
              font-size="10"
              fill="#169b84"
            >
              目标 {{ store.alertRules.stepGoal }}
            </text>
            <template v-for="(val, i) in store.steps.history7d" :key="i">
              <rect
                :x="38 + i * 38"
                :y="16 + 124 - (val / 6500) * 124"
                width="24"
                :height="(val / 6500) * 124"
                rx="6"
                :fill="val >= store.alertRules.stepGoal ? '#169b84' : '#9ed4c8'"
              />
              <text
                :x="50 + i * 38"
                y="158"
                text-anchor="middle"
                font-size="10"
                fill="#5c564e"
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
              fill="#e6f6f2"
            />
            <text
              :x="chartConfig.W - chartConfig.padR - 4"
              :y="chartConfig.bandY2 - 4"
              text-anchor="end"
              font-size="9.5"
              fill="#169b84"
            >
              正常范围
            </text>

            <text
              :x="chartConfig.padL - 5"
              :y="chartConfig.padT + 4"
              text-anchor="end"
              font-size="10"
              fill="#7a736a"
            >
              {{ chartConfig.maxV }}
            </text>
            <text
              :x="chartConfig.padL - 5"
              :y="chartConfig.padT + chartConfig.plotH"
              text-anchor="end"
              font-size="10"
              fill="#7a736a"
            >
              {{ chartConfig.minV }}
            </text>

            <polyline
              v-if="chartConfig.dia.length"
              fill="none"
              stroke="#68bca9"
              stroke-width="2"
              stroke-dasharray="4 3"
              :points="chartConfig.dia.map((p) => `${p.x},${p.y}`).join(' ')"
            />

            <polyline
              fill="none"
              stroke="#169b84"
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
                :fill="p.source === 'DEVICE' ? (p.isAbn ? '#d46515' : '#169b84') : '#ffffff'"
                :stroke="p.isAbn ? '#d46515' : '#169b84'"
                stroke-width="2.2"
              />
              <text
                :x="p.x"
                :y="chartConfig.H - 6"
                text-anchor="middle"
                font-size="10"
                fill="#5c564e"
              >
                {{ p.day }}
              </text>
            </template>
          </svg>
        </div>

        <div class="mt-2 flex flex-wrap items-center gap-3 text-[12px] text-ink-sub">
          <span class="flex items-center gap-1"
            ><i class="inline-block h-2 w-2 rounded-full bg-jade" />实心=血压计自动同步</span
          >
          <span class="flex items-center gap-1"
            ><i class="inline-block h-2 w-2 rounded-full border-2 border-jade bg-white" />空心=手动/语音</span
          >
          <span class="flex items-center gap-1"
            ><i class="inline-block h-2 w-2 rounded-full bg-ochre" />橙点=偏高</span
          >
        </div>
      </section>

      <!-- Measurement Detail Table with Care Action on High Readings -->
      <section
        class="rounded-[22px] border border-ink/[0.06] bg-surface p-4 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
      >
        <div class="flex items-center justify-between pb-1">
          <h2 class="text-[16px] font-bold text-ink">测量明细</h2>
          <span class="text-[12px] text-ink-faint">共 {{ currentSeries.length }} 条</span>
        </div>
        <div class="divide-y divide-ink/[0.07]">
          <div
            v-for="row in [...currentSeries].reverse().slice(0, 6)"
            :key="row.day"
            class="flex items-center justify-between gap-2 py-2.5 text-[14px] last:pb-0"
          >
            <div>
              <div class="tabular font-bold text-ink">
                {{ row.sys }}/{{ row.dia }} mmHg · 心率 {{ row.hr }}
              </div>
              <div class="text-[12px] text-ink-sub">
                {{ row.day }} ·
                {{
                  row.source === 'DEVICE'
                    ? '血压计自动同步'
                    : row.source === 'VOICE'
                      ? '语音记录'
                      : '手动记录'
                }}
              </div>
            </div>

            <div class="flex items-center gap-2">
              <button
                v-if="row.sys >= store.alertRules.sysHigh || row.dia >= store.alertRules.diaHigh"
                type="button"
                class="rounded-full bg-ochre-soft px-2.5 py-1 text-[12px] font-bold text-ochre"
                @click="
                  sendFamilyVoiceReminder('妈，看到前几天血压有点偏高，记得按时吃药，晚上早点休息呀。')
                "
              >
                提醒{{ activeElder?.relation }}
              </button>
              <span
                v-else
                class="text-[13px] font-bold text-jade"
              >
                ✓ 正常
              </span>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- TAB 3: 提醒与设置（点击整行编辑用药、隐藏删除、补齐高压/低压双阈值、移除底部 AES-256 卡片） -->
    <template v-else>
      <!-- Medication List (Tap row to edit; no accidental red delete button!) -->
      <section
        class="rounded-[22px] border border-ink/[0.06] bg-surface p-4 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
      >
        <div class="flex items-center justify-between gap-2 pb-1">
          <h2 class="text-[16px] font-bold text-ink">吃药提醒</h2>
          <button
            type="button"
            class="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-jade px-3.5 text-[13px] font-bold text-white"
            @click="openAddMed"
          >
            <Icon name="plus" :size="14" />
            <span>添加用药</span>
          </button>
        </div>
        <div class="pb-1 text-[12px] text-ink-faint">点击药品行可修改时间、用量或删除</div>

        <div class="divide-y divide-ink/[0.07]">
          <div
            v-for="med in store.medications"
            :key="med.id"
            class="flex items-center justify-between gap-3 py-3 last:pb-0"
          >
            <button
              type="button"
              class="min-w-0 flex-1 text-left"
              @click="openEditMed(med.id)"
            >
              <div class="flex items-center gap-1.5">
                <span class="truncate text-[15px] font-bold text-ink">{{ med.name }}</span>
                <span class="shrink-0 rounded-md bg-surface-soft px-1.5 py-0.5 text-[11px] font-semibold text-ink-sub">
                  {{ med.category }}
                </span>
              </div>
              <div class="mt-0.5 text-[13px] text-ink-sub">
                {{ med.frequency }} · {{ med.times.join(' / ') }} · {{ med.dose }}
              </div>
            </button>

            <div class="flex shrink-0 items-center gap-2">
              <button
                type="button"
                role="switch"
                :aria-checked="med.enabled"
                aria-label="开关此用药提醒"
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
                aria-label="编辑用药"
                class="text-ink-faint"
                @click="openEditMed(med.id)"
              >
                <Icon name="chevronRight" :size="18" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Smart Health Devices Section (Watch, BP Monitor, Thermometer, Glucometer) -->
      <section
        class="rounded-[22px] border border-ink/[0.06] bg-surface p-4 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
      >
        <div class="flex items-center justify-between gap-2 pb-2">
          <div>
            <h2 class="text-[16px] font-bold text-ink">智能健康设备</h2>
            <div class="mt-0.5 text-[12px] text-ink-sub">
              已连接 {{ connectedDevicesCount }} 台（血压计 / 手表 / 体温计 / 血糖仪）
            </div>
          </div>
          <button
            type="button"
            class="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-jade px-3.5 text-[13px] font-bold text-white"
            @click="store.activeModal = 'devices'"
          >
            <Icon name="plus" :size="14" />
            <span>管理 / 添加</span>
          </button>
        </div>

        <div class="divide-y divide-ink/[0.07]">
          <div
            v-for="dev in store.devices"
            :key="dev.id"
            class="flex items-center justify-between gap-2.5 py-2.5 last:pb-0"
          >
            <div class="flex min-w-0 items-center gap-2.5">
              <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-canvas">
                <Icon
                  :name="
                    dev.category === 'watch'
                      ? 'watch'
                      : dev.category === 'thermometer'
                        ? 'thermometer'
                        : dev.category === 'glucometer'
                          ? 'glucometer'
                          : 'heart'
                  "
                  :size="20"
                />
              </div>
              <div class="min-w-0">
                <div class="truncate text-[14.5px] font-bold text-ink">{{ dev.name }}</div>
                <div class="truncate text-[12px] text-ink-sub">
                  {{ dev.lastSync }} · {{ dev.lastReading }}
                </div>
              </div>
            </div>
            <span
              class="shrink-0 text-[12px] font-bold"
              :class="dev.connected ? 'text-jade' : 'text-ink-faint'"
            >
              {{ dev.connected ? `已连 ${dev.battery}%` : '未连接' }}
            </span>
          </div>
        </div>

        <button
          type="button"
          class="mt-3 min-h-[40px] w-full rounded-xl bg-jade-soft text-[13.5px] font-bold text-jade"
          @click="syncAllDevices"
        >
          一键同步所有已连设备
        </button>
      </section>

      <!-- Dual BP Thresholds + Daily Step Goal (Natural Family Labels) -->
      <section
        class="rounded-[22px] border border-ink/[0.06] bg-surface p-4 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
      >
        <h2 class="pb-1 text-[16px] font-bold text-ink">健康提醒标准</h2>
        <div class="divide-y divide-ink/[0.07]">
          <div class="flex items-center justify-between py-2.5">
            <div>
              <div class="text-[14.5px] font-bold text-ink">高压偏高提醒线</div>
              <div class="text-[12px] text-ink-sub">高于此值自动提醒您</div>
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
              <div class="text-[14.5px] font-bold text-ink">低压偏高提醒线</div>
              <div class="text-[12px] text-ink-sub">舒张压偏高同样自动提醒</div>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="h-9 w-9 rounded-lg bg-surface-soft font-bold"
                @click="store.alertRules.diaHigh = Math.max(80, store.alertRules.diaHigh - 5)"
              >
                −
              </button>
              <span class="tabular w-11 text-center font-bold">{{ store.alertRules.diaHigh }}</span>
              <button
                type="button"
                class="h-9 w-9 rounded-lg bg-surface-soft font-bold"
                @click="store.alertRules.diaHigh = Math.min(110, store.alertRules.diaHigh + 5)"
              >
                +
              </button>
            </div>
          </div>

          <div class="flex items-center justify-between py-2.5">
            <div>
              <div class="text-[14.5px] font-bold text-ink">每日步数目标</div>
              <div class="text-[12px] text-ink-sub">建议 4000~6000 步，量力而行</div>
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

      <!-- Family Invite Code & Emergency Contacts -->
      <section
        class="rounded-[22px] border border-ink/[0.06] bg-surface p-4 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
      >
        <div class="flex items-center justify-between pb-2">
          <div>
            <h2 class="text-[16px] font-bold text-ink">邀请爸妈加入家庭</h2>
            <div class="mt-0.5 text-[12px] text-ink-sub">长辈端扫码或输入下方亲情码即可加入</div>
          </div>
          <button
            type="button"
            class="min-h-[34px] rounded-full bg-jade-soft px-3.5 text-[12.5px] font-bold text-jade"
            @click="copyInviteCode"
          >
            复制亲情码
          </button>
        </div>

        <div class="mb-3 flex items-center justify-between rounded-2xl bg-canvas px-4 py-3">
          <span class="text-[13px] font-semibold text-ink-sub">我的家庭亲情码</span>
          <span class="tabular text-[22px] font-bold tracking-[0.14em] text-jade">{{
            store.familyInviteCode
          }}</span>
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
              class="min-h-[34px] rounded-full px-3 text-[12.5px] font-bold"
              :class="c.primary ? 'bg-crimson-soft text-crimson' : 'bg-surface-soft text-ink-sub'"
              @click="setPrimaryContact(c.id)"
            >
              {{ c.primary ? '首选联系人' : '设为首选' }}
            </button>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
