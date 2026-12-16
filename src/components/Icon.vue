<script setup lang="ts">
/* Rounded Duotone / Filled Humanistic Icons — High legibility for presbyopia */
defineProps<{
  name:
    | 'checkList'
    | 'chart'
    | 'xiaoan'
    | 'phone'
    | 'speaker'
    | 'play'
    | 'pause'
    | 'pill'
    | 'droplet'
    | 'camera'
    | 'mic'
    | 'keyboard'
    | 'moon'
    | 'walk'
    | 'heart'
    | 'settings'
    | 'bell'
    | 'close'
    | 'shield'
    | 'home'
    | 'sliders'
    | 'plus'
    | 'check'
    | 'alert'
    | 'book'
    | 'send'
    | 'utensils'
    | 'chevronRight'
    | 'expand'
    | 'shrink'
    | 'scan'
    | 'wechat'
    | 'watch'
    | 'thermometer'
    | 'glucometer'
    | 'chatBubble'
  size?: number
}>()
</script>

<template>
  <svg
    :width="size ?? 22"
    :height="size ?? 22"
    viewBox="0 0 24 24"
    fill="none"
    class="shrink-0"
    aria-hidden="true"
  >
    <!-- Duotone Clipboard / Today's Tasks -->
    <template v-if="name === 'checkList'">
      <rect x="4" y="3.5" width="16" height="17.5" rx="4" fill="currentColor" fill-opacity="0.18" />
      <rect x="8.5" y="2" width="7" height="3.2" rx="1.6" fill="currentColor" />
      <path
        d="M8.2 12.2l2.4 2.4 5.2-5.2"
        stroke="currentColor"
        stroke-width="2.4"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <line x1="8.2" y1="17.2" x2="15.8" y2="17.2" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" opacity="0.6" />
    </template>

    <!-- Duotone Body Record / Chart -->
    <template v-else-if="name === 'chart'">
      <rect x="3" y="4" width="18" height="16" rx="4" fill="currentColor" fill-opacity="0.16" />
      <rect x="6.5" y="12.5" width="3" height="5" rx="1.5" fill="currentColor" opacity="0.7" />
      <rect x="10.8" y="9.5" width="3" height="8" rx="1.5" fill="currentColor" />
      <rect x="15.1" y="7" width="3" height="10.5" rx="1.5" fill="currentColor" opacity="0.85" />
    </template>

    <!-- Friendly Anthropomorphic Xiao'an Avatar (Smiling Health Companion with Glasses — NO 4-point AI star!) -->
    <template v-else-if="name === 'xiaoan'">
      <circle cx="12" cy="12" r="10.5" fill="#FFF7EB" />
      <!-- Soft hair cap -->
      <path d="M5 10.5C5.5 6.4 8.5 4.2 12 4.2C15.5 4.2 18.5 6.4 19 10.5C17.2 8.7 14.8 7.8 12 7.8C9.2 7.8 6.8 8.7 5 10.5Z" fill="#2A4D46" />
      <!-- Friendly round glasses -->
      <circle cx="9.2" cy="12" r="2.1" fill="#FFFFFF" stroke="#169B84" stroke-width="1.35" />
      <circle cx="14.8" cy="12" r="2.1" fill="#FFFFFF" stroke="#169B84" stroke-width="1.35" />
      <line x1="11.3" y1="12" x2="12.7" y2="12" stroke="#169B84" stroke-width="1.35" />
      <circle cx="9.2" cy="12" r="0.8" fill="#23201C" />
      <circle cx="14.8" cy="12" r="0.8" fill="#23201C" />
      <!-- Warm rosy cheeks -->
      <circle cx="6.8" cy="14.2" r="1.1" fill="#F4A58A" opacity="0.75" />
      <circle cx="17.2" cy="14.2" r="1.1" fill="#F4A58A" opacity="0.75" />
      <!-- Gentle smile -->
      <path d="M9.6 15.8C10.4 16.9 13.6 16.9 14.4 15.8" stroke="#2A4D46" stroke-width="1.5" stroke-linecap="round" />
    </template>

    <!-- Solid Rounded Pill (Duotone Warm Coral + Turquoise) -->
    <template v-else-if="name === 'pill'">
      <g transform="rotate(-45 12 12)">
        <path d="M5 12A7 7 0 0 1 19 12Z" fill="#169B84" />
        <path d="M5 12A7 7 0 0 0 19 12Z" fill="#F29E4C" />
        <rect x="4.5" y="10.8" width="15" height="2.4" fill="#FFFFFF" opacity="0.55" />
      </g>
    </template>

    <!-- Duotone Water Droplet -->
    <template v-else-if="name === 'droplet'">
      <path
        d="M12 2.8C12 2.8 5.2 9.9 5.2 14.6A6.8 6.8 0 0 0 18.8 14.6C18.8 9.9 12 2.8 12 2.8Z"
        fill="#2794B8"
        fill-opacity="0.22"
      />
      <path
        d="M12 4.2C12 4.2 6.5 10.3 6.5 14.4A5.5 5.5 0 0 0 17.5 14.4C17.5 10.3 12 4.2 12 4.2Z"
        fill="#2794B8"
      />
      <path d="M9.6 15.2A2.6 2.6 0 0 0 11.4 17.4" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity="0.85" />
    </template>

    <!-- Duotone Camera -->
    <template v-else-if="name === 'camera'">
      <rect x="2.8" y="6.2" width="18.4" height="13.2" rx="4" fill="currentColor" fill-opacity="0.22" />
      <path d="M8.5 6.2L9.8 4.2C10.2 3.6 10.8 3.3 11.5 3.3H12.5C13.2 3.3 13.8 3.6 14.2 4.2L15.5 6.2H8.5Z" fill="currentColor" />
      <circle cx="12" cy="12.8" r="3.8" fill="currentColor" />
      <circle cx="12" cy="12.8" r="1.7" fill="#FFFFFF" />
    </template>

    <!-- Duotone Utensils (Warm Meal Placeholder) -->
    <template v-else-if="name === 'utensils'">
      <circle cx="12" cy="12" r="9.5" fill="#F29E4C" fill-opacity="0.18" />
      <path d="M8.5 6.5V11.2M7 6.5V10C7 11 7.7 11.7 8.5 11.7C9.3 11.7 10 11 10 10V6.5M8.5 11.7V17.5" stroke="#D46515" stroke-width="1.9" stroke-linecap="round" />
      <path d="M15.2 6.5C13.8 6.5 13 8.2 13 10.2C13 11.6 13.7 12.6 14.8 12.8V17.5H16V6.5H15.2Z" fill="#D46515" />
    </template>

    <!-- Duotone Sleep Moon -->
    <template v-else-if="name === 'moon'">
      <circle cx="12" cy="12" r="9.5" fill="#6878D6" fill-opacity="0.16" />
      <path d="M16.8 14.5A6.2 6.2 0 0 1 9.5 7.2A6.2 6.2 0 1 0 16.8 14.5Z" fill="#5A6BC8" />
      <circle cx="16.2" cy="7.5" r="1.2" fill="#F2B84B" />
    </template>

    <!-- Duotone Walk / Activity -->
    <template v-else-if="name === 'walk'">
      <circle cx="12" cy="12" r="9.5" fill="#169B84" fill-opacity="0.16" />
      <circle cx="13.2" cy="6.6" r="1.9" fill="#169B84" />
      <path
        d="M9.6 17.8L11.4 13.3L9.6 11.4L11.8 9.2L14.8 10.7L16.3 12.8M13.2 13.5L15.4 17.8"
        stroke="#169B84"
        stroke-width="2.1"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </template>

    <!-- Duotone Heart (BP & Heart Rate) -->
    <template v-else-if="name === 'heart'">
      <path
        d="M12 20.5C12 20.5 3.8 15.2 3.8 9.3C3.8 6.3 6.1 4.2 8.8 4.2C10.5 4.2 11.5 5.1 12 6C12.5 5.1 13.5 4.2 15.2 4.2C17.9 4.2 20.2 6.3 20.2 9.3C20.2 15.2 12 20.5 12 20.5Z"
        fill="#E05A4F"
      />
      <path d="M7.5 11.6H9.8L11 9.2L12.8 13.8L14 11.6H16.5" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    </template>

    <!-- Duotone Health Book / Audio News -->
    <template v-else-if="name === 'book'">
      <rect x="3.5" y="4.5" width="17" height="15" rx="3.5" fill="#169B84" fill-opacity="0.18" />
      <path d="M12 5.5V19" stroke="#169B84" stroke-width="1.8" />
      <line x1="6.5" y1="9.2" x2="9.8" y2="9.2" stroke="#169B84" stroke-width="1.9" stroke-linecap="round" />
      <line x1="6.5" y1="12.8" x2="9.8" y2="12.8" stroke="#169B84" stroke-width="1.9" stroke-linecap="round" />
      <line x1="14.2" y1="9.2" x2="17.5" y2="9.2" stroke="#169B84" stroke-width="1.9" stroke-linecap="round" />
      <line x1="14.2" y1="12.8" x2="17.5" y2="12.8" stroke="#169B84" stroke-width="1.9" stroke-linecap="round" />
    </template>

    <!-- Solid Play Triangle -->
    <template v-else-if="name === 'play'">
      <path d="M7.5 5.2C7.5 4.3 8.5 3.8 9.2 4.3L18.4 10.6C19 11 19 12 18.4 12.4L9.2 18.7C8.5 19.2 7.5 18.7 7.5 17.8V5.2Z" fill="currentColor" />
    </template>

    <!-- Solid Pause -->
    <template v-else-if="name === 'pause'">
      <rect x="6" y="4.5" width="4.4" height="15" rx="1.8" fill="currentColor" />
      <rect x="13.6" y="4.5" width="4.4" height="15" rx="1.8" fill="currentColor" />
    </template>

    <!-- Duotone Speaker -->
    <template v-else-if="name === 'speaker'">
      <path d="M11.2 5.2L6.6 9H3.5C2.7 9 2 9.7 2 10.5V13.5C2 14.3 2.7 15 3.5 15H6.6L11.2 18.8C11.9 19.3 12.8 18.8 12.8 18V6C12.8 5.2 11.9 4.7 11.2 5.2Z" fill="currentColor" />
      <path d="M15.8 8.8A4.6 4.6 0 0 1 15.8 15.2" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
      <path d="M18.6 6.2A8.2 8.2 0 0 1 18.6 17.8" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" opacity="0.55" />
    </template>

    <!-- Solid Mic -->
    <template v-else-if="name === 'mic'">
      <rect x="8.5" y="2.5" width="7" height="11.5" rx="3.5" fill="currentColor" />
      <path d="M5.2 10.8V11.6A6.8 6.8 0 0 0 18.8 11.6V10.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
      <line x1="12" y1="18.5" x2="12" y2="21.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
    </template>

    <!-- Keyboard -->
    <template v-else-if="name === 'keyboard'">
      <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8" />
      <circle cx="7" cy="10" r="1.1" fill="currentColor" />
      <circle cx="10.5" cy="10" r="1.1" fill="currentColor" />
      <circle cx="14" cy="10" r="1.1" fill="currentColor" />
      <circle cx="17.5" cy="10" r="1.1" fill="currentColor" />
      <rect x="7.5" y="14" width="9" height="2" rx="1" fill="currentColor" />
    </template>

    <!-- Solid Phone -->
    <template v-else-if="name === 'phone'">
      <path
        d="M20.6 16.5V19.2C20.6 20.3 19.6 21.1 18.5 21C10.8 20.2 4.3 13.8 3.5 6C3.4 4.9 4.2 4 5.3 4H8C9 4 9.8 4.7 10 5.6L10.6 8.3C10.8 9.1 10.4 9.9 9.7 10.3L8.2 11.2C9.5 13.6 11.4 15.5 13.8 16.8L14.7 15.3C15.1 14.6 15.9 14.2 16.7 14.4L19.4 15C20.1 15.2 20.6 15.8 20.6 16.5Z"
        fill="currentColor"
      />
    </template>

    <!-- Duotone Shield -->
    <template v-else-if="name === 'shield'">
      <path d="M12 2.5L4.5 5.6V11.4C4.5 16.3 7.7 20.6 12 22C16.3 20.6 19.5 16.3 19.5 11.4V5.6L12 2.5Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
      <path d="M9 12.2L11 14.2L15.2 10" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
    </template>

    <!-- Duotone Home -->
    <template v-else-if="name === 'home'">
      <path d="M3.5 10.5L12 3.5L20.5 10.5V19.2C20.5 20.1 19.8 20.8 18.9 20.8H5.1C4.2 20.8 3.5 20.1 3.5 19.2V10.5Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" />
      <rect x="9.5" y="13.5" width="5" height="7" rx="1.2" fill="currentColor" />
    </template>

    <!-- Duotone Sliders / Settings -->
    <template v-else-if="name === 'sliders' || name === 'settings'">
      <circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="0.16" />
      <circle cx="12" cy="12" r="3.2" fill="currentColor" />
      <path d="M12 2.8V5.2M12 18.8V21.2M2.8 12H5.2M18.8 12H21.2M5.5 5.5L7.2 7.2M16.8 16.8L18.5 18.5M18.5 5.5L16.8 7.2M7.2 16.8L5.5 18.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
    </template>

    <!-- Duotone Bell -->
    <template v-else-if="name === 'bell'">
      <path d="M18 9A6 6 0 0 0 6 9C6 15.2 3.5 17 3.5 17H20.5C20.5 17 18 15.2 18 9Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" />
      <path d="M10.2 19.8A2 2 0 0 0 13.8 19.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
    </template>

    <!-- Alert Triangle -->
    <template v-else-if="name === 'alert'">
      <path d="M10.6 4.2L2.6 18C2 19 2.7 20.2 3.9 20.2H20.1C21.3 20.2 22 19 21.4 18L13.4 4.2C12.8 3.2 11.2 3.2 10.6 4.2Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" />
      <line x1="12" y1="9.5" x2="12" y2="13.5" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" />
      <circle cx="12" cy="16.8" r="1.2" fill="currentColor" />
    </template>

    <!-- Utility Icons -->
    <template v-else-if="name === 'close'">
      <line x1="17.5" y1="6.5" x2="6.5" y2="17.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
      <line x1="6.5" y1="6.5" x2="17.5" y2="17.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
    </template>
    <template v-else-if="name === 'plus'">
      <line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
      <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" />
    </template>
    <template v-else-if="name === 'check'">
      <polyline points="19.5 6.5 9.5 16.8 4.5 12" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
    </template>
    <template v-else-if="name === 'send'">
      <path d="M21 3L10 14M21 3L14.5 21L10 14L3 9.5L21 3Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
    </template>
    <template v-else-if="name === 'chevronRight'">
      <polyline points="9 6 15 12 9 18" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />
    </template>
    <template v-else-if="name === 'expand'">
      <polyline points="15 4 20 4 20 9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      <polyline points="9 20 4 20 4 15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      <line x1="20" y1="4" x2="14" y2="10" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
      <line x1="4" y1="20" x2="10" y2="14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
    </template>
    <template v-else-if="name === 'shrink'">
      <polyline points="4 14 10 14 10 20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      <polyline points="20 10 14 10 14 4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      <line x1="14" y1="10" x2="20" y2="4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
      <line x1="4" y1="20" x2="10" y2="14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
    </template>
    <template v-else-if="name === 'scan'">
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
      <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
    </template>
    <template v-else-if="name === 'wechat'">
      <path d="M9.5 4.5C5.9 4.5 3 7 3 10.1C3 11.9 4 13.4 5.5 14.4L4.8 16.8L7.4 15.5C8.1 15.7 8.8 15.8 9.5 15.8C9.9 15.8 10.3 15.7 10.7 15.7C10.5 15.1 10.4 14.5 10.4 13.9C10.4 10.9 13 8.5 16.2 8.5C16.4 8.5 16.6 8.5 16.8 8.5C16.1 6.2 13.1 4.5 9.5 4.5Z" fill="currentColor" />
      <path d="M16.2 9.8C13.3 9.8 11 11.7 11 14.1C11 16.5 13.3 18.4 16.2 18.4C16.8 18.4 17.4 18.3 18 18.1L20 19.2L19.5 17.3C20.7 16.5 21.4 15.4 21.4 14.1C21.4 11.7 19.1 9.8 16.2 9.8Z" fill="currentColor" fill-opacity="0.72" />
    </template>
    <!-- Duotone Smart Watch -->
    <template v-else-if="name === 'watch'">
      <rect x="8.5" y="2.2" width="7" height="3.2" rx="1.4" fill="#169B84" fill-opacity="0.45" />
      <rect x="8.5" y="18.6" width="7" height="3.2" rx="1.4" fill="#169B84" fill-opacity="0.45" />
      <rect x="5.5" y="5" width="13" height="14" rx="3.8" fill="#169B84" fill-opacity="0.18" stroke="#169B84" stroke-width="1.9" />
      <path d="M9.5 12H11L12 10L13.2 14L14.2 12H15.2" stroke="#169B84" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    </template>
    <!-- Duotone Thermometer -->
    <template v-else-if="name === 'thermometer'">
      <path d="M14.5 14.2V5.5A2.5 2.5 0 0 0 9.5 5.5V14.2A4.2 4.2 0 1 0 14.5 14.2Z" fill="#E05A4F" fill-opacity="0.18" stroke="#D46515" stroke-width="1.9" />
      <circle cx="12" cy="17.2" r="2.2" fill="#E05A4F" />
      <line x1="12" y1="10.5" x2="12" y2="16" stroke="#E05A4F" stroke-width="2" stroke-linecap="round" />
    </template>
    <!-- Duotone Glucometer -->
    <template v-else-if="name === 'glucometer'">
      <rect x="5.5" y="3" width="13" height="15.5" rx="3.5" fill="#2794B8" fill-opacity="0.18" stroke="#2794B8" stroke-width="1.9" />
      <rect x="8.2" y="5.8" width="7.6" height="5.2" rx="1.4" fill="#2794B8" />
      <circle cx="12" cy="14.6" r="1.4" fill="#2794B8" />
      <rect x="10.4" y="18.5" width="3.2" height="3" rx="0.8" fill="#2794B8" fill-opacity="0.6" />
    </template>
    <!-- Duotone Chat Summary Bubble -->
    <template v-else-if="name === 'chatBubble'">
      <path d="M4.5 5.5C4.5 4.4 5.4 3.5 6.5 3.5H17.5C18.6 3.5 19.5 4.4 19.5 5.5V14.5C19.5 15.6 18.6 16.5 17.5 16.5H10L6 20V16.5H6.5C5.4 16.5 4.5 15.6 4.5 14.5V5.5Z" fill="#169B84" fill-opacity="0.2" stroke="#169B84" stroke-width="1.9" stroke-linejoin="round" />
      <line x1="8.5" y1="8.5" x2="15.5" y2="8.5" stroke="#169B84" stroke-width="2" stroke-linecap="round" />
      <line x1="8.5" y1="12.2" x2="13" y2="12.2" stroke="#169B84" stroke-width="2" stroke-linecap="round" />
    </template>
  </svg>
</template>
