<script setup lang="ts">
import { computed } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  waterSummary,
  sleepDurationText,
  toggleSpeak,
  showToast,
  type MealRecord,
} from '../stores/healthStore'

const enabledMeds = computed(() => store.medications.filter((m) => m.enabled))
const pendingMeds = computed(() => enabledMeds.value.filter((m) => m.status !== 'TAKEN'))
const focusMed = computed(
  () => pendingMeds.value.find((m) => m.status === 'MISSED') ?? pendingMeds.value[0] ?? null,
)
const lastTakenMed = computed(() => enabledMeds.value.find((m) => m.status === 'TAKEN') ?? null)

const mealMap = computed(() => {
  const map: Partial<Record<'早餐' | '午餐' | '晚餐', MealRecord>> = {}
  for (const m of store.meals) {
    if (m.mealType === '早餐' || m.mealType === '午餐' || m.mealType === '晚餐') {
      map[m.mealType] = m
    }
  }
  return map
})

const pendingTaskCount = computed(
  () =>
    pendingMeds.value.length +
    (waterSummary.value.remainingCups > 0 ? 1 : 0) +
    (mealMap.value['晚餐'] ? 0 : 1),
)

const greetSpeech = computed(
  () =>
    `张阿姨下午好。今天还有 ${pendingMeds.value.length} 次药没吃，已经喝了 ${waterSummary.value.cupsDrunk} 杯水，${waterSummary.value.dietHeadline}。`,
)

function takeMed(id: string) {
  const med = store.medications.find((m) => m.id === id)
  if (!med) return
  med.status = 'TAKEN'
  med.takenAt = '刚刚'
  showToast(`已记下吃药：${med.name}`)
}

function undoMed(id: string) {
  const med = store.medications.find((m) => m.id === id)
  if (!med) return
  med.status = 'PENDING'
  med.takenAt = null
  showToast(`已撤回：${med.name}`)
}

function drinkOneCup() {
  store.waterMl += store.selectedCupMl
  showToast(`已记下喝了 1 杯水`)
}

function openMealModal(slot: '早餐' | '午餐' | '晚餐') {
  store.modalMealSlot = slot
  store.activeModal = 'meal'
}

function openArticle(id: string) {
  store.modalArticleId = id
  store.activeModal = 'article'
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <!-- Warm Family Voice Nudge (Appears when child sends voice reminder!) -->
    <section
      v-if="store.familyVoiceMessage"
      class="flex flex-col gap-2.5 rounded-[22px] border border-ochre/25 bg-ochre-soft p-4"
    >
      <div class="flex items-center justify-between gap-2">
        <span class="e-sub font-bold text-ochre">女儿陈婷发来语音提醒</span>
        <button
          type="button"
          class="text-[13.5px] font-semibold text-ink-sub"
          @click="store.familyVoiceMessage = ''"
        >
          知道了
        </button>
      </div>
      <div class="e-body font-bold text-ink">“{{ store.familyVoiceMessage }}”</div>
      <button
        type="button"
        class="inline-flex min-h-[42px] w-fit items-center gap-1.5 rounded-full bg-white px-4 text-[15px] font-bold text-ochre shadow-xs"
        @click="toggleSpeak('family-nudge', store.familyVoiceMessage)"
      >
        <Icon :name="store.speakingId === 'family-nudge' ? 'pause' : 'play'" :size="15" />
        <span>{{ store.speakingId === 'family-nudge' ? '暂停' : '听女儿说' }}</span>
      </button>
    </section>

    <!-- Greeting Header -->
    <div class="flex items-center justify-between gap-3 px-1 pt-0.5">
      <div>
        <div class="e-title font-bold tracking-tight text-ink">张阿姨，下午好</div>
        <div class="e-sub mt-1 text-ink-sub">
          今天还有 <strong class="tabular font-bold text-ink">{{ pendingTaskCount }}</strong> 件事要做
        </div>
      </div>
      <button
        type="button"
        class="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3.5 font-semibold transition-colors"
        :class="
          store.speakingId === 'greet'
            ? 'bg-jade text-white'
            : 'bg-jade-soft text-jade active:bg-jade/15'
        "
        @click="toggleSpeak('greet', greetSpeech)"
      >
        <Icon :name="store.speakingId === 'greet' ? 'pause' : 'speaker'" :size="18" />
        <span class="e-sub">{{ store.speakingId === 'greet' ? '暂停' : '读给我听' }}</span>
      </button>
    </div>

    <!-- 1. 吃药提醒（时间与下午对齐；漏服醒目橙色标出“上午漏服”） -->
    <section
      class="rounded-[24px] border border-ink/[0.06] bg-surface p-5 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 class="e-body flex items-center gap-2 font-bold text-ink">
          <Icon name="pill" :size="24" />
          <span>吃药提醒</span>
        </h2>
        <button
          type="button"
          class="e-sub py-1 font-semibold text-jade"
          @click="store.activeModal = 'medsAll'"
        >
          全部 ({{ enabledMeds.length }})
        </button>
      </div>

      <template v-if="focusMed">
        <div class="mt-3.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="e-title font-bold text-ink">{{ focusMed.name }}</span>
            <span
              v-if="focusMed.status === 'MISSED'"
              class="rounded-full bg-ochre-soft px-2.5 py-0.5 text-[14px] font-bold text-ochre"
            >
              上午漏服
            </span>
          </div>
          <div class="e-sub mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-ink-sub">
            <strong class="tabular font-bold text-ink">{{ focusMed.times[0] }}</strong>
            <span>{{ focusMed.dose }} · {{ focusMed.note }}</span>
          </div>
        </div>
        <button
          type="button"
          class="e-body mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl font-bold text-white shadow-[0_4px_12px_rgba(22,155,132,0.22)] transition-colors active:scale-[0.99]"
          :class="
            focusMed.status === 'MISSED'
              ? 'bg-ochre hover:bg-ochre/90 shadow-[0_4px_12px_rgba(212,101,21,0.24)]'
              : 'bg-jade hover:bg-jade-hover'
          "
          @click="takeMed(focusMed.id)"
        >
          <Icon name="check" :size="21" />
          <span>{{ focusMed.status === 'MISSED' ? '补服并记下' : '我已服药' }}</span>
        </button>
      </template>

      <div
        v-else
        class="mt-3.5 flex items-center justify-between gap-3 rounded-2xl bg-jade-soft px-4 py-3.5 text-jade"
      >
        <span class="e-body font-bold">✓ 今天药都按时吃完了</span>
        <button
          v-if="lastTakenMed"
          type="button"
          class="e-sub min-h-[40px] rounded-full border border-ink/10 bg-white px-3.5 font-semibold text-ink"
          @click="undoMed(lastTakenMed.id)"
        >
          撤回
        </button>
      </div>
    </section>

    <!-- 2. 今日喝水（生活单位“杯” + 一步直达，去掉两步操作！） -->
    <section
      class="rounded-[24px] border border-ink/[0.06] bg-surface p-5 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 class="e-body flex items-center gap-2 font-bold text-ink">
          <Icon name="droplet" :size="24" />
          <span>今日喝水</span>
        </h2>
        <span
          class="e-sub font-bold"
          :class="waterSummary.level === 'warn' ? 'text-ochre' : 'text-jade'"
        >
          {{ waterSummary.status }}
        </span>
      </div>

      <div class="mt-3 flex items-baseline justify-between gap-2">
        <div class="e-title tabular font-bold text-ink">
          喝了 {{ waterSummary.cupsDrunk }} 杯
          <span class="e-sub font-medium text-ink-sub">/ 目标 {{ waterSummary.targetCups }} 杯</span>
        </div>
        <button
          type="button"
          class="text-[14px] font-semibold text-jade underline underline-offset-2"
          @click="store.activeModal = 'cupSize'"
        >
          改杯量
        </button>
      </div>

      <div class="mt-1 text-[13.5px] text-ink-faint">
        每杯约 {{ store.selectedCupMl }}ml · 睡前2小时少喝水
      </div>

      <div class="mt-3 h-3 w-full overflow-hidden rounded-full bg-water-soft">
        <div
          class="h-full rounded-full bg-water transition-[width] duration-300"
          :style="{ width: waterSummary.ratio + '%' }"
        />
      </div>

      <button
        type="button"
        class="e-body mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-jade/20 bg-jade-soft font-bold text-jade transition-colors active:bg-jade/15"
        @click="drinkOneCup"
      >
        <Icon name="droplet" :size="21" />
        <span>喝了一杯</span>
      </button>
    </section>

    <!-- 3. 拍吃饭（结论优先，淡化千卡数字） -->
    <section
      class="rounded-[24px] border border-ink/[0.06] bg-surface p-5 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
    >
      <div class="flex items-center justify-between gap-2">
        <h2 class="e-body flex items-center gap-2 font-bold text-ink">
          <Icon name="camera" :size="23" class="text-jade" />
          <span>三餐记录</span>
        </h2>
        <span
          class="text-[14px] font-bold"
          :class="waterSummary.totalSalt >= 3 ? 'text-ochre' : 'text-jade'"
        >
          {{ waterSummary.totalSalt >= 3 ? '午饭偏咸' : '饮食清淡' }}
        </span>
      </div>

      <div class="mt-3.5 grid grid-cols-3 gap-2.5">
        <button
          v-for="slot in (['早餐', '午餐', '晚餐'] as const)"
          :key="slot"
          type="button"
          class="flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2.5 text-center transition-colors"
          :class="mealMap[slot] ? 'bg-jade-soft text-jade' : 'bg-canvas text-ink-sub'"
          @click="openMealModal(slot)"
        >
          <span class="e-sub font-bold text-ink">{{ slot }}</span>
          <span class="text-[13.5px] font-semibold">
            {{ mealMap[slot] ? `✓ ${mealMap[slot]?.saltLevel}` : '点此记' }}
          </span>
        </button>
      </div>

      <button
        type="button"
        class="e-body mt-3.5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-ink/10 bg-canvas font-bold text-ink transition-colors active:bg-surface-soft"
        @click="openMealModal('晚餐')"
      >
        <Icon name="camera" :size="21" class="text-jade" />
        <span>拍一拍饭菜</span>
      </button>
    </section>

    <!-- 4. 睡眠与活动双格（去掉小数点：7小时35分） -->
    <div class="grid grid-cols-2 gap-3">
      <button
        type="button"
        class="flex min-h-[118px] flex-col justify-between rounded-[24px] border border-ink/[0.06] bg-surface p-4 text-left shadow-[0_2px_10px_rgba(35,32,28,0.04)] active:bg-surface-soft"
        @click="store.activeModal = 'sleep'"
      >
        <span class="e-sub flex items-center gap-1.5 font-semibold text-ink-sub">
          <Icon name="moon" :size="22" />
          <span>昨晚睡眠</span>
        </span>
        <span class="e-body tabular mt-2 font-bold text-ink">{{ sleepDurationText }}</span>
        <span class="mt-1 text-[14px] font-semibold text-jade">{{ store.sleep.feeling }} · 修改</span>
      </button>

      <button
        type="button"
        class="flex min-h-[118px] flex-col justify-between rounded-[24px] border border-ink/[0.06] bg-surface p-4 text-left shadow-[0_2px_10px_rgba(35,32,28,0.04)] active:bg-surface-soft"
        @click="store.activeModal = 'exercise'"
      >
        <span class="e-sub flex items-center gap-1.5 font-semibold text-ink-sub">
          <Icon name="walk" :size="22" />
          <span>今日活动</span>
        </span>
        <span class="e-body tabular mt-2 font-bold text-ink">
          {{ store.exercise.type }} {{ store.exercise.minutes }}分
        </span>
        <span class="mt-1 text-[14px] font-semibold text-jade">记一笔活动</span>
      </button>
    </div>

    <!-- 5. 健康听一听（约40秒 + 实心 ▶ 听 按钮） -->
    <section
      class="rounded-[24px] border border-ink/[0.06] bg-surface p-5 shadow-[0_2px_10px_rgba(35,32,28,0.04)]"
    >
      <div class="flex items-center justify-between gap-2 pb-1">
        <h2 class="e-body flex items-center gap-2 font-bold text-ink">
          <Icon name="book" :size="23" />
          <span>健康听一听</span>
        </h2>
        <span class="text-[13.5px] font-medium text-ink-faint">
          {{ store.ttsSpeed === 'slow' ? '慢速播报' : '标准语速' }}
        </span>
      </div>

      <div class="divide-y divide-ink/[0.07]">
        <div
          v-for="art in store.articles"
          :key="art.id"
          class="flex items-center justify-between gap-3 py-3.5 first:pt-2.5 last:pb-0"
        >
          <button
            type="button"
            class="min-w-0 flex-1 text-left"
            @click="openArticle(art.id)"
          >
            <div class="e-body font-bold text-ink">{{ art.title }}</div>
            <div class="mt-1 flex items-center gap-1.5 text-[13.5px] text-ink-sub">
              <span
                v-if="art.fromChild"
                class="rounded-full bg-ochre-soft px-2 py-0.5 text-[12px] font-bold text-ochre"
              >
                女儿推荐
              </span>
              <span v-else>{{ art.category }}</span>
              <span>· {{ art.duration }}</span>
            </div>
          </button>
          <button
            type="button"
            class="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 font-bold transition-colors"
            :class="
              store.speakingId === art.id
                ? 'bg-jade text-white'
                : 'bg-jade-soft text-jade'
            "
            @click="toggleSpeak(art.id, `${art.title}。${art.content}`)"
          >
            <Icon :name="store.speakingId === art.id ? 'pause' : 'play'" :size="15" />
            <span class="e-sub">{{ store.speakingId === art.id ? '暂停' : '听' }}</span>
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
