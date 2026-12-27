<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'
import illustration from '@/assets/illustration-qr.svg'
import i from './icones.js'

const router = useRouter()
const d = ref(null)
const erreur = ref('')

const prenom = computed(() => {
  const parts = (d.value?.nom ?? '').trim().split(/\s+/).filter(Boolean)
  return parts.length > 1 ? parts.at(-1) : parts[0] || ''
})

const cartes = computed(() => [
  ['rapports', d.value.taux === null ? '—' : d.value.taux + ' %', 'Présence globale', 'c1'],
  ['checkCircle', d.value.stats.presents, 'Présences', 'c2'],
  ['horloge', d.value.stats.retards, 'Retards', 'c3'],
  ['xCircle', d.value.stats.absences, 'Absences', 'c4'],
  ['fichier', d.value.stats.justificationsEnAttente, 'En attente', 'c5'],
])

const total = computed(() => {
  const s = d.value?.stats
  return s ? s.presents + s.retards + s.absences : 0
})

const categories = [
  ['presents', 'Présences', '#7c3aed'],
  ['retards', 'Retards', '#6366f1'],
  ['absences', 'Absences', '#f472b6'],
]

const points = computed(() => {
  const e = (d.value?.evolution ?? []).filter((p) => p.taux !== null)
  return e.map((p, k) => ({
    ...p,
    x: e.length === 1 ? 300 : 50 + (k * 520) / (e.length - 1),
    y: 150 - p.taux * 1.3,
  }))
})
const ligne = computed(() => points.value.map((p) => `${p.x},${p.y}`).join(' '))

const libelle = {
  present: 'Présent',
  retard: 'En retard',
  absent: 'Absent',
  en_cours: 'Ouverte',
}

onMounted(async () => {
  const r = await fetch('/api/etudiant/tableau-de-bord', { credentials: 'include' }).catch(
    () => null,
  )
  if (r?.ok) d.value = await r.json()
  else erreur.value = 'Impossible de charger le tableau de bord.'
})
</script>

<template>
  <EtudiantLayout titre="Tableau de bord">
    <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
    <main v-if="d">
      <section class="banniere">
        <div>
          <span class="puce">✦ {{ d.groupe ? d.groupe.nom : 'ESPACE ÉTUDIANT' }}</span>
          <h1>Bonjour, {{ prenom }} !</h1>
          <p>Votre suivi en un coup d’œil : pointez vos séances et consultez votre assiduité.</p>
          <button @click="router.push('/etudiant/scanner')">
            <svg viewBox="0 0 24 24"><path :d="i.scan" /></svg>Pointer une séance →
          </button>
        </div>
        <img :src="illustration" alt="" />
      </section>

      <section class="cartes">
        <article v-for="[icone, valeur, texte, c] in cartes" :key="texte" :class="c">
          <span><svg viewBox="0 0 24 24"><path :d="i[icone]" /></svg></span>
          <strong>{{ valeur }}</strong>{{ texte }}
        </article>
      </section>

      <div class="rangee">
        <section class="bloc">
          <h2>Évolution des présences</h2>
          <p>28 derniers jours</p>
          <svg
            v-if="points.length"
            class="graphe"
            viewBox="0 0 600 180"
            role="img"
            aria-label="Taux de présence par jour"
          >
            <g v-for="v in [0, 25, 50, 75, 100]" :key="v">
              <line x1="45" x2="590" :y1="150 - v * 1.3" :y2="150 - v * 1.3" />
              <text x="0" :y="154 - v * 1.3">{{ v }}%</text>
            </g>
            <polygon :points="`${points[0].x},150 ${ligne} ${points.at(-1).x},150`" />
            <polyline :points="ligne" />
            <g v-for="(p, k) in points" :key="p.jour">
              <circle :cx="p.x" :cy="p.y" r="5">
                <title>{{ p.jour }} : {{ p.taux }} %</title>
              </circle>
              <text v-if="k % Math.ceil(points.length / 10) === 0" :x="p.x - 15" y="175">
                {{ p.jour }}
              </text>
            </g>
          </svg>
          <p v-else>Aucune séance sur cette période.</p>
        </section>

        <section class="bloc">
          <h2>Répartition des séances</h2>
          <p>{{ total }} séance(s) comptabilisée(s)</p>
          <div class="barre">
            <i
              v-for="[cle, , c] in categories"
              :key="cle"
              :style="{ flex: d.stats[cle], background: c }"
            ></i>
          </div>
          <div v-for="[cle, texte, c] in categories" :key="cle" class="legende">
            <span :style="{ color: c }">●</span>{{ texte }}<strong>{{ d.stats[cle] }}</strong>
          </div>
        </section>
      </div>

      <div class="rangee egale">
        <section class="bloc">
          <h2>Activité des séances</h2>
          <p>Dernières séances de votre groupe</p>
          <div v-for="s in d.recentes" :key="s.id" class="seance">
            <div><strong>{{ s.module }}</strong><small>{{ s.quand }}</small></div>
            <button
              v-if="s.etat === 'en_cours'"
              class="plein"
              @click="router.push(`/pointage/${s.id}`)"
            >
              Pointer
            </button>
            <span v-else :class="s.etat">● {{ libelle[s.etat] ?? s.etat }}</span>
          </div>
          <p v-if="!d.recentes.length">Aucune séance pour le moment.</p>
        </section>

        <section class="bloc">
          <h2>Accès rapides</h2>
          <p>Les raccourcis de votre espace étudiant</p>
          <div class="acces">
            <button @click="router.push('/etudiant/scanner')">
              <svg viewBox="0 0 24 24"><path :d="i.scan" /></svg>Pointer une séance
            </button>
            <button @click="router.push('/etudiant/historique')">
              <svg viewBox="0 0 24 24"><path :d="i.historique" /></svg>Historique
            </button>
            <button @click="router.push('/etudiant/justifications')">
              <svg viewBox="0 0 24 24"><path :d="i.fichier" /></svg>Justifications
            </button>
            <button @click="router.push('/etudiant/profil')">
              <svg viewBox="0 0 24 24"><path :d="i.user" /></svg>Mon profil
            </button>
          </div>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
