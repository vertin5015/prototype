<script setup lang="ts">
import { ref } from 'vue'
import Icon from './Icon.vue'
import {
  store,
  connectedDevicesCount,
  syncAllDevices,
  pairNearbyDevice,
  removeDevice,
  showToast,
  type DeviceCategory,
} from '../stores/healthStore'

const scanning = ref(false)
const scanFound = ref(false)

function closeModal() {
  store.activeModal = null
  scanning.value = false
}

function deviceIcon(cat: DeviceCategory) {
  if (cat === 'watch') return 'watch' as const
  if (cat === 'thermometer') return 'thermometer' as const
  if (cat === 'glucometer') return 'glucometer' as const
  return 'heart' as const
}

function startScanNearby() {
  if (scanning.value) return
  scanning.value = true
  scanFound.value = false
  globalThis.setTimeout(() => {
    scanning.value = false
    scanFound.value = true
    showToast(`已搜索到 ${store.nearbyDevices.length} 台附近可用设备`)
  }, 650)
}
</script>

<template>
  <Transition name="fade">
    <div
      v-if="store.activeModal === 'devices'"
      class="absolute inset-0 z-50 flex flex-col justify-end bg-ink/38 backdrop-blur-[2px]"
      @click.self="closeModal"
    >
      <Transition name="sheet" appear>
        <div
          class="no-scrollbar flex max-h-[88%] w-full flex-col gap-4 overflow-y-auto rounded-t-[28px] bg-surface px-5 pb-7 pt-5 shadow-2xl"
        >
          <div class="flex items-center justify-between">
            <div>
              <h3 class="text-[20px] font-bold text-ink">智能健康设备</h3>
              <div class="mt-0.5 text-[13px] text-ink-sub">
                支持血压计、智能手表/手环、体温计、血糖仪
              </div>
            </div>
            <button
              type="button"
              aria-label="关闭"
              class="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-surface-soft text-ink"
              @click="closeModal"
            >
              <Icon name="close" :size="20" />
            </button>
          </div>

          <!-- Connected Devices List -->
          <div class="flex items-center justify-between">
            <span class="text-[14.5px] font-bold text-ink">
              已添加设备（已连 {{ connectedDevicesCount }}/{{ store.devices.length }}）
            </span>
            <button
              type="button"
              class="min-h-[36px] rounded-full bg-jade px-3.5 text-[13.5px] font-bold text-white"
              @click="syncAllDevices"
            >
              一键同步数据
            </button>
          </div>

          <div class="flex flex-col gap-2.5">
            <div
              v-for="dev in store.devices"
              :key="dev.id"
              class="flex flex-col gap-2 rounded-2xl border border-ink/[0.07] bg-canvas p-3.5"
            >
              <div class="flex items-center justify-between gap-2.5">
                <div class="flex min-w-0 items-center gap-2.5">
                  <div
                    class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white shadow-xs"
                  >
                    <Icon :name="deviceIcon(dev.category)" :size="25" />
                  </div>
                  <div class="min-w-0">
                    <div class="truncate text-[15.5px] font-bold text-ink">{{ dev.name }}</div>
                    <div class="text-[12.5px] text-ink-sub">
                      {{ dev.categoryLabel }} · 电量 {{ dev.battery }}%
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  class="min-h-[34px] shrink-0 rounded-full px-3 text-[12.5px] font-bold transition-colors"
                  :class="
                    dev.connected
                      ? 'bg-jade-soft text-jade'
                      : 'bg-surface-soft text-ink-sub'
                  "
                  @click="
                    () => {
                      dev.connected = !dev.connected
                      showToast(dev.connected ? `已重新连接 ${dev.name}` : `已断开 ${dev.name}`)
                    }
                  "
                >
                  {{ dev.connected ? '● 已连接' : '点此重连' }}
                </button>
              </div>

              <div class="flex items-center justify-between border-t border-ink/[0.06] pt-2 text-[12.5px]">
                <span class="text-ink-sub">
                  最近同步（{{ dev.lastSync }}）：<strong class="text-ink">{{ dev.lastReading }}</strong>
                </span>
                <button
                  v-if="store.role === 'FAMILY'"
                  type="button"
                  class="shrink-0 font-semibold text-ink-faint hover:text-crimson"
                  @click="removeDevice(dev.id)"
                >
                  解绑
                </button>
              </div>
            </div>
          </div>

          <!-- Scan & Pair New Nearby Devices (Smart Watch / Glucometer / etc.) -->
          <div class="border-t border-ink/[0.07] pt-3.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[14.5px] font-bold text-ink">搜索附近新设备</span>
              <button
                type="button"
                class="min-h-[36px] rounded-full border border-jade/25 bg-jade-soft px-3.5 text-[13.5px] font-bold text-jade"
                @click="startScanNearby"
              >
                {{ scanning ? '正在搜索附近设备…' : '搜索附近设备' }}
              </button>
            </div>

            <div v-if="scanning" class="mt-3 rounded-2xl bg-canvas p-4 text-center text-[14px] text-ink-sub">
              请打开血压计、智能手表或血糖仪电源并靠近手机…
            </div>

            <div v-else-if="scanFound || store.nearbyDevices.length > 0" class="mt-3 flex flex-col gap-2">
              <div
                v-for="cand in store.nearbyDevices"
                :key="cand.id"
                class="flex items-center justify-between gap-2.5 rounded-2xl border border-dashed border-jade/30 bg-jade-soft/45 p-3"
              >
                <div class="flex min-w-0 items-center gap-2.5">
                  <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white">
                    <Icon :name="deviceIcon(cand.category)" :size="22" />
                  </div>
                  <div class="min-w-0">
                    <div class="truncate text-[14.5px] font-bold text-ink">{{ cand.name }}</div>
                    <div class="text-[12px] text-ink-sub">{{ cand.metrics }}</div>
                  </div>
                </div>
                <button
                  type="button"
                  class="min-h-[36px] shrink-0 rounded-full bg-jade px-3.5 text-[13px] font-bold text-white"
                  @click="pairNearbyDevice(cand.id)"
                >
                  配对连接
                </button>
              </div>
              <div
                v-if="store.nearbyDevices.length === 0"
                class="rounded-2xl bg-canvas p-3 text-center text-[13.5px] text-ink-sub"
              >
                附近发现的设备均已配对完成
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
