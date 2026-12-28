<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import QRCode from 'qrcode'
import { useI18nStore } from '@/stores/i18n'
import LangSwitcher from '@/components/LangSwitcher.vue'

const route = useRoute()
const i18n = useI18nStore()
const id = route.params.id

const image = ref('')
const code = ref('')
const qrUrl = ref('')
const erreur = ref('')
const cloturee = ref(false)
const remaining = ref(120)
let pollTimer = null
let tickTimer = null
let cycleStart = Date.now()
const DUREE_CYCLE = 120

const formattedRemaining = computed(() => {
  const s = Math.max(0, remaining.value)
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
})

const copy = computed(() => {
  if (i18n.lang === 'en') {
    return {
      refreshIn: 'Auto-rotates in',
      securityWhy: 'Anti-fraud protection: the QR code & short code rotate every 2 minutes to prevent photo sharing.',
      step1: 'Open phone camera',
      step2: 'Scan the QR code',
      step3: 'Confirm attendance',
    }
  }
  if (i18n.lang === 'ar') {
    return {
      refreshIn: 'يتجدد تلقائياً خلال',
      securityWhy: 'حماية ضد الغش: يتجدد رمز QR والرمز القصير كل دقيقتين لمنع مشاركة الصور.',
      step1: 'افتح كاميرا الهاتف',
      step2: 'امسح رمز QR',
      step3: 'أكّد حضورك',
    }
  }
  return {
    refreshIn: 'Renouvellement dans',
    securityWhy: 'Sécurité anti-fraude : le QR code et le code court changent toutes les 2 minutes pour empêcher le partage de photo.',
    step1: "Ouvrez l'appareil photo",
    step2: 'Scannez le QR code',
    step3: 'Confirmez en 1 clic',
  }
})

const progressPct = computed(() => Math.max(0, Math.min(100, (remaining.value / DUREE_CYCLE) * 100)))
const codeChars = computed(() => (code.value || '------').split(''))

async function charger() {
  try {
    const rep = await fetch(`/api/seances/${id}/qr`)

    if (!rep.ok) {
      const data = await rep.json()
      image.value = ''
      erreur.value = data.message || i18n.t.prof.errQr
      return
    }

    const data = await rep.json()
    const changed = data.code !== code.value
    code.value = data.code
    qrUrl.value = data.url

    if (changed || !image.value) {
      cycleStart = data.expireAt ? data.expireAt - DUREE_CYCLE * 1000 : Date.now()
      image.value = await QRCode.toDataURL(data.url, {
        width: 520,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#1f1916',
          light: '#ffffff',
        },
      })
    }

    if (data.expireAt) {
      remaining.value = Math.max(1, Math.ceil((data.expireAt - Date.now()) / 1000))
    }

    erreur.value = ''
  } catch {
    erreur.value = i18n.t.prof.errBackend
  }
}

async function cloturer() {
  const rep = await fetch(`/api/seances/${id}/cloturer`, { method: 'POST' })
  if (!rep.ok) return (erreur.value = i18n.t.prof.closeFail)
  clearInterval(pollTimer)
  clearInterval(tickTimer)
  image.value = ''
  cloturee.value = true
  erreur.value = i18n.t.prof.closedMsg
}

onMounted(() => {
  charger()
  pollTimer = setInterval(charger, 3000)
  tickTimer = setInterval(() => {
    const elapsed = Math.floor((Date.now() - cycleStart) / 1000)
    const left = DUREE_CYCLE - (elapsed % DUREE_CYCLE)
    remaining.value = left <= 0 ? DUREE_CYCLE : left
  }, 500)
})

onUnmounted(() => {
  clearInterval(pollTimer)
  clearInterval(tickTimer)
})
</script>

<template>
  <main class="qr-stage uca-zellige-charcoal">
    <header class="qr-header">
      <div class="qr-brand">
        <img src="/uca/logo-white.webp" alt="Université Cadi Ayyad" />
        <div>
          <strong class="uca-serif">{{ i18n.t.brand.uni }}</strong>
          <small>{{ i18n.t.brand.school }} · {{ i18n.t.brand.name }}</small>
        </div>
      </div>
      <div class="qr-header-right">
        <span v-if="image" class="live-badge">
          <i></i> {{ i18n.t.prof.qrLive }}
        </span>
        <LangSwitcher variant="dark" />
      </div>
    </header>

    <section class="qr-center">
      <div class="qr-shell" :class="{ closed: cloturee }">
        <div class="qr-top-bar">
          <div>
            <span class="qr-eyebrow">{{ i18n.t.prof.qrSessionNo }} {{ id }}</span>
            <h1 class="uca-serif">{{ i18n.t.prof.qrTitle }}</h1>
          </div>
          <div v-if="image" class="timer-pill">
            <span>{{ copy.refreshIn }}</span>
            <strong>{{ formattedRemaining }}</strong>
          </div>
        </div>

        <!-- Countdown progress track -->
        <div v-if="image" class="countdown-track">
          <div class="countdown-fill" :style="{ width: progressPct + '%' }"></div>
        </div>

        <div v-if="image" class="qr-grid">
          <div class="qr-card-left">
            <div class="qr-frame">
              <img :src="image" alt="QR Code de présence" />
            </div>
            <p v-if="qrUrl" class="qr-url" dir="ltr">{{ qrUrl }}</p>
            <div class="scan-steps">
              <span><b>1</b> {{ copy.step1 }}</span>
              <span><b>2</b> {{ copy.step2 }}</span>
              <span><b>3</b> {{ copy.step3 }}</span>
            </div>
          </div>

          <div class="qr-side">
            <span class="code-label">{{ i18n.t.prof.qrCodeLabel }}</span>
            <div class="code-tiles" dir="ltr">
              <span v-for="(ch, idx) in codeChars" :key="idx" class="code-tile">{{ ch }}</span>
            </div>

            <div class="security-note">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4zM9 12l2 2 4-4" />
              </svg>
              <p>{{ copy.securityWhy }}</p>
            </div>

            <p class="qr-hint">{{ i18n.t.prof.qrInstruction }}</p>

            <div class="qr-buttons">
              <button class="uca-btn close-btn" @click="cloturer">
                {{ i18n.t.prof.closeSession }}
              </button>
              <RouterLink to="/prof/seance" class="uca-btn uca-btn-outline">
                {{ i18n.t.prof.newAnother }}
              </RouterLink>
            </div>
          </div>
        </div>

        <div v-else class="qr-empty">
          <p :class="cloturee ? 'closed-msg' : 'error-msg'">
            {{ erreur || i18n.t.prof.loadingQr }}
          </p>
          <RouterLink to="/prof/seance" class="uca-btn">
            {{ i18n.t.prof.newAnother }}
          </RouterLink>
        </div>
      </div>
    </section>

    <footer class="qr-footer">
      {{ i18n.t.brand.copyright }}
    </footer>
  </main>
</template>

<style scoped>
.qr-stage {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  color: #fff;
  padding: 1.35rem clamp(1.25rem, 4vw, 3rem);
}
.qr-header {
  max-width: 74rem;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 1.15rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
}
.qr-brand {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}
.qr-brand img {
  height: 3.1rem;
  width: auto;
}
.qr-brand strong {
  display: block;
  font-size: 1.15rem;
  color: #fff;
}
.qr-brand small {
  display: block;
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #efb289;
  font-weight: 700;
}
.qr-header-right {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}
.live-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.42rem 0.9rem;
  border-radius: 999px;
  background: rgba(22, 163, 74, 0.18);
  border: 1px solid rgba(74, 222, 128, 0.45);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #bbf7d0;
}
.live-badge i {
  width: 0.52rem;
  height: 0.52rem;
  border-radius: 50%;
  background: #4ade80;
  animation: pulse 1.8s infinite;
}
@keyframes pulse {
  0% { box-shadow: 0 0 0 0 rgba(74, 222, 128, 0.7); }
  70% { box-shadow: 0 0 0 8px rgba(74, 222, 128, 0); }
  100% { box-shadow: 0 0 0 0 rgba(74, 222, 128, 0); }
}
.qr-center {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.75rem 0;
}
.qr-shell {
  width: 100%;
  max-width: 68rem;
  background: #ffffff;
  color: #1f1d1b;
  border-radius: 18px;
  overflow: hidden;
  padding: clamp(1.5rem, 3.5vw, 2.5rem);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.46);
}
.qr-top-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}
.qr-eyebrow {
  display: inline-block;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #c67037;
}
.qr-shell h1 {
  margin: 0.25rem 0 0;
  font-size: clamp(1.65rem, 3vw, 2.35rem);
  color: #1f1d1b;
}
.timer-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.5rem 1rem;
  border-radius: 999px;
  background: #fdf2ea;
  border: 1px solid #efd3bf;
  font-size: 0.84rem;
  color: #6b4328;
  font-weight: 600;
}
.timer-pill strong {
  display: inline-grid;
  place-items: center;
  min-width: 2.3rem;
  padding: 0.15rem 0.45rem;
  border-radius: 999px;
  background: #c67037;
  color: #fff;
  font-variant-numeric: tabular-nums;
}
.countdown-track {
  width: 100%;
  height: 6px;
  background: #efeae3;
  border-radius: 999px;
  overflow: hidden;
  margin-bottom: 2rem;
}
.countdown-fill {
  height: 100%;
  background: linear-gradient(90deg, #c67037, #a54f25);
  border-radius: 999px;
  transition: width 0.45s linear;
}
.qr-grid {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: clamp(1.75rem, 4vw, 3.25rem);
  align-items: center;
}
.qr-card-left {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.1rem;
}
.qr-frame {
  padding: 1rem;
  background: #fff;
  border: 2px solid #e7e2db;
  border-radius: 16px;
  box-shadow: 0 14px 36px rgba(43, 30, 22, 0.08);
}
.qr-frame img {
  width: min(21rem, 72vw);
  height: auto;
  display: block;
}
.qr-url {
  margin: -0.35rem 0 0;
  max-width: min(23rem, 78vw);
  padding: 0.35rem 0.65rem;
  border-radius: 8px;
  background: #f5f3f0;
  border: 1px solid #e7e3dd;
  color: #5c5650;
  font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
  font-size: 0.72rem;
  word-break: break-all;
  text-align: center;
}
.scan-steps {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.6rem;
}
.scan-steps span {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.7rem;
  border-radius: 999px;
  background: #f5f3f0;
  color: #46413c;
  font-size: 0.76rem;
  font-weight: 600;
}
.scan-steps b {
  display: inline-grid;
  place-items: center;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 50%;
  background: #2b1e16;
  color: #fff;
  font-size: 0.68rem;
}
.qr-side {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: start;
}
.code-label {
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #a54f25;
  margin-bottom: 0.65rem;
}
.code-tiles {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.35rem;
}
.code-tile {
  display: inline-grid;
  place-items: center;
  width: clamp(2.65rem, 5vw, 3.6rem);
  height: clamp(3.3rem, 6vw, 4.4rem);
  border-radius: 12px;
  background: #2b1e16;
  color: #f6c7a4;
  border-bottom: 4px solid #c67037;
  font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
  font-size: clamp(1.5rem, 3vw, 2.2rem);
  font-weight: 800;
  box-shadow: 0 8px 18px rgba(43, 30, 22, 0.22);
}
.security-note {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.85rem 1rem;
  border-radius: 12px;
  background: #fdf6f1;
  border: 1px solid #f0d7c5;
  margin-bottom: 1.1rem;
}
.security-note svg {
  width: 1.25rem;
  height: 1.25rem;
  flex: none;
  fill: none;
  stroke: #a54f25;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
  margin-top: 0.1rem;
}
.security-note p {
  margin: 0;
  font-size: 0.85rem;
  color: #5c3a22;
  line-height: 1.5;
}
.qr-hint {
  margin: 0 0 1.4rem;
  font-size: 0.92rem;
  color: #5c5650;
  line-height: 1.6;
}
.qr-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
}
.qr-buttons .uca-btn {
  border-radius: 9px;
}
.close-btn {
  background: #b91c1c;
  border-color: #b91c1c;
}
.qr-empty {
  margin-top: 1.75rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25rem;
}
.closed-msg {
  padding: 0.9rem 1.4rem;
  border-radius: 10px;
  background: #ecfdf3;
  border: 1px solid #b8e3c7;
  color: #15803d;
  font-weight: 700;
}
.error-msg {
  padding: 0.9rem 1.4rem;
  border-radius: 10px;
  background: #fef2f2;
  border: 1px solid #f5c2c2;
  color: #b91c1c;
  font-weight: 600;
}
.qr-footer {
  text-align: center;
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.55);
  padding-top: 0.8rem;
}
@media (max-width: 860px) {
  .qr-grid {
    grid-template-columns: 1fr;
    justify-items: center;
  }
  .qr-side {
    align-items: center;
    text-align: center;
  }
  .code-tiles,
  .qr-buttons {
    justify-content: center;
  }
}
</style>
