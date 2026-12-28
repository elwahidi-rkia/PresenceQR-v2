<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18nStore } from '@/stores/i18n'
import EtudiantLayout from './EtudiantLayout.vue'
import i from './icones.js'

const router = useRouter()
const i18n = useI18nStore()
const d = ref(null)
const erreur = ref('')

const prenom = computed(() => {
  const parts = (d.value?.nom ?? '').trim().split(/\s+/).filter(Boolean)
  return parts.length > 1 ? parts.at(-1) : parts[0] || ''
})

const rateValue = computed(() => (d.value?.taux === null || d.value?.taux === undefined ? 0 : d.value.taux))

const cartes = computed(() => [
  ['rapports', d.value.taux === null ? '—' : d.value.taux + ' %', i18n.t.student.kpiRate, 'c1'],
  ['checkCircle', d.value.stats.presents, i18n.t.student.kpiPresents, 'c2'],
  ['horloge', d.value.stats.retards, i18n.t.student.kpiRetards, 'c3'],
  ['xCircle', d.value.stats.absences, i18n.t.student.kpiAbsences, 'c4'],
  ['fichier', d.value.stats.justificationsEnAttente, i18n.t.student.kpiPending, 'c5'],
])

const total = computed(() => {
  const s = d.value?.stats
  return s ? s.presents + s.retards + s.absences : 0
})

const categories = computed(() => [
  ['presents', i18n.t.student.kpiPresents, '#16a34a'],
  ['retards', i18n.t.student.kpiRetards, '#d97706'],
  ['absences', i18n.t.student.kpiAbsences, '#dc2626'],
])

// Circular Donut Chart geometry (r = 54, circumference ≈ 339.29)
const R = 54
const C = 2 * Math.PI * R
const donutSegments = computed(() => {
  const s = d.value?.stats
  if (!s || total.value === 0) return []
  let offset = 0
  return categories.value
    .map(([key, label, color]) => {
      const value = s[key] || 0
      const len = (value / total.value) * C
      const seg = { key, label, color, value, dasharray: `${len} ${C - len}`, dashoffset: -offset }
      offset += len
      return seg
    })
    .filter((seg) => seg.value > 0)
})

const points = computed(() => {
  const e = (d.value?.evolution ?? []).filter((p) => p.taux !== null)
  return e.map((p, k) => ({
    ...p,
    x: e.length === 1 ? 300 : 50 + (k * 520) / (e.length - 1),
    y: 150 - p.taux * 1.3,
  }))
})
const ligne = computed(() => points.value.map((p) => `${p.x},${p.y}`).join(' '))

function moduleInitials(name = '') {
  return name
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'MD'
}

onMounted(async () => {
  const r = await fetch('/api/etudiant/tableau-de-bord', { credentials: 'include' }).catch(
    () => null,
  )
  if (r?.ok) d.value = await r.json()
  else erreur.value = i18n.t.student.errLoadDash
})
</script>

<template>
  <EtudiantLayout :titre="i18n.t.nav.dashboard">
    <main v-if="erreur || d">
      <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>

      <template v-if="d">
        <!-- Executive SaaS Hero Card -->
        <section class="banniere">
          <div class="banniere-content">
            <span class="puce">● {{ d.groupe ? d.groupe.nom : i18n.t.student.spaceLabel }}</span>
            <h1>{{ i18n.t.student.hello }} {{ prenom }}</h1>
            <p>{{ i18n.t.student.bannerDesc }}</p>
            <div class="banniere-actions">
              <button class="uca-btn-white" @click="router.push('/etudiant/scanner')">
                <svg viewBox="0 0 24 24"><path :d="i.scan" /></svg>
                <span>{{ i18n.t.student.bannerCta }} ↗</span>
              </button>
            </div>
          </div>

          <div class="hero-stat-ring">
            <strong>{{ d.taux === null ? '—' : d.taux + '%' }}</strong>
            <small>{{ i18n.t.student.kpiRate }}</small>
            <div class="ring-track">
              <div class="ring-fill" :style="{ width: rateValue + '%' }"></div>
            </div>
          </div>
        </section>

        <!-- Executive KPI Strip -->
        <section class="cartes">
          <article v-for="[icone, valeur, texte, c] in cartes" :key="c" class="kpi" :class="c">
            <div class="kpi-top">
              <span class="kpi-icon"><svg viewBox="0 0 24 24"><path :d="i[icone]" /></svg></span>
              <span class="kpi-dot"></span>
            </div>
            <strong>{{ valeur }}</strong>
            <span>{{ texte }}</span>
          </article>
        </section>

        <!-- Analytics Row: Area Chart + Donut Breakdown -->
        <div class="rangee">
          <section class="bloc">
            <div class="bloc-head">
              <div>
                <h2>{{ i18n.t.student.chartTitle }}</h2>
                <p>{{ i18n.t.student.chartSub }}</p>
              </div>
              <span class="chip-muted">{{ points.length }} pts</span>
            </div>
            <svg
              v-if="points.length"
              class="graphe"
              viewBox="0 0 600 185"
              role="img"
              :aria-label="i18n.t.student.chartTitle"
            >
              <defs>
                <linearGradient id="ucaAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#c67037" stop-opacity="0.28" />
                  <stop offset="100%" stop-color="#c67037" stop-opacity="0.01" />
                </linearGradient>
              </defs>
              <g v-for="v in [0, 25, 50, 75, 100]" :key="v">
                <line x1="45" x2="590" :y1="150 - v * 1.3" :y2="150 - v * 1.3" />
                <text x="0" :y="154 - v * 1.3">{{ v }}%</text>
              </g>
              <polygon
                :points="`${points[0].x},150 ${ligne} ${points.at(-1).x},150`"
                fill="url(#ucaAreaGrad)"
              />
              <polyline :points="ligne" />
              <g v-for="(p, k) in points" :key="p.jour">
                <circle :cx="p.x" :cy="p.y" r="5">
                  <title>{{ p.jour }} : {{ p.taux }} %</title>
                </circle>
                <text v-if="k % Math.ceil(points.length / 10) === 0" :x="p.x - 15" y="176">
                  {{ p.jour }}
                </text>
              </g>
            </svg>
            <p v-else>{{ i18n.t.student.chartEmpty }}</p>
          </section>

          <section class="bloc">
            <div class="bloc-head">
              <div>
                <h2>{{ i18n.t.student.distTitle }}</h2>
                <p>{{ i18n.t.student.distSub(total) }}</p>
              </div>
            </div>

            <div class="donut-wrap">
              <svg class="donut-svg" viewBox="0 0 140 140" aria-hidden="true">
                <circle cx="70" cy="70" :r="R" fill="none" stroke="#efeae3" stroke-width="14" />
                <circle
                  v-for="seg in donutSegments"
                  :key="seg.key"
                  cx="70"
                  cy="70"
                  :r="R"
                  fill="none"
                  :stroke="seg.color"
                  stroke-width="14"
                  stroke-linecap="round"
                  :stroke-dasharray="seg.dasharray"
                  :stroke-dashoffset="seg.dashoffset"
                  transform="rotate(-90 70 70)"
                />
                <text
                  x="70"
                  y="68"
                  text-anchor="middle"
                  fill="#1f1d1b"
                  font-size="24"
                  font-weight="800"
                >
                  {{ total }}
                </text>
                <text
                  x="70"
                  y="85"
                  text-anchor="middle"
                  fill="#7d766e"
                  font-size="10"
                  font-weight="600"
                >
                  TOTAL
                </text>
              </svg>

              <div class="donut-legend">
                <div v-for="[cle, texte, c] in categories" :key="cle" class="legende">
                  <span class="leg-dot" :style="{ background: c }"></span>
                  <span>{{ texte }}</span>
                  <strong>{{ d.stats[cle] }}</strong>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Activity & Quick Access -->
        <div class="rangee egale">
          <section class="bloc">
            <div class="bloc-head">
              <div>
                <h2>{{ i18n.t.student.activityTitle }}</h2>
                <p>{{ i18n.t.student.activitySub }}</p>
              </div>
            </div>
            <div v-for="s in d.recentes" :key="s.id" class="seance">
              <div class="seance-left">
                <span class="seance-badge">{{ moduleInitials(s.module) }}</span>
                <div class="seance-info">
                  <strong>{{ s.module }}</strong>
                  <small>{{ s.quand }}</small>
                </div>
              </div>
              <button
                v-if="s.etat === 'en_cours'"
                class="plein"
                @click="router.push(`/pointage/${s.id}`)"
              >
                {{ i18n.t.nav.markBtn }}
              </button>
              <span v-else :class="s.etat">● {{ i18n.t.student.status[s.etat] ?? s.etat }}</span>
            </div>
            <p v-if="!d.recentes.length">{{ i18n.t.student.activityEmpty }}</p>
          </section>

          <section class="bloc">
            <div class="bloc-head">
              <div>
                <h2>{{ i18n.t.student.quickTitle }}</h2>
                <p>{{ i18n.t.student.quickSub }}</p>
              </div>
            </div>
            <div class="acces">
              <button @click="router.push('/etudiant/scanner')">
                <span class="acces-icon"><svg viewBox="0 0 24 24"><path :d="i.scan" /></svg></span>
                <span>{{ i18n.t.nav.scan }}</span>
              </button>
              <button @click="router.push('/etudiant/historique')">
                <span class="acces-icon"><svg viewBox="0 0 24 24"><path :d="i.historique" /></svg></span>
                <span>{{ i18n.t.nav.history }}</span>
              </button>
              <button @click="router.push('/etudiant/justifications')">
                <span class="acces-icon"><svg viewBox="0 0 24 24"><path :d="i.fichier" /></svg></span>
                <span>{{ i18n.t.nav.justifications }}</span>
              </button>
              <button @click="router.push('/etudiant/profil')">
                <span class="acces-icon"><svg viewBox="0 0 24 24"><path :d="i.user" /></svg></span>
                <span>{{ i18n.t.nav.profile }}</span>
              </button>
            </div>
          </section>
        </div>

        <!-- UCA Campus Life Strip -->
        <section class="campus-strip uca-zellige-dark">
          <div class="campus-strip-head">
            <h2>{{ i18n.t.student.campusBandTitle }}</h2>
          </div>
          <div class="campus-strip-grid">
            <div class="campus-mini">
              <img src="/uca/campus-cultural.webp" alt="" />
              <span>{{ i18n.t.student.campusBand1 }}</span>
            </div>
            <div class="campus-mini">
              <img src="/uca/campus-clubs.webp" alt="" />
              <span>{{ i18n.t.student.campusBand2 }}</span>
            </div>
            <div class="campus-mini">
              <img src="/uca/campus-sports.webp" alt="" />
              <span>{{ i18n.t.student.campusBand3 }}</span>
            </div>
          </div>
        </section>
      </template>
    </main>
  </EtudiantLayout>
</template>
