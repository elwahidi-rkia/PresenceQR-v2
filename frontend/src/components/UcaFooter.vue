<script setup>
import { useI18nStore } from '@/stores/i18n'

defineProps({
  compact: { type: Boolean, default: false },
})

const i18n = useI18nStore()
</script>

<template>
  <footer class="uca-footer" :class="{ 'uca-footer-compact': compact }">
    <img class="footer-shape shape-1" src="/uca/footer-shape1.webp" alt="" aria-hidden="true" />
    <img class="footer-shape shape-2" src="/uca/footer-shape2.webp" alt="" aria-hidden="true" />

    <div class="footer-inner">
      <div v-if="!compact" class="footer-grid">
        <div class="footer-brand">
          <img class="footer-logo" src="/uca/logo-white.webp" alt="Université Cadi Ayyad" />
          <div>
            <p class="footer-uni uca-serif">{{ i18n.t.brand.uni }}</p>
            <p class="footer-uni-sub">{{ i18n.t.brand.uniAr }}</p>
            <p class="footer-school">{{ i18n.t.brand.schoolFull }}</p>
          </div>
        </div>

        <div class="footer-col">
          <h4>{{ i18n.t.footer.contact }}</h4>
          <span class="footer-rule"></span>
          <p>{{ i18n.t.brand.location }}</p>
          <p><a href="mailto:ensas@uca.ac.ma">ensas@uca.ac.ma</a></p>
        </div>

        <div class="footer-col">
          <h4>{{ i18n.t.footer.quickAccess }}</h4>
          <span class="footer-rule"></span>
          <ul>
            <li><a href="https://www.uca.ma" target="_blank" rel="noopener">{{ i18n.t.footer.portalLink }} ↗</a></li>
            <li><a href="https://ensas.uca.ma" target="_blank" rel="noopener">{{ i18n.t.footer.ensaLink }} ↗</a></li>
            <li><RouterLink to="/login">{{ i18n.t.login.submit }}</RouterLink></li>
          </ul>
        </div>

        <div class="footer-col">
          <h4>{{ i18n.t.footer.languages }}</h4>
          <span class="footer-rule"></span>
          <div class="footer-langs">
            <button type="button" :class="{ active: i18n.lang === 'fr' }" @click="i18n.setLang('fr')">
              Français
            </button>
            <button type="button" :class="{ active: i18n.lang === 'en' }" @click="i18n.setLang('en')">
              English
            </button>
            <button type="button" :class="{ active: i18n.lang === 'ar' }" @click="i18n.setLang('ar')">
              العربية
            </button>
          </div>
        </div>
      </div>

      <div class="footer-bottom">
        <div class="footer-bottom-brand">
          <img v-if="compact" class="footer-logo-sm" src="/uca/logo-white.webp" alt="UCA" />
          <span>{{ i18n.t.brand.copyright }}</span>
        </div>
        <div v-if="compact" class="footer-bottom-links">
          <a href="https://www.uca.ma" target="_blank" rel="noopener">uca.ma ↗</a>
          <a href="https://ensas.uca.ma" target="_blank" rel="noopener">ensas.uca.ma ↗</a>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.uca-footer {
  position: relative;
  overflow: hidden;
  background: #222020;
  color: rgba(255, 255, 255, 0.82);
  padding: 4.5rem clamp(1.25rem, 5vw, 4rem) 1.5rem;
}
.uca-footer-compact {
  padding: 1.1rem clamp(1.25rem, 3vw, 2rem);
}
.footer-shape {
  position: absolute;
  pointer-events: none;
  opacity: 0.14;
  user-select: none;
}
.shape-1 {
  bottom: 0;
  inset-inline-start: 0;
  width: min(26rem, 45vw);
}
.shape-2 {
  top: 0;
  inset-inline-end: 0;
  width: min(22rem, 38vw);
}
.footer-inner {
  position: relative;
  z-index: 2;
  max-width: 78rem;
  margin: 0 auto;
}
.footer-grid {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr 0.9fr;
  gap: 2.5rem;
  padding-bottom: 2.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}
.footer-brand {
  display: flex;
  align-items: center;
  gap: 1.1rem;
}
.footer-logo {
  width: 4.2rem;
  height: auto;
  flex: none;
}
.footer-logo-sm {
  width: 1.65rem;
  height: auto;
}
.footer-uni {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: #fff;
}
.footer-uni-sub {
  margin: 0.15rem 0 0;
  font-size: 0.92rem;
  color: #c67037;
  font-weight: 600;
}
.footer-school {
  margin: 0.45rem 0 0;
  font-size: 0.84rem;
  color: rgba(255, 255, 255, 0.65);
}
.footer-col h4 {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: #fff;
}
.footer-rule {
  display: block;
  width: 2.2rem;
  height: 3px;
  background: #c67037;
  margin: 0.6rem 0 1rem;
}
.footer-col p {
  margin: 0 0 0.55rem;
  font-size: 0.88rem;
  color: rgba(255, 255, 255, 0.72);
}
.footer-col ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.footer-col a {
  color: rgba(255, 255, 255, 0.78);
  text-decoration: none;
  font-size: 0.88rem;
  transition: color 0.2s;
}
.footer-col a:hover {
  color: #c67037;
}
.footer-langs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}
.footer-langs button {
  padding: 0.35rem 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 2px;
  background: transparent;
  color: rgba(255, 255, 255, 0.85);
  font-size: 0.8rem;
  cursor: pointer;
  transition:
    background 0.2s,
    border-color 0.2s;
}
.footer-langs button:hover,
.footer-langs button.active {
  background: #c67037;
  border-color: #c67037;
  color: #fff;
  font-weight: 600;
}
.footer-bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 1.25rem;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.62);
}
.uca-footer-compact .footer-bottom {
  padding-top: 0;
}
.footer-bottom-brand {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}
.footer-bottom-links {
  display: flex;
  gap: 1.1rem;
}
.footer-bottom-links a {
  color: #e4a173;
  text-decoration: none;
  font-weight: 600;
}
.footer-bottom-links a:hover {
  color: #fff;
}
@media (max-width: 960px) {
  .footer-grid {
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: 600px) {
  .footer-grid {
    grid-template-columns: 1fr;
  }
}
</style>
