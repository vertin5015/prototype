<script setup lang="ts">
import { ref } from 'vue'
import Icon from './Icon.vue'
import { store, showToast } from '../stores/healthStore'

const step = ref<'select' | 'child-auth' | 'child-code' | 'elder-join'>('select')
const authLoading = ref(false)
const inviteInput = ref('')

function startWeChatLogin() {
  if (authLoading.value) return
  authLoading.value = true
  globalThis.setTimeout(() => {
    authLoading.value = false
    step.value = 'child-code'
    showToast('微信授权成功，已生成专属家庭亲情码')
  }, 450)
}

function copyFamilyCode() {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(store.familyInviteCode.replace(/\s+/g, '')).catch(() => {})
  }
  showToast(`已复制家庭亲情码 ${store.familyInviteCode}，可发给爸妈`)
}

function enterFamilyHome() {
  store.role = 'FAMILY'
  store.familyTab = 'overview'
  store.loggedIn = true
}

function elderScanJoin() {
  store.role = 'ELDER'
  store.elderTab = 'tasks'
  store.loggedIn = true
  showToast(`已加入 ${store.familyOwnerName} 的家庭`)
}

function elderCodeJoin() {
  const digits = inviteInput.value.replace(/\s+/g, '')
  if (digits.length < 6) {
    showToast('请输入子女发来的 6 位数字亲情码')
    return
  }
  store.role = 'ELDER'
  store.elderTab = 'tasks'
  store.loggedIn = true
  showToast(`亲情码验证通过，已加入 ${store.familyOwnerName} 的家庭`)
}
</script>

<template>
  <div class="no-scrollbar flex flex-1 flex-col justify-between overflow-y-auto bg-canvas px-5 pb-8 pt-6">
    <!-- STEP 1: Choose Role -->
    <template v-if="step === 'select'">
      <div class="mt-4 flex flex-col items-center text-center">
        <div
          class="flex h-[84px] w-[84px] items-center justify-center rounded-[28px] bg-jade-soft shadow-[0_8px_22px_rgba(22,155,132,0.14)]"
        >
          <Icon name="xiaoan" :size="60" />
        </div>
        <h1 class="mt-4 text-[28px] font-bold tracking-tight text-ink">安康伴</h1>
        <p class="mt-1.5 text-[15.5px] text-ink-sub">陪伴父母日常健康，家人随时安心</p>
      </div>

      <div class="my-6 flex flex-col gap-4">
        <div class="text-center text-[15px] font-semibold text-ink-sub">请选择您的使用身份</div>

        <!-- Child Role Card -->
        <button
          type="button"
          class="flex items-center justify-between gap-3 rounded-[24px] border border-jade/25 bg-surface p-5 text-left shadow-[0_4px_14px_rgba(35,32,28,0.05)] transition-transform active:scale-[0.99]"
          @click="step = 'child-auth'"
        >
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="text-[21px] font-bold text-ink">我是子女</span>
              <span class="rounded-full bg-jade-soft px-2.5 py-0.5 text-[12px] font-bold text-jade">
                微信登录
              </span>
            </div>
            <p class="mt-1.5 text-[14px] leading-relaxed text-ink-sub">
              用微信一键注册并创建家庭，生成亲情码邀请爸妈加入
            </p>
          </div>
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-jade text-white">
            <Icon name="chevronRight" :size="20" />
          </div>
        </button>

        <!-- Elder Role Card -->
        <button
          type="button"
          class="flex items-center justify-between gap-3 rounded-[24px] border border-ink/[0.08] bg-surface p-5 text-left shadow-[0_4px_14px_rgba(35,32,28,0.05)] transition-transform active:scale-[0.99]"
          @click="step = 'elder-join'"
        >
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="text-[21px] font-bold text-ink">我是长辈</span>
              <span class="rounded-full bg-ochre-soft px-2.5 py-0.5 text-[12px] font-bold text-ochre">
                免注册加入
              </span>
            </div>
            <p class="mt-1.5 text-[14.5px] leading-relaxed text-ink-sub">
              不用自己注册，扫一下子女的亲情码就能加入家庭
            </p>
          </div>
          <div
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-surface-soft text-ink"
          >
            <Icon name="chevronRight" :size="20" />
          </div>
        </button>
      </div>

      <p class="text-center text-[12.5px] leading-relaxed text-ink-faint">
        日常健康记录与起居提醒助手 · 不替代专业医疗诊断
      </p>
    </template>

    <!-- STEP 2A: Child WeChat One-Tap Auth -->
    <template v-else-if="step === 'child-auth'">
      <div>
        <button
          type="button"
          class="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-surface-soft px-3.5 text-[14.5px] font-bold text-ink"
          @click="step = 'select'"
        >
          <span>← 返回重选</span>
        </button>

        <div class="mt-8 text-center">
          <div
            class="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#E6F6EC] text-[#07C160]"
          >
            <Icon name="wechat" :size="38" />
          </div>
          <h2 class="mt-4 text-[23px] font-bold text-ink">子女端微信一键登录</h2>
          <p class="mt-2 text-[14.5px] leading-relaxed text-ink-sub">
            使用微信账号快速创建家庭档案，系统将为您生成专属亲情码，方便把爸妈加入家庭。
          </p>
        </div>

        <div class="mt-7 rounded-[22px] border border-ink/[0.06] bg-surface p-4 text-[14px] text-ink-sub">
          <div class="font-bold text-ink">将获取以下微信授权信息：</div>
          <div class="mt-2 flex items-center gap-2">
            <span class="text-jade">✓</span>
            <span>微信头像与昵称（用于家庭成员显示）</span>
          </div>
          <div class="mt-1.5 flex items-center gap-2">
            <span class="text-jade">✓</span>
            <span>微信服务通知权限（接收长辈漏服与血压提醒）</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        class="mt-6 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#07C160] text-[17px] font-bold text-white shadow-[0_6px_16px_rgba(7,193,96,0.28)] active:opacity-90"
        @click="startWeChatLogin"
      >
        <Icon name="wechat" :size="22" />
        <span>{{ authLoading ? '正在微信授权…' : '微信一键登录' }}</span>
      </button>
    </template>

    <!-- STEP 2A-2: Child Family Code Generated -->
    <template v-else-if="step === 'child-code'">
      <div>
        <div class="mt-3 text-center">
          <div
            class="mx-auto inline-flex items-center gap-1.5 rounded-full bg-jade-soft px-3.5 py-1 text-[13.5px] font-bold text-jade"
          >
            <Icon name="check" :size="15" />
            <span>微信登录成功 · 已创建家庭</span>
          </div>
          <h2 class="mt-3 text-[22px] font-bold text-ink">把亲情码发给爸妈加入家庭</h2>
          <p class="mt-1.5 text-[14px] text-ink-sub">
            爸妈打开小程序点「我是长辈」，扫码或输入下方 6 位码即可自动绑定
          </p>
        </div>

        <div
          class="mt-5 flex flex-col items-center rounded-[24px] border border-ink/[0.06] bg-surface p-6 shadow-[0_4px_16px_rgba(35,32,28,0.05)]"
        >
          <span class="text-[13.5px] font-semibold text-ink-sub">我的家庭亲情码</span>
          <div class="tabular mt-1 text-[34px] font-bold tracking-[0.14em] text-jade">
            {{ store.familyInviteCode }}
          </div>

          <svg
            width="124"
            height="124"
            viewBox="0 0 64 64"
            class="mt-4 rounded-2xl border border-ink/8 bg-canvas p-2.5 text-ink"
          >
            <rect x="4" y="4" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="4" />
            <rect x="10" y="10" width="6" height="6" fill="currentColor" />
            <rect x="42" y="4" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="4" />
            <rect x="48" y="10" width="6" height="6" fill="currentColor" />
            <rect x="4" y="42" width="18" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="4" />
            <rect x="10" y="48" width="6" height="6" fill="currentColor" />
            <rect x="28" y="8" width="6" height="10" fill="currentColor" />
            <rect x="28" y="26" width="8" height="8" fill="currentColor" />
            <rect x="42" y="30" width="8" height="6" fill="currentColor" />
            <rect x="52" y="42" width="8" height="10" fill="currentColor" />
            <rect x="28" y="44" width="12" height="6" fill="currentColor" />
            <rect x="42" y="54" width="8" height="6" fill="currentColor" />
          </svg>

          <button
            type="button"
            class="mt-4 min-h-[42px] rounded-full bg-jade-soft px-5 text-[14.5px] font-bold text-jade active:bg-jade/15"
            @click="copyFamilyCode"
          >
            复制亲情码发给爸妈
          </button>
        </div>
      </div>

      <button
        type="button"
        class="mt-6 min-h-[54px] w-full rounded-2xl bg-jade text-[17px] font-bold text-white shadow-[0_6px_16px_rgba(22,155,132,0.24)]"
        @click="enterFamilyHome"
      >
        进入子女端首页
      </button>
    </template>

    <!-- STEP 2B: Elder Join Family (Added by Child, Zero Complex Registration) -->
    <template v-else>
      <div>
        <button
          type="button"
          class="inline-flex min-h-[42px] items-center gap-1 rounded-full bg-surface-soft px-4 text-[15.5px] font-bold text-ink"
          @click="step = 'select'"
        >
          <span>← 返回重选</span>
        </button>

        <div class="mt-6">
          <h2 class="text-[26px] font-bold leading-snug text-ink">让子女把您加进家庭</h2>
          <p class="mt-2 text-[16.5px] leading-relaxed text-ink-sub">
            不用自己注册账号。请让子女打开手机上的亲情码，您点下面按钮扫一下就行。
          </p>
        </div>

        <button
          type="button"
          class="mt-6 flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl bg-jade text-[19.5px] font-bold text-white shadow-[0_6px_18px_rgba(22,155,132,0.26)] active:scale-[0.99]"
          @click="elderScanJoin"
        >
          <Icon name="scan" :size="24" />
          <span>扫一扫子女的亲情码</span>
        </button>

        <div class="mt-7 rounded-[24px] border border-ink/[0.06] bg-surface p-5">
          <div class="text-[16px] font-bold text-ink">或者输入 6 位家庭亲情码</div>
          <div class="mt-1 text-[14px] text-ink-sub">
            输入子女微信发给您的 6 位数字（演示码：<strong class="tabular text-jade">849206</strong>）
          </div>
          <form class="mt-3.5 flex flex-col gap-3" @submit.prevent="elderCodeJoin">
            <input
              v-model="inviteInput"
              type="tel"
              maxlength="7"
              placeholder="请输入 6 位数字"
              class="tabular min-h-[54px] w-full rounded-2xl border border-ink/15 bg-canvas px-4 text-center text-[22px] font-bold tracking-[0.18em] text-ink outline-none focus:border-jade"
            />
            <button
              type="submit"
              class="min-h-[52px] w-full rounded-2xl border border-jade/20 bg-jade-soft text-[18px] font-bold text-jade active:bg-jade/15"
            >
              加入家庭
            </button>
          </form>
        </div>
      </div>

      <div class="mt-4 text-center text-[13.5px] text-ink-faint">
        加入后，您的饮食、吃药和血压提醒会自动同步给家人
      </div>
    </template>
  </div>
</template>
