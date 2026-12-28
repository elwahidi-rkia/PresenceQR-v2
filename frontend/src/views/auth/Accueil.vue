<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18nStore } from '@/stores/i18n'
import LangSwitcher from '@/components/LangSwitcher.vue'
import UcaFooter from '@/components/UcaFooter.vue'
import './auth.css'

const router = useRouter()
const i18n = useI18nStore()
const u = ref(null)

onMounted(async () => {
  const r = await fetch('/api/auth/moi', {
    credentials: 'include',
  })
  if (r.ok) u.value = await r.json()
})

async function deconnexion() {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  })
  router.push('/login')
}
</script>

<template>
  <div class="auth-shell">
    <header class="auth-topbar">
      <div class="auth-brand">
        <img src="/uca/logo-dark.webp" alt="Université Cadi Ayyad" />
        <span class="auth-brand-text">
          <strong>{{ i18n.t.brand.name }}</strong>
          <small>{{ i18n.t.brand.school }} · {{ i18n.t.brand.uni }}</small>
        </span>
      </div>
      <div class="auth-topbar-actions">
        <LangSwitcher variant="light" />
        <button class="saas-logout-btn" @click="deconnexion">
          {{ i18n.t.nav.logout }}
        </button>
      </div>
    </header>

    <main class="workspace-main">
      <section class="workspace-hero">
        <div class="workspace-hero-inner">
          <div class="workspace-hero-copy">
            <span class="workspace-pill">
              <i></i>
              {{ u?.role === 'administrateur' ? i18n.t.accueil.eyebrowAdmin : i18n.t.accueil.eyebrowProf }}
            </span>
            <h1 class="uca-serif">
              {{ i18n.t.accueil.welcome }} <span v-if="u">{{ u.nom }}</span>
            </h1>
            <p v-if="u">
              {{ u.role === 'administrateur' ? i18n.t.accueil.descAdmin : i18n.t.accueil.descProf }}
            </p>
          </div>
          <div v-if="u" class="workspace-role-card">
            <span class="role-label">{{ i18n.t.accueil.roleLabel }}</span>
            <strong>{{ i18n.t.accueil.roles[u.role] ?? u.role }}</strong>
            <small>{{ u.email }}</small>
          </div>
        </div>
      </section>

      <section class="workspace-body">
        <div class="workspace-stats">
          <article class="ws-stat">
            <span class="ws-stat-icon">
              <svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17l2 2 4-5" /></svg>
            </span>
            <div>
              <strong>2 min</strong>
              <small>Rotation QR</small>
            </div>
          </article>
          <article class="ws-stat">
            <span class="ws-stat-icon ok">
              <svg viewBox="0 0 24 24"><path d="M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4zM9 12l2 2 4-4" /></svg>
            </span>
            <div>
              <strong>100 %</strong>
              <small>Horodatage serveur</small>
            </div>
          </article>
          <article class="ws-stat">
            <span class="ws-stat-icon warm">
              <svg viewBox="0 0 24 24"><path d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2" /></svg>
            </span>
            <div>
              <strong>{{ i18n.lang.toUpperCase() }}</strong>
              <small>{{ i18n.t.brand.school }}</small>
            </div>
          </article>
        </div>

        <div class="workspace-grid">
          <article v-if="u?.role === 'enseignant'" class="ws-card featured">
            <div class="ws-card-media">
              <img src="/uca/news-digital.png" alt="" />
              <span class="ws-tag">{{ i18n.t.nav.createSession }}</span>
            </div>
            <div class="ws-card-body">
              <h2>{{ i18n.t.accueil.createSession }}</h2>
              <p>{{ i18n.t.accueil.createSessionDesc }}</p>
              <div class="ws-card-actions">
                <RouterLink to="/prof/seance" class="ws-btn-primary">
                  {{ i18n.t.prof.createBtn }} ↗
                </RouterLink>
                <RouterLink to="/prof/qr/9" class="ws-btn-ghost">
                  QR Live #9
                </RouterLink>
              </div>
            </div>
          </article>

          <article class="ws-card">
            <div class="ws-card-media">
              <img src="/uca/campus-clubs.webp" alt="" />
              <span class="ws-tag subtle">{{ i18n.t.password.title }}</span>
            </div>
            <div class="ws-card-body">
              <h2>{{ i18n.t.accueil.security }}</h2>
              <p>{{ i18n.t.accueil.securityDesc }}</p>
              <div class="ws-card-actions">
                <RouterLink to="/mot-de-passe" class="ws-btn-ghost">
                  {{ i18n.t.profile.changePwdBtn }}
                </RouterLink>
              </div>
            </div>
          </article>
        </div>
      </section>
    </main>

    <UcaFooter compact />
  </div>
</template>

<style scoped>
.workspace-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #f7f6f4;
}
.saas-logout-btn {
  padding: 0.55rem 1rem;
  border-radius: 9px;
  border: 1px solid #f0d2d2;
  background: #fff;
  color: #9e2a2b;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background 0.16s,
    border-color 0.16s;
}
.saas-logout-btn:hover {
  background: #fef2f2;
  border-color: #e4a8a8;
}
.workspace-hero {
  padding: 1.85rem clamp(1.25rem, 4vw, 3rem) 0;
}
.workspace-hero-inner {
  max-width: 74rem;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 1.75rem;
  padding: clamp(1.75rem, 3.5vw, 2.5rem);
  border-radius: 18px;
  color: #fff;
  background:
    linear-gradient(115deg, rgba(28, 22, 19, 0.94) 0%, rgba(43, 30, 22, 0.86) 58%, rgba(165, 79, 37, 0.72) 100%),
    url('/uca/hero-presidency.jpg') center / cover no-repeat;
  box-shadow: 0 16px 38px rgba(34, 24, 19, 0.16);
}
.workspace-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.28rem 0.78rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.11);
  border: 1px solid rgba(255, 255, 255, 0.24);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #f6d5be;
}
.workspace-pill i {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background: #4ade80;
}
.workspace-hero h1 {
  margin: 0.7rem 0 0.45rem;
  font-size: clamp(1.75rem, 3.2vw, 2.5rem);
  color: #fff;
  line-height: 1.12;
}
.workspace-hero p {
  max-width: 38rem;
  margin: 0;
  font-size: 0.94rem;
  color: rgba(255, 255, 255, 0.84);
}
.workspace-role-card {
  min-width: 14rem;
  padding: 1.1rem 1.3rem;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}
.role-label {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #f3c4a2;
}
.workspace-role-card strong {
  font-size: 1.2rem;
  color: #fff;
}
.workspace-role-card small {
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.76);
}
.workspace-body {
  max-width: 74rem;
  width: 100%;
  margin: 0 auto;
  padding: 1.35rem clamp(1.25rem, 4vw, 3rem) 3rem;
  display: flex;
  flex-direction: column;
  gap: 1.35rem;
}
.workspace-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}
.ws-stat {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  padding: 1rem 1.2rem;
  background: #fff;
  border: 1px solid #e7e3dd;
  border-radius: 14px;
  box-shadow: 0 2px 10px rgba(25, 22, 18, 0.035);
}
.ws-stat-icon {
  display: grid;
  place-items: center;
  width: 2.6rem;
  height: 2.6rem;
  border-radius: 11px;
  background: #fdf2ea;
  color: #a54f25;
  flex: none;
}
.ws-stat-icon.ok {
  background: #ecfdf3;
  color: #15803d;
}
.ws-stat-icon.warm {
  background: #f5f3f0;
  color: #2b1e16;
}
.ws-stat-icon svg {
  width: 1.2rem;
  height: 1.2rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.85;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.ws-stat strong {
  display: block;
  font-size: 1.2rem;
  font-weight: 800;
  color: #1f1d1b;
}
.ws-stat small {
  display: block;
  font-size: 0.78rem;
  color: #706962;
  font-weight: 500;
}
.workspace-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr));
  gap: 1.25rem;
}
.ws-card {
  background: #fff;
  border: 1px solid #e7e3dd;
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 2px 12px rgba(25, 22, 18, 0.04);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}
.ws-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 28px rgba(25, 22, 18, 0.08);
}
.ws-card.featured {
  border-color: #e6c6af;
}
.ws-card-media {
  position: relative;
  height: 11.5rem;
  overflow: hidden;
}
.ws-card-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.ws-tag {
  position: absolute;
  top: 0.85rem;
  inset-inline-start: 0.85rem;
  padding: 0.28rem 0.72rem;
  border-radius: 999px;
  background: #c67037;
  color: #fff;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.ws-tag.subtle {
  background: rgba(31, 29, 27, 0.82);
}
.ws-card-body {
  padding: 1.35rem 1.45rem 1.5rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}
.ws-card-body h2 {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: #1f1d1b;
}
.ws-card-body p {
  margin: 0.45rem 0 1.25rem;
  font-size: 0.89rem;
  color: #6b655f;
  line-height: 1.55;
  flex: 1;
}
.ws-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
}
.ws-btn-primary,
.ws-btn-ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.66rem 1.15rem;
  border-radius: 9px;
  font-size: 0.86rem;
  font-weight: 700;
  text-decoration: none;
  transition:
    background 0.16s,
    border-color 0.16s,
    color 0.16s;
}
.ws-btn-primary {
  background: #c67037;
  color: #fff;
  border: 1px solid #c67037;
}
.ws-btn-primary:hover {
  background: #2b1e16;
  border-color: #2b1e16;
}
.ws-btn-ghost {
  background: #fff;
  color: #1f1d1b;
  border: 1px solid #e2ddd6;
}
.ws-btn-ghost:hover {
  border-color: #c67037;
  color: #a54f25;
  background: #fdf6f1;
}
@media (max-width: 820px) {
  .workspace-hero-inner {
    grid-template-columns: 1fr;
  }
  .workspace-stats {
    grid-template-columns: 1fr;
  }
}
</style>
