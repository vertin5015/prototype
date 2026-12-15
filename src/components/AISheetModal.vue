<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  DEMO_MEAL_PRESETS,
  analyzeMeal,
  askAIWithGuardrail,
  recordVital,
  toggleSpeak,
  startSOS,
} from '../stores/healthStore'

const inputText = ref('')
const streamEl = ref<HTMLElement | null>(null)

function closeSheet() {
  store.aiOpen = false
  store.aiFullscreen = false
}

function scrollToBottom() {
  nextTick(() => {
    if (streamEl.value) {
      streamEl.value.scrollTop = streamEl.value.scrollHeight
    }
  })
}

watch(
  () => [store.aiOpen, store.aiMessages.length],
  ([open]) => {
    if (open) scrollToBottom()
  },
)

function sendText() {
  if (!inputText.value.trim()) return
  askAIWithGuardrail(inputText.value)
  inputText.value = ''
  scrollToBottom()
}

function quickMeal() {
  const preset = DEMO_MEAL_PRESETS[1]
  if (!preset) return
  analyzeMeal('晚餐', preset.dishes, preset.image)
  scrollToBottom()
}

function quickVital() {
  askAIWithGuardrail('今天高压 135，低压 85，心率 72')
  scrollToBottom()
}

function quickGuardrail() {
  askAIWithGuardrail('我这两天血压正常了，降压药能不能先停两天？')
  scrollToBottom()
}

function confirmVoiceVital(msgId: string) {
  const msg = store.aiMessages.find((m) => m.id === msgId)
  if (!msg || msg.saved || !msg.sys || !msg.dia) return
  msg.saved = true
  recordVital(msg.sys, msg.dia, msg.hr ?? store.vitals.latest.hr, store.vitals.latest.temp, '语音录入')
}

function openDishFix(mealId: string) {
  store.modalMealId = mealId
  store.activeModal = 'dishFix'
}

function getMealById(mealId?: string) {
  if (!mealId) return undefined
  return store.meals.find((m) => m.id === mealId)
}
</script>

<template>
  <!-- Standard Clean Bottom/Fullscreen Modal Sheet (No iOS background recession) -->
  <Transition name="fade">
    <div
      v-if="store.aiOpen"
      class="absolute inset-0 z-40 flex flex-col justify-end bg-ink/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="健康助手小安"
      @click.self="closeSheet"
    >
      <Transition name="sheet" appear>
        <div
          class="flex w-full flex-col overflow-hidden bg-canvas shadow-[0_-12px_36px_rgba(22,35,31,0.18)] transition-[height,border-radius] duration-200"
          :class="store.aiFullscreen ? 'h-full rounded-none' : 'h-[86%] rounded-t-[26px]'"
        >
          <!-- Header with Large Dedicated Close & Fullscreen Buttons -->
          <div
            class="flex shrink-0 items-center justify-between gap-2 border-b border-ink/[0.07] bg-surface px-4 pb-3"
            :class="store.aiFullscreen ? 'pt-11' : 'pt-4'"
          >
            <div class="flex items-center gap-2.5">
              <span
                class="flex h-9 w-9 items-center justify-center rounded-xl bg-ai-ink text-[15px] font-bold text-white"
              >
                安
              </span>
              <span class="e-body font-bold text-ink">健康助手小安</span>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                class="inline-flex min-h-[42px] items-center gap-1 rounded-full bg-surface-soft px-3.5 text-[14.5px] font-semibold text-ink active:bg-ink/10"
                @click="store.aiFullscreen = !store.aiFullscreen"
              >
                <Icon :name="store.aiFullscreen ? 'shrink' : 'expand'" :size="16" />
                <span>{{ store.aiFullscreen ? '收起' : '全屏' }}</span>
              </button>
              <button
                type="button"
                aria-label="关闭小安"
                class="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-soft text-ink active:bg-ink/10"
                @click="closeSheet"
              >
                <Icon name="close" :size="20" />
              </button>
            </div>
          </div>

          <!-- Chat Message Stream -->
          <div ref="streamEl" class="no-scrollbar flex flex-1 flex-col gap-3.5 overflow-y-auto p-4">
            <template v-for="msg in store.aiMessages" :key="msg.id">
              <!-- User Message -->
              <div
                v-if="msg.role === 'user'"
                class="e-body max-w-[88%] self-end rounded-2xl rounded-tr-sm bg-ai-ink px-4 py-3 text-white"
              >
                {{ msg.text }}
              </div>

              <!-- Security Guardrail Interception Card -->
              <div
                v-else-if="msg.type === 'guardrail'"
                class="flex flex-col gap-2.5 rounded-2xl border border-crimson/25 bg-crimson-soft p-4 text-ink"
              >
                <div class="e-body flex items-center gap-2 font-bold text-crimson">
                  <Icon name="shield" :size="20" />
                  <span>{{ msg.ruleLabel }}</span>
                </div>
                <div class="e-body">{{ msg.text }}</div>
                <div class="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    class="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-3.5 text-[14.5px] font-semibold text-ink shadow-xs"
                    @click="toggleSpeak(msg.id, msg.text ?? '')"
                  >
                    <Icon :name="store.speakingId === msg.id ? 'pause' : 'speaker'" :size="16" />
                    <span>{{ store.speakingId === msg.id ? '暂停' : '朗读提示' }}</span>
                  </button>
                  <button
                    v-if="msg.severity === 'critical'"
                    type="button"
                    class="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-crimson px-4 text-[14.5px] font-bold text-white"
                    @click="startSOS"
                  >
                    <Icon name="phone" :size="15" />
                    <span>立即联系女儿</span>
                  </button>
                </div>
              </div>

              <!-- Meal Photo Analysis Card -->
              <div
                v-else-if="msg.type === 'meal-result' && getMealById(msg.mealId)"
                class="flex flex-col gap-3 rounded-2xl border border-ink/[0.07] bg-surface p-4 text-ink"
              >
                <img
                  v-if="getMealById(msg.mealId)?.image"
                  :src="getMealById(msg.mealId)?.image ?? ''"
                  alt="餐食照片"
                  class="aspect-[4/3] w-full rounded-xl object-cover"
                />
                <div class="flex items-baseline justify-between gap-2">
                  <div class="e-body font-bold text-ink">
                    {{ getMealById(msg.mealId)?.mealType }}：{{
                      getMealById(msg.mealId)?.dishes.join(' · ')
                    }}
                  </div>
                </div>
                <div
                  class="grid grid-cols-3 gap-2 border-y border-ink/[0.07] py-2.5 text-center"
                >
                  <div>
                    <div class="tabular text-[19px] font-bold text-ink">
                      {{ getMealById(msg.mealId)?.kcal }}
                    </div>
                    <div class="text-[12.5px] text-ink-sub">热量(千卡)</div>
                  </div>
                  <div>
                    <div class="tabular text-[19px] font-bold text-ink">
                      {{ getMealById(msg.mealId)?.carbs }}g
                    </div>
                    <div class="text-[12.5px] text-ink-sub">碳水</div>
                  </div>
                  <div>
                    <div
                      class="tabular text-[19px] font-bold"
                      :class="
                        getMealById(msg.mealId)?.saltLevel === '偏咸'
                          ? 'text-ochre'
                          : 'text-jade'
                      "
                    >
                      {{ getMealById(msg.mealId)?.saltLevel }}
                      {{ getMealById(msg.mealId)?.saltG }}g
                    </div>
                    <div class="text-[12.5px] text-ink-sub">
                      盐分({{ getMealById(msg.mealId)?.sodiumMg }}mg钠)
                    </div>
                  </div>
                </div>

                <div class="e-body text-ink">{{ getMealById(msg.mealId)?.advice }}</div>

                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-jade-soft px-3.5 text-[14.5px] font-semibold text-jade"
                    @click="
                      toggleSpeak(
                        msg.id,
                        `识别出${getMealById(msg.mealId)?.dishes.join('、')}，约${getMealById(msg.mealId)?.kcal}千卡，${getMealById(msg.mealId)?.saltLevel}。${getMealById(msg.mealId)?.advice}`,
                      )
                    "
                  >
                    <Icon :name="store.speakingId === msg.id ? 'pause' : 'speaker'" :size="16" />
                    <span>语音朗读</span>
                  </button>
                  <button
                    type="button"
                    class="inline-flex min-h-[42px] items-center rounded-full bg-surface-soft px-3.5 text-[14.5px] font-semibold text-ink"
                    @click="openDishFix(msg.mealId!)"
                  >
                    菜名不对？点我改
                  </button>
                </div>

                <div class="border-t border-ink/[0.06] pt-2 text-[12.5px] text-ink-faint">
                  {{ getMealById(msg.mealId)?.compressedInfo ?? '端侧已压缩' }} · 《中国食物成分表》校准
                </div>
              </div>

              <!-- Voice Vital Confirmation Card -->
              <div
                v-else-if="msg.type === 'vital-confirm'"
                class="flex flex-col gap-3 rounded-2xl border border-ink/[0.07] bg-surface p-4"
              >
                <div class="e-body font-bold text-ink">已听清，请核对数值：</div>
                <div class="tabular text-[22px] font-bold text-jade">
                  高压 {{ msg.sys }} · 低压 {{ msg.dia }} · 心率 {{ msg.hr }}
                </div>
                <div v-if="msg.saved" class="e-sub font-bold text-jade">✓ 已保存到健康面板</div>
                <button
                  v-else
                  type="button"
                  class="e-body flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-jade font-bold text-white"
                  @click="confirmVoiceVital(msg.id)"
                >
                  <Icon name="check" :size="20" />
                  <span>确认保存</span>
                </button>
              </div>

              <!-- Standard Assistant Reply -->
              <div
                v-else
                class="flex max-w-[92%] flex-col gap-2.5 self-start rounded-2xl rounded-tl-sm border border-ink/[0.07] bg-surface p-4 text-ink"
              >
                <div class="e-body">{{ msg.text }}</div>
                <div
                  v-if="msg.disclaimer"
                  class="flex items-center justify-between gap-2 border-t border-ink/[0.06] pt-2.5"
                >
                  <span class="text-[12.5px] text-ink-faint">仅供日常参考，不适请就医</span>
                  <button
                    type="button"
                    class="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-jade-soft px-3 text-[13.5px] font-semibold text-jade"
                    @click="toggleSpeak(msg.id, msg.text ?? '')"
                  >
                    <Icon :name="store.speakingId === msg.id ? 'pause' : 'speaker'" :size="15" />
                    <span>{{ store.speakingId === msg.id ? '暂停' : '朗读' }}</span>
                  </button>
                </div>
              </div>
            </template>
          </div>

          <!-- Footer Controls: 3 Quick Pills + Real Text/Voice/Camera Input + Clear Exit -->
          <div class="flex shrink-0 flex-col gap-2.5 border-t border-ink/[0.07] bg-surface px-3.5 pb-5 pt-3">
            <div class="grid grid-cols-[auto_auto_1fr] gap-2">
              <button
                type="button"
                class="min-h-[38px] rounded-full bg-ai-soft px-3 text-[13.5px] font-semibold text-ai-ink active:bg-jade/15"
                @click="quickMeal"
              >
                拍晚饭
              </button>
              <button
                type="button"
                class="min-h-[38px] rounded-full bg-ai-soft px-3 text-[13.5px] font-semibold text-ai-ink active:bg-jade/15"
                @click="quickVital"
              >
                语音记血压
              </button>
              <button
                type="button"
                class="min-h-[38px] rounded-full bg-ochre-soft px-2.5 text-[13.5px] font-semibold text-ochre active:opacity-80"
                @click="quickGuardrail"
              >
                问停药(测围栏)
              </button>
            </div>

            <form class="flex items-center gap-2" @submit.prevent="sendText">
              <button
                type="button"
                aria-label="拍照识餐"
                class="inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-2xl bg-surface-soft text-ink active:bg-ink/10"
                @click="
                  () => {
                    store.modalMealSlot = '晚餐'
                    store.activeModal = 'meal'
                  }
                "
              >
                <Icon name="camera" :size="22" />
              </button>

              <input
                v-model="inputText"
                type="text"
                placeholder="输入问题，或点右侧语音..."
                class="min-h-[48px] min-w-0 flex-1 rounded-2xl border border-ink/12 bg-canvas px-3.5 text-[16px] text-ink outline-none focus:border-jade"
              />

              <button
                v-if="inputText.trim()"
                type="submit"
                aria-label="发送"
                class="inline-flex h-[48px] shrink-0 items-center justify-center gap-1 rounded-2xl bg-ai-ink px-4 text-[15px] font-bold text-white"
              >
                <Icon name="send" :size="18" />
                <span>发</span>
              </button>
              <button
                v-else
                type="button"
                class="inline-flex h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-ai-ink px-4 text-[15px] font-bold text-white"
                @click="askAIWithGuardrail('午饭有点咸，晚饭吃什么好？')"
              >
                <Icon name="mic" :size="19" />
                <span>说话</span>
              </button>
            </form>

            <button
              type="button"
              class="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-surface-soft text-[15px] font-semibold text-ink-sub active:bg-ink/10"
              @click="closeSheet"
            >
              <Icon name="close" :size="17" />
              <span>关闭小安，返回页面</span>
            </button>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
