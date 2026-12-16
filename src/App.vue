<script setup lang="ts">
import { computed } from 'vue'
import Icon from './components/Icon.vue'
import LoginView from './components/LoginView.vue'
import ElderTasksTab from './components/ElderTasksTab.vue'
import ElderPanelTab from './components/ElderPanelTab.vue'
import AISheetModal from './components/AISheetModal.vue'
import ElderModals from './components/ElderModals.vue'
import FamilyView from './components/FamilyView.vue'
import FamilyModals from './components/FamilyModals.vue'
import DeviceCenterModal from './components/DeviceCenterModal.vue'
import {
  store,
  unreadAlertsCount,
  startSOS,
  recordVital,
  triggerMissedMedDemo,
  stopSpeaking,
  showToast,
} from './stores/healthStore'

const activeElder = computed(() => store.elders[store.activeElderIndex] ?? store.elders[0])

function switchRole(role: 'ELDER' | 'FAMILY') {
  stopSpeaking()
  store.loggedIn = true
  store.role = role
  store.aiOpen = false
  store.aiFullscreen = false
  store.activeModal = null
}

function openLoginPage() {
  stopSpeaking()
  store.aiOpen = false
  store.aiFullscreen = false
  store.activeModal = null
  store.loggedIn = false
}

function demoDeviceNormal() {
  store.loggedIn = true
  store.role = 'ELDER'
  store.elderTab = 'panel'
  store.aiOpen = false
  store.activeModal = null
  recordVital(129, 81, 72, 36.5, '已连血压计')
}

function demoDeviceCritical() {
  store.loggedIn = true
  store.role = 'ELDER'
  store.activeModal = null
  recordVital(186, 112, 118, 36.7, '已连血压计')
}

function openAuditForDefense() {
  store.loggedIn = true
  store.role = 'FAMILY'
  store.aiOpen = false
  store.activeModal = 'auditLog'
}

function cycleElder() {
  store.activeElderIndex = (store.activeElderIndex + 1) % store.elders.length
  showToast(`已切换查看：${store.elders[store.activeElderIndex]?.name}`)
}
</script>

<template>
  <div
    class="flex min-h-dvh w-full items-center justify-center bg-canvas md:gap-8 md:bg-stage md:p-6"
    :class="store.cleanMode ? '!bg-[#F1EEE6] !p-4' : ''"
  >
    <button
      v-if="store.cleanMode"
      type="button"
      class="fixed top-4 right-4 z-50 hidden rounded-full bg-ink/85 px-4 py-2 text-[13.5px] font-semibold text-white shadow-lg md:inline-flex"
      @click="store.cleanMode = false"
    >
      退出纯净截图模式
    </button>

    <!-- Desktop Defense / Demo Panel (Outside phone UI so mobile stays 100% pure C-end) -->
    <aside
      v-if="!store.cleanMode"
      class="hidden max-h-[820px] w-[306px] shrink-0 flex-col gap-5 overflow-y-auto rounded-[24px] border border-ink/[0.07] bg-surface p-6 shadow-[0_10px_28px_rgba(35,32,28,0.06)] md:flex"
      aria-label="原型演示控制台"
    >
      <div>
        <h1 class="text-[19px] font-bold tracking-tight text-ink">安康伴 · 小程序原型</h1>
        <p class="mt-1.5 text-[13px] leading-relaxed text-ink-sub">
          松石绿 + 暖米色适老化设计。长辈端与子女端实时联动，手机端打开自动全屏体验。
        </p>
      </div>

      <div class="flex flex-col gap-2 border-t border-ink/[0.07] pt-4">
        <span class="text-[13px] font-semibold text-ink-sub">切换视角</span>
        <div class="grid grid-cols-3 gap-1 rounded-xl bg-surface-soft p-1">
          <button
            type="button"
            class="rounded-lg py-2 text-[13.5px] font-semibold transition-colors"
            :class="!store.loggedIn ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
            @click="openLoginPage"
          >
            登录页
          </button>
          <button
            type="button"
            class="rounded-lg py-2 text-[13.5px] font-semibold transition-colors"
            :class="store.loggedIn && store.role === 'ELDER' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
            @click="switchRole('ELDER')"
          >
            长辈端
          </button>
          <button
            type="button"
            class="rounded-lg py-2 text-[13.5px] font-semibold transition-colors"
            :class="store.loggedIn && store.role === 'FAMILY' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
            @click="switchRole('FAMILY')"
          >
            子女端
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-2 border-t border-ink/[0.07] pt-4">
        <span class="text-[13px] font-semibold text-ink-sub">长辈端字号</span>
        <div class="grid grid-cols-2 gap-1 rounded-xl bg-surface-soft p-1">
          <button
            type="button"
            class="rounded-lg py-2 text-[14px] font-semibold transition-colors"
            :class="store.fontSize === 'standard' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
            @click="store.fontSize = 'standard'"
          >
            标准大字
          </button>
          <button
            type="button"
            class="rounded-lg py-2 text-[14px] font-semibold transition-colors"
            :class="store.fontSize === 'xl' ? 'bg-white text-ink shadow-xs' : 'text-ink-sub'"
            @click="store.fontSize = 'xl'"
          >
            超大字
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-2 border-t border-ink/[0.07] pt-4">
        <span class="text-[13px] font-semibold text-ink-sub">答辩演示场景触发</span>
        <button
          type="button"
          class="flex items-center justify-between rounded-xl border border-ink/[0.07] bg-canvas px-3.5 py-2.5 text-left text-[13.5px] font-medium text-ink hover:bg-jade-soft"
          @click="
            () => {
              store.loggedIn = true
              store.role = 'ELDER'
              store.aiOpen = true
            }
          "
        >
          <span>打开「问小安」语音页</span>
          <span class="text-[12px] text-ink-faint">语音优先</span>
        </button>
        <button
          type="button"
          class="flex items-center justify-between rounded-xl border border-ink/[0.07] bg-canvas px-3.5 py-2.5 text-left text-[13.5px] font-medium text-ink hover:bg-jade-soft"
          @click="demoDeviceNormal"
        >
          <span>模拟血压计自动同步</span>
          <span class="tabular text-[12px] text-ink-faint">129/81</span>
        </button>
        <button
          type="button"
          class="flex items-center justify-between rounded-xl border border-ink/[0.07] bg-canvas px-3.5 py-2.5 text-left text-[13.5px] font-medium text-ink hover:bg-crimson-soft hover:text-crimson"
          @click="demoDeviceCritical"
        >
          <span>模拟危急血压 + 安全拦截</span>
          <span class="tabular text-[12px] text-ink-faint">186/112</span>
        </button>
        <button
          type="button"
          class="flex items-center justify-between rounded-xl border border-ink/[0.07] bg-canvas px-3.5 py-2.5 text-left text-[13.5px] font-medium text-ink hover:bg-ochre-soft hover:text-ochre"
          @click="
            () => {
              store.loggedIn = true
              triggerMissedMedDemo()
            }
          "
        >
          <span>模拟上午漏服提醒</span>
          <span class="text-[12px] text-ink-faint">同步子女端</span>
        </button>
        <button
          type="button"
          class="flex items-center justify-between rounded-xl border border-ink/[0.07] bg-canvas px-3.5 py-2.5 text-left text-[13.5px] font-medium text-ink hover:bg-jade-soft"
          @click="
            () => {
              store.loggedIn = true
              store.activeModal = 'devices'
            }
          "
        >
          <span>打开智能健康设备中心</span>
          <span class="text-[12px] text-ink-faint">手表/血压/血糖</span>
        </button>
        <button
          type="button"
          class="flex items-center justify-between rounded-xl border border-ink/[0.07] bg-canvas px-3.5 py-2.5 text-left text-[13.5px] font-medium text-ink hover:bg-jade-soft"
          @click="openAuditForDefense"
        >
          <span>查看安全围栏审计日志</span>
          <span class="text-[12px] text-ink-faint">论文评测</span>
        </button>
      </div>

      <button
        type="button"
        class="mt-1 min-h-[44px] w-full rounded-xl bg-jade text-[14px] font-bold text-white shadow-[0_4px_12px_rgba(22,155,132,0.2)] hover:bg-jade-hover"
        @click="store.cleanMode = true"
      >
        进入纯净截图模式
      </button>
    </aside>

    <!-- Phone Viewport -->
    <div
      class="relative h-dvh w-full md:h-[830px] md:w-[393px] md:shrink-0 md:rounded-[48px] md:bg-[#24211D] md:p-[9px] md:shadow-[0_24px_60px_rgba(35,32,28,0.16)]"
    >
      <div
        class="relative flex h-full w-full flex-col overflow-hidden bg-canvas md:rounded-[40px]"
        :class="store.role === 'ELDER' && store.fontSize === 'xl' ? 'elder-xl' : ''"
      >
        <!-- Desktop Status Bar -->
        <div
          class="hidden h-11 shrink-0 items-center justify-between bg-surface px-6 pt-2.5 text-[13.5px] font-semibold text-ink md:flex"
          aria-hidden="true"
        >
          <span class="tabular">16:15</span>
          <div class="flex items-center gap-1.5">
            <span class="text-[11.5px]">5G</span>
            <span
              class="inline-block h-[11px] w-[22px] rounded-[3px] border-[1.5px] border-ink p-[1px]"
            >
              <span class="block h-full w-[78%] rounded-[1px] bg-ink" />
            </span>
          </div>
        </div>

        <!-- WeChat Navigation Bar -->
        <header
          class="relative flex h-[54px] shrink-0 items-center justify-between gap-2 border-b border-ink/[0.06] bg-surface px-3.5"
        >
          <!-- Login Page Header (Centered Brand Title + WeChat Capsule) -->
          <template v-if="!store.loggedIn">
            <div class="w-10" />
            <span class="pointer-events-none absolute left-1/2 -translate-x-1/2 text-[17.5px] font-bold text-ink">
              安康伴
            </span>
            <div
              class="hidden h-[30px] w-[76px] items-center justify-evenly rounded-full border border-ink/15 bg-white/90 text-ink md:flex"
              aria-hidden="true"
            >
              <span class="text-[12px] font-bold tracking-widest">•••</span>
              <span class="h-3.5 w-px bg-ink/15" />
              <span class="text-[14px] font-bold">◎</span>
            </div>
          </template>

          <!-- Elder View Header: Centered Title! -->
          <template v-else-if="store.role === 'ELDER'">
            <button
              type="button"
              class="relative z-10 inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-full bg-crimson px-3 text-[14px] font-bold text-white shadow-[0_2px_8px_rgba(214,59,47,0.26)] active:scale-95"
              @click="startSOS"
            >
              <Icon name="phone" :size="15" />
              <span>紧急求助</span>
            </button>

            <span
              class="pointer-events-none absolute left-1/2 -translate-x-1/2 truncate text-[17.5px] font-bold text-ink"
            >
              {{ store.elderTab === 'tasks' ? '今天要做' : '身体记录' }}
            </span>

            <div class="relative z-10 flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-label="更多设置"
                class="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-surface-soft text-ink active:bg-ink/10"
                @click="store.activeModal = 'more'"
              >
                <Icon name="settings" :size="19" />
              </button>
              <div
                class="hidden h-[30px] w-[76px] items-center justify-evenly rounded-full border border-ink/15 bg-white/90 text-ink md:flex"
                aria-hidden="true"
              >
                <span class="text-[12px] font-bold tracking-widest">•••</span>
                <span class="h-3.5 w-px bg-ink/15" />
                <span class="text-[14px] font-bold">◎</span>
              </div>
            </div>
          </template>

          <template v-else>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-full bg-surface-soft px-3 py-1.5 text-[14.5px] font-bold text-ink"
              @click="cycleElder"
            >
              <span>{{ activeElder?.relation }} · {{ activeElder?.name }}</span>
              <span class="text-[12px] font-medium text-ink-sub">切换</span>
            </button>

            <div class="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-label="提醒消息"
                class="relative inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="store.activeModal = 'alerts'"
              >
                <Icon name="bell" :size="19" />
                <span
                  v-if="unreadAlertsCount > 0"
                  class="absolute top-1 right-1 h-2.5 w-2.5 rounded-full border-2 border-surface bg-crimson"
                />
              </button>
              <button
                type="button"
                aria-label="子女端设置"
                class="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-surface-soft text-ink"
                @click="store.activeModal = 'familySettings'"
              >
                <Icon name="settings" :size="19" />
              </button>
              <div
                class="hidden h-[30px] w-[76px] items-center justify-evenly rounded-full border border-ink/15 bg-white/90 text-ink md:flex"
                aria-hidden="true"
              >
                <span class="text-[12px] font-bold tracking-widest">•••</span>
                <span class="h-3.5 w-px bg-ink/15" />
                <span class="text-[14px] font-bold">◎</span>
              </div>
            </div>
          </template>
        </header>

        <!-- Login Page OR Logged-in App Body + Bottom Tabs -->
        <LoginView v-if="!store.loggedIn" />

        <template v-else>
          <!-- Scrollable Content -->
          <main class="no-scrollbar flex-1 overflow-y-auto px-4 pb-8 pt-4">
            <template v-if="store.role === 'ELDER'">
              <ElderTasksTab v-if="store.elderTab === 'tasks'" />
              <ElderPanelTab v-else />
            </template>
            <FamilyView v-else />
          </main>

          <!-- Elder Bottom Bar (Friendly Anthropomorphic Xiao'an Center Button — ZERO 4-point star!) -->
          <nav
            v-if="store.role === 'ELDER'"
            class="relative z-10 grid h-[78px] shrink-0 grid-cols-[1fr_112px_1fr] items-end border-t border-ink/[0.07] bg-surface px-3 pb-3.5 pt-1.5"
            aria-label="长辈端主导航"
          >
            <button
              type="button"
              class="flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[14.5px] font-bold transition-colors"
              :class="store.elderTab === 'tasks' ? 'text-jade' : 'text-ink-faint'"
              @click="store.elderTab = 'tasks'"
            >
              <Icon name="checkList" :size="24" />
              <span>今天</span>
            </button>

            <div class="relative flex h-[52px] items-end justify-center">
              <button
                type="button"
                aria-label="跟小安说话"
                class="absolute bottom-1 flex h-[68px] w-[82px] flex-col items-center justify-center gap-0.5 rounded-[24px] bg-jade text-[13.5px] font-bold text-white shadow-[0_8px_20px_rgba(22,155,132,0.32),0_0_0_4px_#ffffff] transition-transform active:scale-95"
                @click="store.aiOpen = true"
              >
                <Icon name="xiaoan" :size="30" />
                <span>问小安</span>
              </button>
            </div>

            <button
              type="button"
              class="flex h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[14.5px] font-bold transition-colors"
              :class="store.elderTab === 'panel' ? 'text-jade' : 'text-ink-faint'"
              @click="store.elderTab = 'panel'"
            >
              <Icon name="chart" :size="24" />
              <span>记录</span>
            </button>
          </nav>

          <!-- Family Bottom Bar -->
          <nav
            v-else
            class="grid h-[68px] shrink-0 grid-cols-3 border-t border-ink/[0.07] bg-surface px-2 pb-3 pt-1.5"
            aria-label="子女端导航"
          >
            <button
              v-for="tab in [
                { id: 'overview' as const, label: '今天', icon: 'home' as const },
                { id: 'trends' as const, label: '趋势', icon: 'chart' as const },
                { id: 'config' as const, label: '提醒与设置', icon: 'sliders' as const },
              ]"
              :key="tab.id"
              type="button"
              class="flex flex-col items-center justify-center gap-0.5 text-[13px] font-bold transition-colors"
              :class="store.familyTab === tab.id ? 'text-jade' : 'text-ink-faint'"
              @click="store.familyTab = tab.id"
            >
              <Icon :name="tab.icon" :size="22" />
              <span>{{ tab.label }}</span>
            </button>
          </nav>

          <!-- Overlays & Modals -->
          <AISheetModal v-if="store.role === 'ELDER'" />
          <ElderModals />
          <FamilyModals />
          <DeviceCenterModal />
        </template>

        <!-- Toast -->
        <Transition name="fade">
          <div
            v-if="store.toastText"
            class="pointer-events-none absolute top-[66px] right-4 left-4 z-[70] rounded-2xl bg-ink/90 px-4 py-3 text-center text-[15px] font-semibold text-white shadow-lg md:top-[108px]"
          >
            {{ store.toastText }}
          </div>
        </Transition>
      </div>
    </div>
  </div>
</template>
