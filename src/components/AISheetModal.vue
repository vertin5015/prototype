<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  MEAL_PORTIONS,
  askAIWithGuardrail,
  recordVital,
  setMealPortion,
  toggleSpeak,
  startSOS,
} from '../stores/healthStore'

const inputMode = ref<'voice' | 'text'>('voice')
const inputText = ref('')
const listening = ref(false)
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

function handleVoicePress() {
  if (listening.value) return
  listening.value = true
  globalThis.setTimeout(() => {
    listening.value = false
    askAIWithGuardrail('中午红烧肉有点咸，晚饭吃什么好？')
    scrollToBottom()
  }, 550)
}

function confirmVoiceVital(msgId: string) {
  const msg = store.aiMessages.find((m) => m.id === msgId)
  if (!msg || msg.saved || !msg.sys || !msg.dia) return
  msg.saved = true
  recordVital(msg.sys, msg.dia, msg.hr ?? store.vitals.latest.hr, store.vitals.latest.temp, '语音记录')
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
  <!-- Clean Fixed-Height Companion Sheet (No half/full toggle, single crisp return exit, WeChat voice-first!) -->
  <Transition name="fade">
    <div
      v-if="store.aiOpen"
      class="absolute inset-0 z-40 flex flex-col justify-end bg-ink/38 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="健康管家小安"
      @click.self="closeSheet"
    >
      <Transition name="sheet" appear>
        <div
          class="flex w-full flex-col overflow-hidden bg-canvas shadow-[0_-12px_36px_rgba(35,32,28,0.18)] transition-[height,border-radius] duration-200"
          :class="store.aiFullscreen ? 'h-full rounded-none' : 'h-[90%] rounded-t-[28px]'"
        >
          <!-- Simple Clear Header with compact Fullscreen toggle + Return -->
          <div
            class="flex shrink-0 items-center justify-between gap-2 border-b border-ink/[0.07] bg-surface px-4 pb-3.5"
            :class="store.aiFullscreen ? 'pt-11' : 'pt-3.5'"
          >
            <div class="flex min-w-0 items-center gap-2.5">
              <Icon name="xiaoan" :size="36" />
              <div class="min-w-0">
                <div class="e-body truncate font-bold text-ink">健康管家小安</div>
                <div class="truncate text-[12.5px] text-ink-sub">随时说话，帮您记饮食和血压</div>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                :aria-label="store.aiFullscreen ? '还原窗口' : '放大为全屏'"
                :title="store.aiFullscreen ? '还原窗口' : '放大为全屏'"
                class="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-surface-soft text-ink active:bg-ink/10"
                @click="store.aiFullscreen = !store.aiFullscreen"
              >
                <Icon :name="store.aiFullscreen ? 'shrink' : 'expand'" :size="18" />
              </button>
              <button
                type="button"
                aria-label="返回"
                class="inline-flex min-h-[40px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-surface-soft px-3.5 text-[15px] font-bold text-ink active:bg-ink/10"
                @click="closeSheet"
              >
                <Icon name="close" :size="17" />
                <span>返回</span>
              </button>
            </div>
          </div>

          <!-- Chat Stream -->
          <div ref="streamEl" class="no-scrollbar flex flex-1 flex-col gap-3.5 overflow-y-auto p-4">
            <template v-for="msg in store.aiMessages" :key="msg.id">
              <!-- User Message -->
              <div
                v-if="msg.role === 'user'"
                class="e-body max-w-[86%] self-end rounded-2xl rounded-tr-sm bg-jade px-4 py-3 text-white"
              >
                {{ msg.text }}
              </div>

              <!-- Safety Guidance Card (Warm, Clear, Non-Technical) -->
              <div
                v-else-if="msg.type === 'guardrail'"
                class="flex flex-col gap-2.5 rounded-2xl border border-crimson/25 bg-crimson-soft p-4 text-ink"
              >
                <div class="e-body flex items-center gap-2 font-bold text-crimson">
                  <Icon name="shield" :size="21" />
                  <span>{{ msg.ruleLabel }}</span>
                </div>
                <div class="e-body">{{ msg.text }}</div>
                <div class="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    class="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-4 text-[15px] font-bold text-ink shadow-xs"
                    @click="toggleSpeak(msg.id, msg.text ?? '')"
                  >
                    <Icon :name="store.speakingId === msg.id ? 'pause' : 'play'" :size="15" />
                    <span>{{ store.speakingId === msg.id ? '暂停' : '读给我听' }}</span>
                  </button>
                  <button
                    v-if="msg.severity === 'critical'"
                    type="button"
                    class="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-crimson px-4 text-[15px] font-bold text-white"
                    @click="startSOS"
                  >
                    <Icon name="phone" :size="15" />
                    <span>给女儿打电话</span>
                  </button>
                </div>
              </div>

              <!-- Meal Photo Result Card (Conclusion First, Subordinate Numbers) -->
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
                <div
                  class="e-title font-bold"
                  :class="
                    getMealById(msg.mealId)?.saltLevel === '偏咸' ? 'text-ochre' : 'text-jade'
                  "
                >
                  {{ getMealById(msg.mealId)?.headline }}
                </div>
                <div class="e-body text-ink">
                  {{ getMealById(msg.mealId)?.mealType }}：{{
                    getMealById(msg.mealId)?.dishes.join('、')
                  }}。{{ getMealById(msg.mealId)?.advice }}
                </div>

                <!-- Portion Quick Adjustment: 全吃完 / 吃了一半 / 与家人分食 -->
                <div class="flex flex-col gap-1.5">
                  <div class="text-[13.5px] font-semibold text-ink-sub">这顿吃了多少？（点一下自动重算）</div>
                  <div class="grid grid-cols-3 gap-2">
                    <button
                      v-for="p in MEAL_PORTIONS"
                      :key="p.id"
                      type="button"
                      class="flex min-h-[52px] flex-col items-center justify-center rounded-2xl border px-1.5 py-1.5 text-center transition-colors"
                      :class="
                        getMealById(msg.mealId)?.portion === p.id
                          ? 'border-jade bg-jade text-white shadow-xs'
                          : 'border-ink/10 bg-canvas text-ink active:bg-surface-soft'
                      "
                      @click="setMealPortion(msg.mealId!, p.id)"
                    >
                      <span class="text-[14.5px] font-bold leading-tight">{{ p.label }}</span>
                      <span
                        class="mt-0.5 text-[11.5px]"
                        :class="
                          getMealById(msg.mealId)?.portion === p.id
                            ? 'text-white/85'
                            : 'text-ink-faint'
                        "
                      >
                        {{ p.sub }}
                      </span>
                    </button>
                  </div>
                </div>

                <!-- Subordinate nutrition figures (Live recalculated by portion!) -->
                <div class="tabular rounded-xl bg-canvas px-3 py-2 text-[13.5px] text-ink-sub">
                  实际摄入参考：约 <strong class="text-ink">{{ getMealById(msg.mealId)?.kcal }}</strong> 千卡 · 碳水
                  {{ getMealById(msg.mealId)?.carbs }}g · 盐约
                  <strong
                    :class="
                      getMealById(msg.mealId)?.saltLevel === '偏咸' ? 'text-ochre' : 'text-jade'
                    "
                    >{{ getMealById(msg.mealId)?.saltG }}g</strong
                  >
                </div>

                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-jade-soft px-4 text-[15px] font-bold text-jade"
                    @click="
                      toggleSpeak(
                        msg.id,
                        `${getMealById(msg.mealId)?.headline}。${getMealById(msg.mealId)?.advice}`,
                      )
                    "
                  >
                    <Icon :name="store.speakingId === msg.id ? 'pause' : 'play'" :size="15" />
                    <span>读给我听</span>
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
                  营养估算仅供参考，日常饮食以舒适均衡为主
                </div>
              </div>

              <!-- Voice Vital Confirm Card -->
              <div
                v-else-if="msg.type === 'vital-confirm'"
                class="flex flex-col gap-3 rounded-2xl border border-ink/[0.07] bg-surface p-4"
              >
                <div class="e-body font-bold text-ink">我听清了，帮您核对一下：</div>
                <div class="tabular text-[22px] font-bold text-jade">
                  高压 {{ msg.sys }} · 低压 {{ msg.dia }} · 心率 {{ msg.hr }}
                </div>
                <div v-if="msg.saved" class="e-sub font-bold text-jade">✓ 已记到身体记录里</div>
                <button
                  v-else
                  type="button"
                  class="e-body flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-jade font-bold text-white"
                  @click="confirmVoiceVital(msg.id)"
                >
                  <Icon name="check" :size="20" />
                  <span>没错，保存下来</span>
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
                  <span class="text-[12.5px] text-ink-faint">日常起居参考，不适请就医</span>
                  <button
                    type="button"
                    class="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-jade-soft px-3 text-[14px] font-bold text-jade"
                    @click="toggleSpeak(msg.id, msg.text ?? '')"
                  >
                    <Icon :name="store.speakingId === msg.id ? 'pause' : 'play'" :size="13" />
                    <span>{{ store.speakingId === msg.id ? '暂停' : '听' }}</span>
                  </button>
                </div>
              </div>
            </template>
          </div>

          <!-- WeChat Voice-First Footer (Big "按住说话" center + Camera Left + Keyboard Right) -->
          <div class="flex shrink-0 flex-col gap-2.5 border-t border-ink/[0.07] bg-surface px-3.5 pb-6 pt-3">
            <!-- Natural Everyday Quick Questions (Zero developer prompt words!) -->
            <div class="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                class="min-h-[38px] shrink-0 rounded-full bg-surface-soft px-3.5 text-[14px] font-semibold text-ink active:bg-jade-soft"
                @click="askAIWithGuardrail('晚饭吃什么清淡？')"
              >
                晚饭吃什么清淡
              </button>
              <button
                type="button"
                class="min-h-[38px] shrink-0 rounded-full bg-surface-soft px-3.5 text-[14px] font-semibold text-ink active:bg-jade-soft"
                @click="askAIWithGuardrail('今天高压 135，低压 85，心率 72')"
              >
                刚刚量完血压
              </button>
              <button
                type="button"
                class="min-h-[38px] shrink-0 rounded-full bg-surface-soft px-3.5 text-[14px] font-semibold text-ink active:bg-jade-soft"
                @click="askAIWithGuardrail('这两天血压正常了，降压药能不能少吃半片？')"
              >
                血压正常能少吃药吗
              </button>
            </div>

            <!-- Voice-First Row -->
            <div v-if="inputMode === 'voice'" class="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="拍一拍饭菜"
                class="inline-flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-2xl bg-surface-soft text-jade active:bg-jade-soft"
                @click="
                  () => {
                    store.modalMealSlot = '晚餐'
                    store.activeModal = 'meal'
                  }
                "
              >
                <Icon name="camera" :size="25" />
              </button>

              <button
                type="button"
                class="e-body flex h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl font-bold text-white shadow-[0_4px_12px_rgba(22,155,132,0.24)] transition-colors active:scale-[0.99]"
                :class="listening ? 'bg-jade-hover' : 'bg-jade'"
                @click="handleVoicePress"
              >
                <Icon name="mic" :size="22" />
                <span>{{ listening ? '正在听您说…' : '按住说话' }}</span>
              </button>

              <button
                type="button"
                aria-label="切换打字输入"
                class="inline-flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-2xl bg-surface-soft text-ink-sub active:bg-ink/10"
                @click="inputMode = 'text'"
              >
                <Icon name="keyboard" :size="24" />
              </button>
            </div>

            <!-- Text Input Mode (Secondary Toggle) -->
            <form v-else class="flex items-center gap-2" @submit.prevent="sendText">
              <button
                type="button"
                aria-label="切换语音说话"
                class="inline-flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-2xl bg-jade-soft text-jade"
                @click="inputMode = 'voice'"
              >
                <Icon name="mic" :size="22" />
              </button>
              <input
                v-model="inputText"
                type="text"
                placeholder="打字问小安…"
                class="min-h-[50px] min-w-0 flex-1 rounded-2xl border border-ink/14 bg-canvas px-3.5 text-[16px] text-ink outline-none focus:border-jade"
              />
              <button
                type="submit"
                class="inline-flex h-[50px] shrink-0 items-center justify-center rounded-2xl bg-jade px-4 text-[15.5px] font-bold text-white"
              >
                发送
              </button>
            </form>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
