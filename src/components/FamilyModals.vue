<script setup lang="ts">
import { ref } from 'vue'
import Icon from './Icon.vue'
import { store, showToast } from '../stores/healthStore'

const name = ref('')
const category = ref<'医嘱用药' | '非处方保健品'>('医嘱用药')
const time = ref('18:30')
const dose = ref('1片')
const note = ref('晚饭后')

function closeModal() {
  store.activeModal = null
}

function submitMed() {
  const clean = name.value.trim()
  if (!clean) return
  store.medications.unshift({
    id: 'm-' + Date.now(),
    name: clean,
    category: category.value,
    time: time.value,
    dose: dose.value,
    note: note.value,
    status: 'PENDING',
    enabled: true,
    takenAt: null,
  })
  name.value = ''
  closeModal()
  showToast('已添加药品并实时同步至老人端')
}

function markAllRead() {
  store.notifications.forEach((n) => (n.read = true))
  closeModal()
}
</script>

<template>
  <Transition name="fade">
    <div
      v-if="store.activeModal === 'addMed' || store.activeModal === 'alerts'"
      class="absolute inset-0 z-50 flex flex-col justify-end bg-ink/42 backdrop-blur-[2px]"
      @click.self="closeModal"
    >
      <Transition name="sheet" appear>
        <div
          class="no-scrollbar flex max-h-[85%] w-full flex-col gap-4 overflow-y-auto rounded-t-[26px] bg-surface px-5 pb-7 pt-5 shadow-2xl"
        >
          <!-- Add Medication Modal -->
          <template v-if="store.activeModal === 'addMed'">
            <div class="flex items-center justify-between">
              <h3 class="text-[19px] font-bold text-ink">代老人添加用药提醒</h3>
              <button
                type="button"
                aria-label="关闭"
                class="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="closeModal"
              >
                <Icon name="close" :size="19" />
              </button>
            </div>

            <form class="flex flex-col gap-3" @submit.prevent="submitMed">
              <div class="flex flex-col gap-1">
                <label class="text-[14px] font-bold text-ink-sub" for="f-med-name"
                  >药品 / 保健品名称</label
                >
                <input
                  id="f-med-name"
                  v-model="name"
                  required
                  placeholder="例如：钙尔奇碳酸钙D3片"
                  class="min-h-[46px] rounded-xl border border-ink/15 bg-canvas px-3.5 text-[15px]"
                />
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div class="flex flex-col gap-1">
                  <label class="text-[14px] font-bold text-ink-sub" for="f-med-cat">分类</label>
                  <select
                    id="f-med-cat"
                    v-model="category"
                    class="min-h-[46px] rounded-xl border border-ink/15 bg-canvas px-3 text-[15px]"
                  >
                    <option value="医嘱用药">医嘱用药</option>
                    <option value="非处方保健品">非处方保健品</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1">
                  <label class="text-[14px] font-bold text-ink-sub" for="f-med-time"
                    >提醒时间</label
                  >
                  <input
                    id="f-med-time"
                    v-model="time"
                    required
                    class="min-h-[46px] rounded-xl border border-ink/15 bg-canvas px-3.5 text-[15px]"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div class="flex flex-col gap-1">
                  <label class="text-[14px] font-bold text-ink-sub" for="f-med-dose"
                    >每次用量</label
                  >
                  <input
                    id="f-med-dose"
                    v-model="dose"
                    required
                    class="min-h-[46px] rounded-xl border border-ink/15 bg-canvas px-3.5 text-[15px]"
                  />
                </div>
                <div class="flex flex-col gap-1">
                  <label class="text-[14px] font-bold text-ink-sub" for="f-med-note"
                    >服法备注</label
                  >
                  <input
                    id="f-med-note"
                    v-model="note"
                    required
                    class="min-h-[46px] rounded-xl border border-ink/15 bg-canvas px-3.5 text-[15px]"
                  />
                </div>
              </div>

              <button
                type="submit"
                class="mt-1 min-h-[50px] w-full rounded-2xl bg-jade text-[16px] font-bold text-white"
              >
                保存并同步至老人端
              </button>
            </form>
          </template>

          <!-- Alert Notification Center -->
          <template v-else-if="store.activeModal === 'alerts'">
            <div class="flex items-center justify-between">
              <h3 class="text-[19px] font-bold text-ink">异常与安全通知中心</h3>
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
                  <strong
                    class="text-[14.5px]"
                    :class="n.read ? 'text-ink' : 'text-crimson'"
                    >{{ n.title }}</strong
                  >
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
        </div>
      </Transition>
    </div>
  </Transition>
</template>
