<script setup>
import { reactive, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18nStore } from '@/stores/i18n'
import LangSwitcher from '@/components/LangSwitcher.vue'
import UcaFooter from '@/components/UcaFooter.vue'
import '../auth/auth.css'

const router = useRouter()
const i18n = useI18nStore()

const seance = reactive({
  id_module: '',
  id_groupe: '',
  nom: '',
  date: new Date().toISOString().slice(0, 10),
  debut: '09:00',
  fin: '11:00',
  delai: 10,
  seuil: 15,
})
const message = ref('')
const occupe = ref(false)
const modules = ref([])
const groupes = ref([])

onMounted(async () => {
  try {
    const rep = await fetch('/api/seances/options')
    if (!rep.ok) throw new Error()
    const data = await rep.json()
    modules.value = data.modules
    groupes.value = data.groupes
  } catch {
    message.value = i18n.t.prof.errOptions
  }
})

async function creer() {
  message.value = ''
  occupe.value = true
  try {
    const rep = await fetch('/api/seances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(seance),
    })
    const data = await rep.json()
    if (!rep.ok) {
      message.value = data.message
      return
    }
    const ouverture = await fetch(`/api/seances/${data.id}/ouvrir`, { method: 'POST' })
    if (!ouverture.ok) throw new Error()
    router.push(`/prof/qr/${data.id}`)
  } catch {
    message.value = i18n.t.prof.errCreate
  } finally {
    occupe.value = false
  }
}
</script>

<template>
  <div class="auth-shell">
    <header class="auth-topbar">
      <RouterLink to="/prof" class="auth-brand">
        <img src="/uca/logo-dark.webp" alt="Université Cadi Ayyad" />
        <span class="auth-brand-text">
          <strong>{{ i18n.t.brand.name }}</strong>
          <small>{{ i18n.t.brand.school }} · {{ i18n.t.brand.uni }}</small>
        </span>
      </RouterLink>
      <div class="auth-topbar-actions">
        <LangSwitcher variant="light" />
        <RouterLink to="/prof" class="ws-back-btn">
          ← {{ i18n.t.prof.backHome }}
        </RouterLink>
      </div>
    </header>

    <main class="prof-main">
      <div class="prof-container">
        <section class="prof-hero">
          <span class="prof-pill">● {{ i18n.t.accueil.eyebrowProf }}</span>
          <h1 class="uca-serif">{{ i18n.t.prof.newSession }}</h1>
          <p>{{ i18n.t.prof.sub }}</p>
        </section>

        <section class="prof-layout">
          <form class="prof-card" @submit.prevent="creer">
            <div class="prof-card-head">
              <h2>{{ i18n.t.prof.newSession }}</h2>
              <span class="step-chip">1 / 2</span>
            </div>

            <div class="prof-grid">
              <label class="span-2">
                {{ i18n.t.prof.sessionName }}
                <input v-model="seance.nom" placeholder="Ex. CM — Architecture REST" required />
              </label>
              <label>
                {{ i18n.t.prof.module }}
                <select v-model="seance.id_module" required>
                  <option value="" disabled>—</option>
                  <option v-for="m in modules" :key="m.id_module" :value="m.id_module">
                    {{ m.nom_module }}
                  </option>
                </select>
              </label>
              <label>
                {{ i18n.t.prof.group }}
                <select v-model="seance.id_groupe" required>
                  <option value="" disabled>—</option>
                  <option v-for="g in groupes" :key="g.id_groupe" :value="g.id_groupe">
                    {{ g.nom_groupe }}
                  </option>
                </select>
              </label>
              <label>
                {{ i18n.t.prof.date }}
                <input v-model="seance.date" type="date" required />
              </label>
              <div class="time-pair">
                <label>
                  {{ i18n.t.prof.start }}
                  <input v-model="seance.debut" type="time" required />
                </label>
                <label>
                  {{ i18n.t.prof.end }}
                  <input v-model="seance.fin" type="time" required />
                </label>
              </div>
              <label>
                {{ i18n.t.prof.grace }}
                <input v-model.number="seance.delai" type="number" min="0" required />
              </label>
              <label>
                {{ i18n.t.prof.lateThreshold }}
                <input v-model.number="seance.seuil" type="number" min="0" required />
              </label>
            </div>

            <p v-if="message" class="prof-err" role="alert">{{ message }}</p>

            <div class="prof-actions">
              <RouterLink to="/prof" class="ws-cancel-btn">
                {{ i18n.t.prof.backHome }}
              </RouterLink>
              <button type="submit" class="ws-submit-btn" :disabled="occupe">
                {{ occupe ? i18n.t.prof.creating : i18n.t.prof.createBtn }} ↗
              </button>
            </div>
          </form>

          <aside class="prof-side-card">
            <h3>Anti-fraude QR · 2 min</h3>
            <ul>
              <li>
                <b>1</b>
                <span>Le QR code et le code court se renouvellent automatiquement toutes les 2 minutes.</span>
              </li>
              <li>
                <b>2</b>
                <span>L’heure de pointage est fixée exclusivement par le serveur.</span>
              </li>
              <li>
                <b>3</b>
                <span>Clôture automatique après l’heure de fin + le délai de grâce configuré.</span>
              </li>
            </ul>
            <RouterLink to="/prof/qr/9" class="ws-side-link">
              Aperçu QR Live #9 →
            </RouterLink>
          </aside>
        </section>
      </div>
    </main>

    <UcaFooter compact />
  </div>
</template>

<style scoped>
.ws-back-btn {
  padding: 0.55rem 0.95rem;
  border-radius: 9px;
  border: 1px solid #e2ddd6;
  background: #fff;
  color: #1f1d1b;
  font-size: 0.84rem;
  font-weight: 600;
  text-decoration: none;
}
.ws-back-btn:hover {
  border-color: #c67037;
  color: #a54f25;
  background: #fdf6f1;
}
.prof-main {
  flex: 1;
  background: #f7f6f4;
  padding: 1.75rem clamp(1.25rem, 4vw, 3rem) 3rem;
}
.prof-container {
  max-width: 70rem;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.35rem;
}
.prof-hero {
  padding: clamp(1.5rem, 3vw, 2.15rem);
  border-radius: 16px;
  color: #fff;
  background:
    linear-gradient(115deg, rgba(28, 22, 19, 0.94), rgba(165, 79, 37, 0.78)),
    url('/uca/news-digital.png') center / cover no-repeat;
  box-shadow: 0 12px 30px rgba(34, 24, 19, 0.14);
}
.prof-pill {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.24);
  font-size: 0.69rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #f6d5be;
}
.prof-hero h1 {
  margin: 0.55rem 0 0.35rem;
  font-size: clamp(1.7rem, 3vw, 2.35rem);
  color: #fff;
}
.prof-hero p {
  margin: 0;
  max-width: 38rem;
  font-size: 0.92rem;
  color: rgba(255, 255, 255, 0.85);
}
.prof-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(16rem, 0.85fr);
  gap: 1.25rem;
  align-items: start;
}
.prof-card {
  background: #fff;
  border: 1px solid #e7e3dd;
  border-radius: 16px;
  padding: clamp(1.35rem, 3vw, 2rem);
  box-shadow: 0 2px 12px rgba(25, 22, 18, 0.04);
}
.prof-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 1rem;
  margin-bottom: 1.2rem;
  border-bottom: 1px solid #efece7;
}
.prof-card-head h2 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: #1f1d1b;
}
.step-chip {
  padding: 0.24rem 0.65rem;
  border-radius: 999px;
  background: #fdf2ea;
  color: #a54f25;
  font-size: 0.72rem;
  font-weight: 700;
}
.prof-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}
.span-2 {
  grid-column: span 2;
}
.time-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.7rem;
}
label {
  display: flex;
  flex-direction: column;
  gap: 0.36rem;
  font-size: 0.82rem;
  font-weight: 600;
  color: #2f2c29;
}
input,
select {
  width: 100%;
  height: 2.75rem;
  padding: 0 0.85rem;
  border: 1px solid #ded9d1;
  border-radius: 9px;
  background: #faf9f7;
  font-size: 0.92rem;
  color: #1f1d1b;
}
input:focus,
select:focus {
  outline: 0;
  background: #fff;
  border-color: #c67037;
  box-shadow: 0 0 0 3px rgba(198, 112, 55, 0.14);
}
.prof-err {
  margin: 1rem 0 0;
  padding: 0.68rem 0.9rem;
  border-radius: 9px;
  border: 1px solid #f5c2c2;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 0.86rem;
}
.prof-actions {
  margin-top: 1.5rem;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.7rem;
}
.ws-cancel-btn,
.ws-submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.72rem 1.25rem;
  border-radius: 9px;
  font-size: 0.87rem;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}
.ws-cancel-btn {
  background: #fff;
  border: 1px solid #e2ddd6;
  color: #46413c;
}
.ws-submit-btn {
  background: #c67037;
  border: 1px solid #c67037;
  color: #fff;
}
.ws-submit-btn:hover:not(:disabled) {
  background: #2b1e16;
  border-color: #2b1e16;
}
.ws-submit-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}
.prof-side-card {
  background: #fff;
  border: 1px solid #e7e3dd;
  border-radius: 16px;
  padding: 1.4rem;
  box-shadow: 0 2px 12px rgba(25, 22, 18, 0.04);
}
.prof-side-card h3 {
  margin: 0 0 1rem;
  font-size: 0.98rem;
  font-weight: 700;
  color: #1f1d1b;
}
.prof-side-card ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}
.prof-side-card li {
  display: flex;
  gap: 0.65rem;
  align-items: flex-start;
  font-size: 0.84rem;
  color: #5c5650;
  line-height: 1.5;
}
.prof-side-card b {
  display: grid;
  place-items: center;
  width: 1.45rem;
  height: 1.45rem;
  border-radius: 50%;
  background: #fdf2ea;
  color: #a54f25;
  font-size: 0.72rem;
  flex: none;
  margin-top: 0.08rem;
}
.ws-side-link {
  display: inline-block;
  margin-top: 1.2rem;
  font-size: 0.84rem;
  font-weight: 700;
  color: #a54f25;
  text-decoration: none;
}
.ws-side-link:hover {
  text-decoration: underline;
}
@media (max-width: 860px) {
  .prof-layout {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 640px) {
  .prof-grid {
    grid-template-columns: 1fr;
  }
  .span-2 {
    grid-column: auto;
  }
}
</style>
