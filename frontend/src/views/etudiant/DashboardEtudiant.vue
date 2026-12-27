<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'
import illustration from '@/assets/illustration-qr.svg'
import i from './icones.js'

const router = useRouter()
const d = ref(null)
const erreur = ref('')

const prenom = computed(() => (d.value?.nom ?? '').split(' ')[0] || 'Étudiant')

const cartes = computed(() => [
  ['rapports', d.value.taux === null ? '—' : `${d.value.taux} %`, 'Mon assiduité', 'c1'],
  ['checkCircle', d.value.stats.presents, 'Présences', 'c2'],
  ['horloge', d.value.stats.retards, 'Retards', 'c3'],
  ['xCircle', d.value.stats.absences, 'Absences', 'c4'],
  ['fichier', d.value.stats.justificationsEnAttente, 'En attente', 'c5'],
])

const totalRepartition = computed(() => {
  const s = d.value?.stats
  if (!s) return 0
  return s.presents + s.retards + s.absences
})

const categories = [
  ['presents', 'Présences', '#10b981'],
  ['retards', 'Retards', '#f59e0b'],
  ['absences', 'Absences', '#f43f5e'],
]

const points = computed(() => {
  const e = (d.value?.evolution ?? []).filter((p) => p.taux !== null)
  return e.map((p, k) => ({
    ...p,
    x: e.length === 1 ? 320 : 50 + (k * 520) / (e.length - 1),
    y: 150 - p.taux * 1.3,
  }))
})

const ligne = computed(() => points.value.map((p) => `${p.x},${p.y}`).join(' '))

const libelleEtat = {
  present: 'Présent',
  retard: 'En retard',
  absent: 'Absent',
  en_cours: 'En cours',
}

function formaterHeure(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

onMounted(async () => {
  const r = await fetch('/api/etudiant/tableau-de-bord', { credentials: 'include' }).catch(
    () => null,
  )
  if (r?.ok) d.value = await r.json()
  else erreur.value = 'Impossible de charger votre tableau de bord.'
})
</script>

<template>
  <EtudiantLayout titre="Tableau de bord">
    <main>
      <p v-if="erreur" class="message erreur" role="alert">{{ erreur }}</p>

      <template v-if="d">
        <section class="banniere">
          <div>
            <span class="puce">
              ✦ {{ d.groupe ? `${d.groupe.nom} · ${d.groupe.code}` : 'ESPACE ÉTUDIANT' }}
            </span>
            <h1>Bonjour, {{ prenom }} !</h1>
            <p>
              Pointez votre présence en scannant le QR code projeté ou en saisissant le code court
              de la séance.
            </p>
            <button @click="router.push('/etudiant/scanner')">
              <svg viewBox="0 0 24 24"><path :d="i.scan" /></svg>
              Pointer ma présence →
            </button>
          </div>
          <img :src="illustration" alt="" />
        </section>

        <section v-if="d.seancesOuvertes.length" class="bloc">
          <h2>Séances ouvertes pour votre groupe</h2>
          <p>Pointez dès maintenant avant la clôture de la séance.</p>
          <div v-for="s in d.seancesOuvertes" :key="s.id" class="seance-ouverte">
            <div>
              <strong>{{ s.module }} — {{ s.nom }}</strong>
              <small>
                {{ s.enseignant }} · {{ formaterHeure(s.debut) }} – {{ formaterHeure(s.fin) }}
              </small>
            </div>
            <span v-if="s.statut_presence" class="badge-etat" :class="s.statut_presence">
              ● {{ libelleEtat[s.statut_presence] }} à {{ formaterHeure(s.heure_pointage) }}
            </span>
            <button v-else class="plein" @click="router.push(`/pointage/${s.id}`)">
              <svg viewBox="0 0 24 24"><path :d="i.qr" /></svg>
              Pointer
            </button>
          </div>
        </section>

        <section class="cartes" aria-label="Indicateurs de présence">
          <article v-for="[icone, valeur, texte, c] in cartes" :key="texte" :class="c">
            <span><svg viewBox="0 0 24 24"><path :d="i[icone]" /></svg></span>
            <strong>{{ valeur }}</strong>{{ texte }}
          </article>
        </section>

        <div class="rangee">
          <section class="bloc">
            <h2>Évolution de mon assiduité</h2>
            <p>28 derniers jours</p>
            <svg
              v-if="points.length"
              class="graphe"
              viewBox="0 0 600 180"
              role="img"
              aria-label="Évolution de votre taux de présence par jour"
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
                <text v-if="k % Math.ceil(points.length / 8) === 0" :x="p.x - 15" y="175">
                  {{ p.jour }}
                </text>
              </g>
            </svg>
            <p v-else class="vide">Aucune séance enregistrée sur cette période.</p>
          </section>

          <section class="bloc">
            <h2>Répartition de mes séances</h2>
            <p>{{ totalRepartition }} séance(s) comptabilisée(s)</p>
            <div class="barre">
              <i
                v-for="[cle, , couleur] in categories"
                :key="cle"
                :style="{ flex: d.stats[cle], background: couleur }"
              ></i>
            </div>
            <div v-for="[cle, texte, couleur] in categories" :key="cle" class="legende">
              <span :style="{ color: couleur }">●</span>{{ texte }}
              <strong>{{ d.stats[cle] }}</strong>
            </div>
          </section>
        </div>

        <div class="rangee egale">
          <section class="bloc">
            <h2>Dernières séances</h2>
            <p>Votre activité récente</p>
            <div v-for="s in d.recentes" :key="s.id" class="seance">
              <div>
                <strong>{{ s.module }} · {{ s.nom }}</strong>
                <small>{{ s.quand }}</small>
              </div>
              <span class="badge-etat" :class="s.etat">
                ● {{ libelleEtat[s.etat] ?? s.etat }}
              </span>
            </div>
            <p v-if="!d.recentes.length" class="vide">Aucune séance pour le moment.</p>
          </section>

          <section class="bloc">
            <h2>Accès rapides</h2>
            <p>Vos actions principales en un clic</p>
            <div class="acces">
              <button @click="router.push('/etudiant/scanner')">
                <svg viewBox="0 0 24 24"><path :d="i.scan" /></svg>Code court / QR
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
      </template>
    </main>
  </EtudiantLayout>
</template>
