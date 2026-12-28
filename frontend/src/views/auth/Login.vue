<script setup>
import { onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { accueils } from '@/router'
import { useI18nStore } from '@/stores/i18n'
import LangSwitcher from '@/components/LangSwitcher.vue'
import UcaFooter from '@/components/UcaFooter.vue'

const route = useRoute()
const router = useRouter()
const i18n = useI18nStore()

const email = ref('')
const motDePasse = ref('')
const seSouvenir = ref(false)
const voir = ref(false)
const chargement = ref(false)
const erreur = ref('')
const succes = ref('')
const champs = reactive({ email: '', mdp: '' })
const fenetre = ref(null)
const scrolled = ref(false)

const icones = {
  cadenas: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  oeil: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM9 12a3 3 0 106 0 3 3 0 10-6 0',
  barre: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM4 4l16 16',
  fleche: 'M4 12h16M14 6l6 6-6 6',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17l2 2 4-5',
  shield: 'M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4zM9 12l2 2 4-4',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
}

function handleScroll() {
  scrolled.value = window.scrollY > 40
}

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
})
onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})

function valider() {
  champs.email = /^\S+@\S+\.\S+$/.test(email.value) ? '' : i18n.t.login.errEmail
  champs.mdp = motDePasse.value ? '' : i18n.t.login.errPwd
  return !champs.email && !champs.mdp
}

async function seConnecter() {
  erreur.value = succes.value = ''
  if (!valider()) return
  chargement.value = true
  try {
    const r = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.value,
        motDePasse: motDePasse.value,
        seSouvenir: seSouvenir.value,
      }),
    })
    if (r.ok) {
      const u = await r.json()
      const q = route.query.retour
      const retour =
        typeof q === 'string' && q.startsWith('/') && !q.startsWith('//') ? q : accueils[u.role]
      router.push(u.doitChanger ? { path: '/mot-de-passe', query: { retour } } : retour)
    } else if (r.status === 401) erreur.value = i18n.t.login.err401
    else if (r.status === 429) erreur.value = i18n.t.login.err429
    else erreur.value = i18n.t.login.errOther
  } catch {
    erreur.value = i18n.t.login.errNet
  } finally {
    chargement.value = false
  }
}
</script>

<template>
  <div class="portal">
    <!-- Floating / Sticky UCA Header -->
    <header class="portal-header" :class="{ scrolled }">
      <div class="header-inner">
        <a href="#top" class="logo-badge" :aria-label="i18n.t.brand.uni">
          <img src="/uca/logo-dark.webp" alt="Université Cadi Ayyad" />
        </a>

        <nav class="header-nav">
          <a href="#top" class="active">{{ i18n.t.nav.overview }}</a>
          <a href="#chiffres">{{ i18n.t.nav.figures }}</a>
          <a href="#campus">{{ i18n.t.nav.campus }}</a>
          <a href="#espaces">{{ i18n.t.nav.features }}</a>
        </nav>

        <div class="header-right">
          <span class="portal-pill">{{ i18n.t.brand.school }} · <strong>{{ i18n.t.brand.name }}</strong></span>
          <LangSwitcher variant="light" />
        </div>
      </div>
    </header>

    <!-- Full-Bleed UCA Hero + Institutional Sign-In Card -->
    <section id="top" class="hero">
      <div class="hero-overlay"></div>
      <div class="hero-inner">
        <div class="hero-copy">
          <span class="hero-eyebrow">{{ i18n.t.login.eyebrow }}</span>
          <h1 class="uca-serif">
            {{ i18n.t.login.heroTitle }}
            <span>{{ i18n.t.login.heroAccent }}</span>
          </h1>
          <span class="uca-bar"></span>
          <p>{{ i18n.t.login.heroDesc }}</p>

          <div class="hero-features">
            <span><svg viewBox="0 0 24 24"><path :d="icones.qr" /></svg>{{ i18n.t.login.pill1 }}</span>
            <span><svg viewBox="0 0 24 24"><path :d="icones.shield" /></svg>{{ i18n.t.login.pill2 }}</span>
            <span><svg viewBox="0 0 24 24"><path :d="icones.clock" /></svg>{{ i18n.t.login.pill3 }}</span>
          </div>
        </div>

        <form class="login-card" novalidate @submit.prevent="seConnecter">
          <div class="login-card-head">
            <img src="/uca/logo-dark.webp" alt="UCA" class="card-logo" />
            <div>
              <span class="card-eyebrow">{{ i18n.t.brand.name }}</span>
              <h2 class="uca-serif">{{ i18n.t.login.cardTitle }}</h2>
            </div>
          </div>
          <p class="card-sub">{{ i18n.t.login.cardSub }}</p>

          <label for="email">{{ i18n.t.login.emailLabel }}</label>
          <div class="field" :class="{ invalid: champs.email }">
            <svg viewBox="0 0 24 24"><path :d="icones.mail" /></svg>
            <input
              id="email"
              v-model.trim="email"
              type="email"
              autocomplete="username"
              :placeholder="i18n.t.login.emailPlaceholder"
              :aria-invalid="!!champs.email"
              aria-describedby="e-email"
            />
          </div>
          <small id="e-email" class="field-err">{{ champs.email }}</small>

          <label for="mdp">{{ i18n.t.login.passwordLabel }}</label>
          <div class="field" :class="{ invalid: champs.mdp }">
            <svg viewBox="0 0 24 24"><path :d="icones.cadenas" /></svg>
            <input
              id="mdp"
              v-model="motDePasse"
              :type="voir ? 'text' : 'password'"
              autocomplete="current-password"
              :placeholder="i18n.t.login.passwordPlaceholder"
              :aria-invalid="!!champs.mdp"
              aria-describedby="e-mdp"
            />
            <button
              type="button"
              class="eye-btn"
              :aria-label="voir ? i18n.t.login.hidePassword : i18n.t.login.showPassword"
              @click="voir = !voir"
            >
              <svg viewBox="0 0 24 24"><path :d="voir ? icones.barre : icones.oeil" /></svg>
            </button>
          </div>
          <small id="e-mdp" class="field-err">{{ champs.mdp }}</small>

          <div class="login-options">
            <label class="remember">
              <input v-model="seSouvenir" type="checkbox" />
              {{ i18n.t.login.remember }}
            </label>
            <button type="button" class="forgot-link" @click="fenetre.showModal()">
              {{ i18n.t.login.forgot }}
            </button>
          </div>

          <p v-if="erreur" class="alert-err" role="alert">{{ erreur }}</p>
          <p v-if="succes" class="alert-ok" role="status">{{ succes }}</p>

          <button class="uca-btn submit-btn" :disabled="chargement">
            <span>{{ chargement ? i18n.t.login.loading : i18n.t.login.submit }}</span>
            <svg class="arrow-icon" viewBox="0 0 24 24"><path :d="icones.fleche" /></svg>
          </button>
        </form>
      </div>
    </section>

    <!-- UCA Signature KPI Strip -->
    <section id="chiffres" class="kpi-section">
      <div class="container">
        <p class="kpi-heading">{{ i18n.t.login.kpiTitle }}</p>
        <div class="kpi-grid">
          <div class="kpi-item">
            <strong class="uca-serif">122K+</strong>
            <span>{{ i18n.t.login.kpiStudents }}</span>
          </div>
          <div class="kpi-item">
            <strong class="uca-serif">1 794</strong>
            <span>{{ i18n.t.login.kpiFaculty }}</span>
          </div>
          <div class="kpi-item">
            <strong class="uca-serif">21</strong>
            <span>{{ i18n.t.login.kpiInstitutions }}</span>
          </div>
          <div class="kpi-item">
            <strong class="uca-serif">3</strong>
            <span>{{ i18n.t.login.kpiLanguages }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- UCA Campus & Innovation Editorial Cards -->
    <section id="campus" class="campus-section">
      <div class="container">
        <div class="section-head">
          <span class="section-eyebrow">{{ i18n.t.login.campusEyebrow }}</span>
          <h2 class="uca-serif">{{ i18n.t.login.campusTitle }}</h2>
          <span class="uca-bar uca-bar-center"></span>
        </div>

        <div class="editorial-grid">
          <article class="editorial-card">
            <div class="card-media">
              <img src="/uca/news-digital.png" alt="UCA Digital Innovation" />
            </div>
            <div class="card-body">
              <span class="card-tag">{{ i18n.t.login.campus1Tag }}</span>
              <h3 class="uca-serif">{{ i18n.t.login.campus1Title }}</h3>
              <p>{{ i18n.t.login.campus1Desc }}</p>
            </div>
          </article>

          <article class="editorial-card">
            <div class="card-media">
              <img src="/uca/campus-clubs.webp" alt="UCA Student Life" />
            </div>
            <div class="card-body">
              <span class="card-tag">{{ i18n.t.login.campus2Tag }}</span>
              <h3 class="uca-serif">{{ i18n.t.login.campus2Title }}</h3>
              <p>{{ i18n.t.login.campus2Desc }}</p>
            </div>
          </article>

          <article class="editorial-card">
            <div class="card-media">
              <img src="/uca/ensa-m.jpg" alt="ENSA Campus UCA" />
            </div>
            <div class="card-body">
              <span class="card-tag">{{ i18n.t.login.campus3Tag }}</span>
              <h3 class="uca-serif">{{ i18n.t.login.campus3Title }}</h3>
              <p>{{ i18n.t.login.campus3Desc }}</p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Signature UCA Split Zellige Section (Light / Terracotta) -->
    <section id="espaces" class="split-section">
      <div class="split-panel uca-zellige-light">
        <span class="split-eyebrow">{{ i18n.t.login.splitStudentEyebrow }}</span>
        <h2 class="uca-serif">{{ i18n.t.login.splitStudentTitle }}</h2>
        <span class="uca-bar"></span>
        <p>{{ i18n.t.login.splitStudentDesc }}</p>
      </div>
      <div class="split-panel split-dark uca-zellige-dark">
        <span class="split-eyebrow light">{{ i18n.t.login.splitProfEyebrow }}</span>
        <h2 class="uca-serif">{{ i18n.t.login.splitProfTitle }}</h2>
        <span class="uca-bar bar-light"></span>
        <p>{{ i18n.t.login.splitProfDesc }}</p>
      </div>
    </section>

    <!-- Pre-footer Terracotta CTA Banner (exact UCA pattern) -->
    <section class="cta-wrap">
      <div class="cta-banner">
        <div class="cta-overlay"></div>
        <div class="cta-content">
          <span class="cta-eyebrow">{{ i18n.t.login.ctaEyebrow }}</span>
          <h2 class="uca-serif">{{ i18n.t.login.ctaTitle }}</h2>
          <a href="#top" class="uca-btn uca-btn-white">
            <span>{{ i18n.t.login.submit }}</span>
            <span>↗</span>
          </a>
        </div>
      </div>
    </section>

    <UcaFooter />

    <dialog ref="fenetre" class="uca-dialog" aria-labelledby="oubli">
      <span class="card-eyebrow">{{ i18n.t.brand.uni }}</span>
      <h2 id="oubli" class="uca-serif">{{ i18n.t.login.forgotTitle }}</h2>
      <p>{{ i18n.t.login.forgotDesc }}</p>
      <button type="button" class="uca-btn" @click="fenetre.close()">{{ i18n.t.login.close }}</button>
    </dialog>
  </div>
</template>

<style scoped>
.portal {
  min-height: 100vh;
  background: var(--uca-bg);
  color: var(--uca-text);
}

/* Header with hanging UCA logo badge */
.portal-header {
  position: sticky;
  top: 0;
  inset-inline: 0;
  z-index: 50;
  background: rgba(255, 255, 255, 0.98);
  border-bottom: 1px solid #e6e2dc;
  box-shadow: 0 2px 14px rgba(34, 32, 32, 0.06);
  transition:
    background 0.3s ease,
    box-shadow 0.3s ease;
}
.portal-header.scrolled {
  background: #ffffff;
  box-shadow: 0 6px 24px rgba(34, 32, 32, 0.1);
}
.header-inner {
  max-width: 82rem;
  margin: 0 auto;
  padding: 0 clamp(1rem, 4vw, 3rem);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  min-height: 4.9rem;
}
.logo-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  padding: 0.4rem 0.75rem;
  align-self: center;
  transition: padding 0.25s ease;
}
.portal-header.scrolled .logo-badge {
  padding: 0.3rem 0.75rem;
}
.logo-badge img {
  height: 3.35rem;
  width: auto;
  transition: height 0.25s ease;
}
.portal-header.scrolled .logo-badge img {
  height: 3rem;
}
.header-nav {
  display: flex;
  align-items: center;
  gap: 1.75rem;
}
.header-nav a {
  position: relative;
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 500;
  color: #333333;
  padding: 0.35rem 0;
  transition: color 0.2s;
}
.portal-header.scrolled .header-nav a {
  color: #333333;
}
.header-nav a::after {
  content: '';
  position: absolute;
  bottom: 0;
  inset-inline-start: 0;
  width: 0;
  height: 2px;
  background: #c67037;
  transition: width 0.25s ease;
}
.header-nav a:hover::after,
.header-nav a.active::after {
  width: 100%;
}
.header-nav a:hover {
  color: #c67037;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}
.portal-pill {
  font-size: 0.78rem;
  letter-spacing: 0.04em;
  color: #444;
  padding: 0.35rem 0.75rem;
  border: 1px solid #dedad4;
  background: #faf9f7;
  border-radius: 2px;
  white-space: nowrap;
}
.portal-pill strong {
  color: #a54f25;
}
.portal-header.scrolled .portal-pill {
  color: #444;
  border-color: #dedad4;
  background: #faf9f7;
}
.portal-header.scrolled .portal-pill strong {
  color: #a54f25;
}

/* Full-bleed Hero */
.hero {
  position: relative;
  min-height: min(86vh, 800px);
  display: flex;
  align-items: center;
  padding: 4.5rem clamp(1.25rem, 4vw, 3rem) 4rem;
  background: url('/uca/hero-presidency.jpg') center / cover no-repeat;
}
.hero-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    115deg,
    rgba(24, 18, 15, 0.86) 0%,
    rgba(34, 24, 19, 0.72) 52%,
    rgba(34, 24, 19, 0.62) 100%
  );
}
.hero-inner {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 78rem;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1.15fr minmax(0, 27rem);
  gap: clamp(2rem, 5vw, 5rem);
  align-items: center;
}
.hero-eyebrow {
  display: inline-block;
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #efb289;
  margin-bottom: 1rem;
}
.hero-copy h1 {
  margin: 0;
  font-size: clamp(2.35rem, 4.6vw, 4.1rem);
  font-weight: 700;
  line-height: 1.08;
  color: #ffffff;
}
.hero-copy h1 span {
  display: block;
  color: #f0b186;
  font-style: italic;
}
.hero-copy p {
  max-width: 34rem;
  margin: 1.25rem 0 1.75rem;
  font-size: 1.05rem;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.86);
}
.hero-features {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
}
.hero-features span {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.45rem 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(6px);
  color: #fff;
  font-size: 0.82rem;
  font-weight: 600;
}
.hero-features svg {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: #f0b186;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* Sign-In Card */
.login-card {
  width: 100%;
  background: #ffffff;
  border-top: 4px solid #c67037;
  border-radius: 2px;
  padding: clamp(1.6rem, 3vw, 2.35rem);
  box-shadow: 0 28px 65px rgba(0, 0, 0, 0.36);
  display: flex;
  flex-direction: column;
}
.login-card-head {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  margin-bottom: 0.5rem;
}
.card-logo {
  height: 3rem;
  width: auto;
  flex: none;
}
.card-eyebrow {
  display: block;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #c67037;
}
.login-card h2 {
  margin: 0.1rem 0 0;
  font-size: 1.75rem;
  color: #262626;
}
.card-sub {
  margin: 0 0 1.25rem;
  font-size: 0.88rem;
  color: #666360;
}
.login-card label {
  font-size: 0.82rem;
  font-weight: 600;
  color: #262626;
}
.field {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-top: 0.35rem;
  padding: 0 0.85rem;
  background: #faf9f7;
  border: 1px solid #dedad4;
  border-radius: 2px;
  color: #8a8682;
  transition:
    border-color 0.2s,
    background 0.2s,
    box-shadow 0.2s;
}
.field:focus-within {
  background: #fff;
  border-color: #c67037;
  box-shadow: 0 0 0 3px rgba(198, 112, 55, 0.14);
}
.field.invalid {
  border-color: #9e2a2b;
}
.field svg {
  width: 1.05rem;
  height: 1.05rem;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.field input {
  flex: 1;
  min-width: 0;
  height: 2.85rem;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: 0.95rem;
  color: #262626;
}
.eye-btn {
  border: 0;
  background: none;
  padding: 0.25rem;
  display: flex;
  color: inherit;
  cursor: pointer;
}
.field-err {
  min-height: 1.15rem;
  font-size: 0.75rem;
  color: #9e2a2b;
  margin-bottom: 0.2rem;
}
.login-options {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin: 0.25rem 0 0.75rem;
}
.remember {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  font-weight: 500 !important;
  color: #555 !important;
}
.remember input {
  accent-color: #c67037;
}
.forgot-link {
  border: 0;
  background: none;
  padding: 0;
  color: #a54f25;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}
.forgot-link:hover {
  text-decoration: underline;
}
.alert-err {
  margin: 0 0 0.65rem;
  padding: 0.6rem 0.85rem;
  border-inline-start: 3px solid #9e2a2b;
  background: #fdecec;
  color: #9e2a2b;
  font-size: 0.83rem;
}
.alert-ok {
  margin: 0 0 0.65rem;
  padding: 0.6rem 0.85rem;
  border-inline-start: 3px solid #166534;
  background: #ebf7ef;
  color: #166534;
  font-size: 0.83rem;
}
.submit-btn {
  width: 100%;
  margin-top: 0.4rem;
  padding: 0.9rem;
}
.arrow-icon {
  width: 1.05rem;
  height: 1.05rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
html[dir='rtl'] .arrow-icon {
  transform: scaleX(-1);
}

/* KPI Strip */
.container {
  max-width: 78rem;
  margin: 0 auto;
  padding: 0 clamp(1.25rem, 4vw, 3rem);
}
.kpi-section {
  background: #ffffff;
  border-bottom: 1px solid #e4e0da;
  padding: 3.5rem 0;
}
.kpi-heading {
  text-align: center;
  margin: 0 0 2rem;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #666360;
}
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.kpi-item {
  text-align: center;
  padding: 0.5rem 1.25rem;
  border-inline-end: 1px solid #e6e2dc;
}
.kpi-item:last-child {
  border-inline-end: 0;
}
.kpi-item strong {
  display: block;
  font-size: clamp(2.1rem, 3.6vw, 3.1rem);
  font-weight: 700;
  line-height: 1.1;
  color: #c67037;
}
.kpi-item span {
  display: block;
  margin-top: 0.45rem;
  font-size: 0.88rem;
  font-weight: 600;
  color: #333;
}

/* Editorial Cards */
.campus-section {
  padding: 4.5rem 0;
  background: #f5f4f2;
}
.section-head {
  text-align: center;
  margin-bottom: 2.75rem;
}
.section-eyebrow {
  display: block;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #c67037;
  margin-bottom: 0.4rem;
}
.section-head h2 {
  margin: 0;
  font-size: clamp(1.9rem, 3.2vw, 2.75rem);
  color: #262626;
}
.editorial-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.6rem;
}
.editorial-card {
  background: #ffffff;
  border: 1px solid #dedad4;
  display: flex;
  flex-direction: column;
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease;
}
.editorial-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 16px 36px rgba(34, 32, 32, 0.1);
}
.card-media {
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #e9e6e0;
}
.card-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.55s ease;
}
.editorial-card:hover .card-media img {
  transform: scale(1.06);
}
.card-body {
  padding: 1.45rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}
.card-tag {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: #c67037;
}
.card-body h3 {
  margin: 0;
  font-size: 1.25rem;
  line-height: 1.3;
  color: #262626;
}
.card-body p {
  margin: 0;
  font-size: 0.9rem;
  color: #666360;
}

/* Split Zellige Band */
.split-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
}
.split-panel {
  padding: clamp(3rem, 6vw, 5.5rem) clamp(1.5rem, 6vw, 5rem);
  border-top: 1px solid #e6e2dc;
}
.split-eyebrow {
  display: block;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #c67037;
  margin-bottom: 0.5rem;
}
.split-eyebrow.light {
  color: #f6d5be;
}
.split-panel h2 {
  margin: 0;
  font-size: clamp(1.85rem, 3vw, 2.5rem);
  color: #262626;
}
.split-panel p {
  max-width: 30rem;
  margin: 1.2rem 0 0;
  font-size: 0.98rem;
  color: #555;
  line-height: 1.7;
}
.split-dark {
  color: #fff;
  border-top: 0;
}
.split-dark h2 {
  color: #fff;
}
.split-dark p {
  color: rgba(255, 255, 255, 0.88);
}
.bar-light {
  background: #fff;
}

/* Pre-Footer Terracotta Banner */
.cta-wrap {
  background: #222020;
  padding: 0 clamp(1.25rem, 4vw, 3rem);
}
.cta-banner {
  position: relative;
  max-width: 78rem;
  margin: 0 auto;
  transform: translateY(-2.5rem);
  border-radius: 6px;
  overflow: hidden;
  background: url('/uca/newsletter-bg.webp') center / cover no-repeat;
  box-shadow: 0 20px 45px rgba(0, 0, 0, 0.25);
}
.cta-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, rgba(165, 79, 37, 0.94), rgba(198, 112, 55, 0.86));
}
.cta-content {
  position: relative;
  z-index: 2;
  padding: clamp(2.2rem, 4vw, 3.2rem) clamp(1.5rem, 4vw, 3.5rem);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
}
.cta-eyebrow {
  display: block;
  width: 100%;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: #fbe6d6;
  margin-bottom: -1rem;
}
.cta-content h2 {
  margin: 0;
  max-width: 40rem;
  font-size: clamp(1.45rem, 2.6vw, 2.15rem);
  color: #fff;
  line-height: 1.25;
}

/* Dialog */
.uca-dialog {
  max-width: min(26rem, 92vw);
  border: 0;
  border-top: 4px solid #c67037;
  border-radius: 2px;
  padding: 2rem;
  color: #262626;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.25);
}
.uca-dialog::backdrop {
  background: rgba(34, 32, 32, 0.6);
  backdrop-filter: blur(3px);
}
.uca-dialog h2 {
  margin: 0.25rem 0 0.75rem;
  font-size: 1.6rem;
}
.uca-dialog p {
  margin: 0 0 1.4rem;
  font-size: 0.94rem;
  color: #555;
}

@media (max-width: 1024px) {
  .header-nav,
  .portal-pill {
    display: none;
  }
  .hero-inner {
    grid-template-columns: 1fr;
    gap: 2.25rem;
  }
  .login-card {
    max-width: 28rem;
  }
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.5rem 0;
  }
  .kpi-item:nth-child(2) {
    border-inline-end: 0;
  }
  .editorial-grid {
    grid-template-columns: 1fr;
  }
  .split-section {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 600px) {
  .hero {
    padding-top: 6.5rem;
  }
  .logo-badge img {
    height: 3.1rem;
  }
  .kpi-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
