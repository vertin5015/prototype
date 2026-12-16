<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  showToast,
  pushTopicArticleToElder,
  sendFamilyVoiceReminder,
  type MedFrequency,
} from '../stores/healthStore'

const qaFilter = ref<'all' | 'attention'>('all')
const filteredQALogs = computed(() =>
  qaFilter.value === 'all'
    ? store.qaLogs
    : store.qaLogs.filter((l) => l.level !== 'normal'),
)

const name = ref('')
const category = ref<'医嘱用药' | '保健品'>('医嘱用药')
const frequency = ref<MedFrequency>('每天一次')
const times = ref<string[]>(['08:00'])
const dose = ref('1片')
const note = ref('饭后温水服')

const TIME_SLOTS = ['08:00', '12:30', '16:30', '20:00']

const isEditing = computed(() => Boolean(store.editingMedId))

watch(
  () => [store.activeModal, store.editingMedId],
  ([modal, editId]) => {
    if (modal !== 'medForm') return
    if (editId) {
      const med = store.medications.find((m) => m.id === editId)
      if (med) {
        name.value = med.name
        category.value = med.category
        frequency.value = med.frequency
        times.value = [...med.times]
        dose.value = med.dose
        note.value = med.note
        return
      }
    }
    name.value = ''
    category.value = '医嘱用药'
    frequency.value = '每天一次'
    times.value = ['18:30']
    dose.value = '1片'
    note.value = '晚饭后'
  },
)

function closeModal() {
  store.activeModal = null
  store.editingMedId = null
}

function scanPillBoxDemo() {
  name.value = '钙尔奇碳酸钙D3片'
  category.value = '保健品'
  dose.value = '1片'
  note.value = '晚饭后温水服'
  showToast('已识别药盒：钙尔奇碳酸钙D3片')
}

function selectFrequency(f: MedFrequency) {
  frequency.value = f
  if (f === '早晚各一次') {
    times.value = ['08:00', '20:00']
  } else if (times.value.length === 0) {
    times.value = ['08:00']
  }
}

function toggleTimeSlot(t: string) {
  if (times.value.includes(t)) {
    if (times.value.length > 1) {
      times.value = times.value.filter((x) => x !== t)
    }
  } else {
    times.value = [...times.value, t].sort()
  }
}

function submitMed() {
  const clean = name.value.trim()
  if (!clean) return
  const elderRel = store.elders[store.activeElderIndex]?.relation ?? '妈妈'

  if (store.editingMedId) {
    const med = store.medications.find((m) => m.id === store.editingMedId)
    if (med) {
      med.name = clean
      med.category = category.value
      med.frequency = frequency.value
      med.times = [...times.value]
      med.dose = dose.value
      med.note = note.value
    }
    closeModal()
    showToast(`已更新并同步到${elderRel}手机`)
  } else {
    store.medications.unshift({
      id: 'm-' + Date.now(),
      name: clean,
      category: category.value,
      frequency: frequency.value,
      times: [...times.value],
      dose: dose.value,
      note: note.value,
      status: 'PENDING',
      enabled: true,
      takenAt: null,
    })
    closeModal()
    showToast(`已同步到${elderRel}手机`)
  }
}

function deleteCurrentMed() {
  if (!store.editingMedId) return
  store.medications = store.medications.filter((m) => m.id !== store.editingMedId)
  closeModal()
  showToast('已删除此用药提醒')
}

function markAllRead() {
  store.notifications.forEach((n) => (n.read = true))
  closeModal()
}
</script>

<template>
  <Transition name="fade">
    <div
      v-if="
        store.activeModal === 'medForm' ||
        store.activeModal === 'alerts' ||
        store.activeModal === 'familySettings' ||
        store.activeModal === 'auditLog' ||
        store.activeModal === 'qaLogs'
      "
      class="absolute inset-0 z-50 flex flex-col justify-end bg-ink/38 backdrop-blur-[2px]"
      @click.self="closeModal"
    >
      <Transition name="sheet" appear>
        <div
          class="no-scrollbar flex max-h-[86%] w-full flex-col gap-4 overflow-y-auto rounded-t-[28px] bg-surface px-5 pb-7 pt-5 shadow-2xl"
        >
          <!-- 1. Add / Edit Medication (No native <select>, pill-box camera icon, frequency + multi-time, hidden bottom delete) -->
          <template v-if="store.activeModal === 'medForm'">
            <div class="flex items-center justify-between">
              <h3 class="text-[19px] font-bold text-ink">
                {{ isEditing ? '编辑用药' : '添加用药' }}
              </h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="19" />
              </button>
            </div>

            <form class="flex flex-col gap-3.5" @submit.prevent="submitMed">
              <!-- Drug Name + Camera Scan Pill Box Icon -->
              <div class="flex flex-col gap-1.5">
                <label class="text-[14px] font-bold text-ink-sub" for="f-med-name">药品名称</label>
                <div class="relative flex items-center">
                  <input
                    id="f-med-name"
                    v-model="name"
                    required
                    placeholder="输入药名，或点右侧拍药盒"
                    class="min-h-[48px] w-full rounded-2xl border border-ink/14 bg-canvas py-2 pl-3.5 pr-12 text-[15.5px] outline-none focus:border-jade"
                  />
                  <button
                    type="button"
                    title="拍药盒自动填写"
                    aria-label="拍药盒自动填写"
                    class="absolute right-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-jade-soft text-jade active:bg-jade/20"
                    @click="scanPillBoxDemo"
                  >
                    <Icon name="camera" :size="19" />
                  </button>
                </div>
              </div>

              <!-- Side-by-side Pill Selector (No native HTML <select>!) -->
              <div class="flex flex-col gap-1.5">
                <span class="text-[14px] font-bold text-ink-sub">分类</span>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    v-for="cat in (['医嘱用药', '保健品'] as const)"
                    :key="cat"
                    type="button"
                    class="min-h-[44px] rounded-xl border text-[15px] font-bold transition-colors"
                    :class="
                      category === cat
                        ? 'border-jade bg-jade-soft text-jade'
                        : 'border-ink/10 bg-canvas text-ink-sub'
                    "
                    @click="category = cat"
                  >
                    {{ cat }}
                  </button>
                </div>
              </div>

              <!-- Frequency + Multiple Time Slots -->
              <div class="flex flex-col gap-1.5">
                <span class="text-[14px] font-bold text-ink-sub">服药频率</span>
                <div class="grid grid-cols-3 gap-1.5">
                  <button
                    v-for="freq in (['每天一次', '早晚各一次', '隔天一次'] as const)"
                    :key="freq"
                    type="button"
                    class="min-h-[40px] rounded-xl text-[13.5px] font-semibold transition-colors"
                    :class="
                      frequency === freq ? 'bg-jade text-white' : 'bg-surface-soft text-ink-sub'
                    "
                    @click="selectFrequency(freq)"
                  >
                    {{ freq }}
                  </button>
                </div>
              </div>

              <div class="flex flex-col gap-1.5">
                <span class="text-[14px] font-bold text-ink-sub">提醒时间（可多选）</span>
                <div class="grid grid-cols-4 gap-1.5">
                  <button
                    v-for="t in TIME_SLOTS"
                    :key="t"
                    type="button"
                    class="tabular min-h-[40px] rounded-xl border text-[14px] font-bold transition-colors"
                    :class="
                      times.includes(t)
                        ? 'border-jade bg-jade-soft text-jade'
                        : 'border-ink/10 bg-canvas text-ink-sub'
                    "
                    @click="toggleTimeSlot(t)"
                  >
                    {{ t }}
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div class="flex flex-col gap-1">
                  <label class="text-[14px] font-bold text-ink-sub" for="f-med-dose">每次用量</label>
                  <input
                    id="f-med-dose"
                    v-model="dose"
                    required
                    class="min-h-[44px] rounded-xl border border-ink/14 bg-canvas px-3.5 text-[15px]"
                  />
                </div>
                <div class="flex flex-col gap-1">
                  <label class="text-[14px] font-bold text-ink-sub" for="f-med-note">服法备注</label>
                  <input
                    id="f-med-note"
                    v-model="note"
                    required
                    class="min-h-[44px] rounded-xl border border-ink/14 bg-canvas px-3.5 text-[15px]"
                  />
                </div>
              </div>

              <button
                type="submit"
                class="mt-1 min-h-[52px] w-full rounded-2xl bg-jade text-[16px] font-bold text-white shadow-[0_4px_12px_rgba(22,155,132,0.22)]"
              >
                保存提醒
              </button>

              <!-- Safe Bottom Delete Option Only When Editing -->
              <button
                v-if="isEditing"
                type="button"
                class="mt-2 min-h-[42px] w-full rounded-xl text-[14px] font-semibold text-crimson active:bg-crimson-soft"
                @click="deleteCurrentMed"
              >
                删除此用药提醒
              </button>
            </form>
          </template>

          <!-- 2. Notification Center -->
          <template v-else-if="store.activeModal === 'alerts'">
            <div class="flex items-center justify-between">
              <h3 class="text-[19px] font-bold text-ink">家人提醒消息</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="19" />
              </button>
            </div>

            <div class="flex flex-col gap-2.5">
              <div
                v-for="n in store.notifications"
                :key="n.id"
                class="rounded-2xl p-3.5"
                :class="n.read ? 'bg-canvas' : 'bg-crimson-soft'"
              >
                <div class="flex items-center justify-between gap-2">
                  <strong class="text-[14.5px]" :class="n.read ? 'text-ink' : 'text-crimson'">{{
                    n.title
                  }}</strong>
                  <span class="text-[12px] text-ink-sub">{{ n.time }}</span>
                </div>
                <div class="mt-1 text-[13.5px] leading-relaxed text-ink">{{ n.detail }}</div>
              </div>
            </div>

            <button
              type="button"
              class="min-h-[48px] w-full rounded-2xl bg-surface-soft text-[15px] font-bold text-ink"
              @click="markAllRead"
            >
              全部标为已读
            </button>
          </template>

          <!-- 3. Family Top-Right Settings Drawer (Tucks Privacy/AES-256, Audit Log & Role Switch cleanly!) -->
          <template v-else-if="store.activeModal === 'familySettings'">
            <div class="flex items-center justify-between">
              <h3 class="text-[19px] font-bold text-ink">更多设置</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="19" />
              </button>
            </div>

            <div class="rounded-2xl bg-canvas p-4">
              <div class="flex items-center gap-2 text-[15px] font-bold text-jade">
                <Icon name="shield" :size="19" />
                <span>隐私与数据安全</span>
              </div>
              <p class="mt-1.5 text-[13px] leading-relaxed text-ink-sub">
                长辈的血压、用药清单、手机号与求助位置均采用应用层加密存储（AES-256-GCM），并严格校验亲情绑定权限，防止他人越权查看。
              </p>
            </div>

            <button
              type="button"
              class="flex min-h-[50px] w-full items-center justify-between rounded-2xl bg-canvas px-4 text-[15px] font-bold text-ink"
              @click="store.activeModal = 'auditLog'"
            >
              <span>查看小安建议安全守护记录</span>
              <span class="text-[13px] font-semibold text-jade">{{ store.guardrailLogs.length }} 条</span>
            </button>

            <button
              type="button"
              class="min-h-[50px] w-full rounded-2xl border border-jade/20 bg-jade-soft text-[15.5px] font-bold text-jade"
              @click="
                () => {
                  closeModal()
                  store.role = 'ELDER'
                }
              "
            >
              切换到长辈端视角
            </button>

            <button
              type="button"
              class="min-h-[46px] w-full rounded-2xl bg-surface-soft text-[14.5px] font-semibold text-ink-sub"
              @click="
                () => {
                  closeModal()
                  store.loggedIn = false
                }
              "
            >
              退出登录 / 返回身份选择页
            </button>
          </template>

          <!-- 5. Full Elder <-> Xiao'an QA Review Log Modal -->
          <template v-else-if="store.activeModal === 'qaLogs'">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-[19px] font-bold text-ink">妈妈与小安问答记录</h3>
                <div class="mt-0.5 text-[12.5px] text-ink-sub">
                  完整留存对话日志，方便子女审查并及时关心
                </div>
              </div>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="19" />
              </button>
            </div>

            <div class="grid grid-cols-2 gap-1 rounded-xl bg-surface-soft p-1">
              <button
                type="button"
                class="min-h-[38px] rounded-lg text-[13.5px] font-semibold"
                :class="qaFilter === 'all' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
                @click="qaFilter = 'all'"
              >
                全部记录 ({{ store.qaLogs.length }})
              </button>
              <button
                type="button"
                class="min-h-[38px] rounded-lg text-[13.5px] font-semibold"
                :class="qaFilter === 'attention' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
                @click="qaFilter = 'attention'"
              >
                需关注 ({{ store.qaLogs.filter((l) => l.level !== 'normal').length }})
              </button>
            </div>

            <div class="flex flex-col gap-3">
              <div
                v-for="item in filteredQALogs"
                :key="item.id"
                class="flex flex-col gap-2 rounded-2xl border p-3.5"
                :class="
                  item.level === 'alert'
                    ? 'border-crimson/25 bg-crimson-soft/60'
                    : item.level === 'attention'
                      ? 'border-ochre/25 bg-ochre-soft/65'
                      : 'border-ink/[0.07] bg-canvas'
                "
              >
                <div class="flex items-center justify-between gap-2 text-[12px]">
                  <span class="font-semibold text-ink-sub">{{ item.time }}</span>
                  <div class="flex items-center gap-1.5">
                    <span class="rounded-full bg-white px-2 py-0.5 font-bold text-jade">
                      {{ item.topic }}
                    </span>
                    <span
                      v-if="item.level !== 'normal'"
                      class="font-bold"
                      :class="item.level === 'alert' ? 'text-crimson' : 'text-ochre'"
                    >
                      {{ item.level === 'alert' ? '高危关注' : '建议留意' }}
                    </span>
                  </div>
                </div>
                <div class="text-[14px] font-bold text-ink">妈妈问：“{{ item.question }}”</div>
                <div class="text-[13.5px] leading-relaxed text-ink-sub">
                  小安答：{{ item.answer }}
                </div>
                <div class="flex flex-wrap gap-2 pt-0.5">
                  <button
                    type="button"
                    class="min-h-[30px] rounded-full bg-white px-3 text-[12px] font-bold text-jade shadow-xs"
                    @click="pushTopicArticleToElder(item.topic)"
                  >
                    推「{{ item.topic }}」语音科普
                  </button>
                  <button
                    v-if="item.level !== 'normal'"
                    type="button"
                    class="min-h-[30px] rounded-full bg-white px-3 text-[12px] font-bold text-ochre shadow-xs"
                    @click="
                      sendFamilyVoiceReminder(`妈，刚看到您问了${item.topic}的事，有空咱们电话细聊呀。`)
                    "
                  >
                    发语音叮嘱
                  </button>
                </div>
              </div>
            </div>
          </template>

          <!-- 4. Guardrail Audit Log Modal (Cleanly accessible from Settings or Desktop Defense Bar) -->
          <template v-else-if="store.activeModal === 'auditLog'">
            <div class="flex items-center justify-between">
              <h3 class="flex items-center gap-1.5 text-[18px] font-bold text-ink">
                <Icon name="shield" :size="19" class="text-jade" />
                <span>健康建议安全守护记录</span>
              </h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="19" />
              </button>
            </div>
            <div class="text-[13px] text-ink-sub">
              记录小安每次回复的安全核验情况，杜绝医疗诊断与私自调药误导：
            </div>
            <div class="divide-y divide-ink/[0.07]">
              <div
                v-for="log in store.guardrailLogs"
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
                <div class="text-[12.5px] text-ink">规则：{{ log.rule }}</div>
              </div>
            </div>
          </template>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
