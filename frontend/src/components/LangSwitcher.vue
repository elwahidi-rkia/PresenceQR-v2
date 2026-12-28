<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useI18nStore } from '@/stores/i18n'

defineProps({
  variant: { type: String, default: 'light' }, // 'light' | 'dark'
})

const i18n = useI18nStore()
const open = ref(false)
const root = ref(null)

const langs = [
  { code: 'fr', short: 'FR', label: 'Français' },
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'ar', short: 'AR', label: 'العربية' },
]

const current = () => langs.find((l) => l.code === i18n.lang) ?? langs[0]

function select(code) {
  i18n.setLang(code)
  open.value = false
}

function onClickOutside(e) {
  if (root.value && !root.value.contains(e.target)) open.value = false
}

onMounted(() => window.addEventListener('click', onClickOutside))
onUnmounted(() => window.removeEventListener('click', onClickOutside))
</script>

<template>
  <div ref="root" class="lang-switch" :class="`lang-${variant}`">
    <button
      type="button"
      class="lang-trigger"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="open = !open"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
      </svg>
      <span>{{ current().label }}</span>
      <svg class="caret" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>

    <ul v-if="open" class="lang-menu" role="listbox">
      <li v-for="l in langs" :key="l.code">
        <button
          type="button"
          role="option"
          :aria-selected="i18n.lang === l.code"
          :class="{ active: i18n.lang === l.code }"
          @click="select(l.code)"
        >
          <span class="lang-code">{{ l.short }}</span>
          <span>{{ l.label }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.lang-switch {
  position: relative;
  z-index: 40;
}
.lang-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  height: 2.35rem;
  padding: 0 0.85rem;
  border-radius: 2px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.2s,
    border-color 0.2s,
    color 0.2s;
  white-space: nowrap;
}
.lang-trigger svg {
  width: 0.95rem;
  height: 0.95rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.lang-trigger .caret {
  width: 0.8rem;
  height: 0.8rem;
  opacity: 0.8;
}
.lang-light .lang-trigger {
  background: #fff;
  border: 1px solid #dedad4;
  color: #262626;
}
.lang-light .lang-trigger:hover {
  border-color: #c67037;
  color: #c67037;
}
.lang-dark .lang-trigger {
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.35);
  color: #fff;
  backdrop-filter: blur(6px);
}
.lang-dark .lang-trigger:hover {
  background: #c67037;
  border-color: #c67037;
}
.lang-menu {
  position: absolute;
  top: calc(100% + 0.35rem);
  inset-inline-end: 0;
  min-width: 9.5rem;
  margin: 0;
  padding: 0.35rem;
  list-style: none;
  background: #fff;
  border: 1px solid #dedad4;
  border-radius: 2px;
  box-shadow: 0 12px 32px rgba(34, 32, 32, 0.15);
}
.lang-menu button {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.55rem 0.7rem;
  border: 0;
  border-radius: 2px;
  background: transparent;
  color: #262626;
  font-size: 0.84rem;
  font-weight: 500;
  cursor: pointer;
  text-align: start;
  transition:
    background 0.15s,
    color 0.15s;
}
.lang-menu button:hover {
  background: #fdf4ee;
  color: #a54f25;
}
.lang-menu button.active {
  background: #c67037;
  color: #fff;
  font-weight: 700;
}
.lang-code {
  display: inline-grid;
  place-items: center;
  min-width: 1.7rem;
  padding: 0.1rem 0.25rem;
  font-size: 0.68rem;
  font-weight: 700;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.06);
}
.lang-menu button.active .lang-code {
  background: rgba(255, 255, 255, 0.22);
}
</style>
