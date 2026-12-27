<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'

defineOptions({ name: 'HistoriqueEtudiant' })

const router = useRouter()
const chargement = ref(true)
const erreur = ref('')
const modules = ref([])
const historique = ref([])
const resume = ref({ total: 0, presents: 0, retards: 0, absences: 0, taux: null })
const moduleFiltre = ref('')
const statutFiltre = ref('tous')

const onglets = { tous: 'Tous', present: 'Présent', retard: 'En retard', absent: 'Absent' }
const libelleStatut = { present: 'Présent', retard: 'En retard', absent: 'Absent' }
const libelleOrigine = { qr: 'QR code', code_court: 'Code court', manuel: 'Manuelle' }
const libelleJustif = { en_attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée' }

const cartes = computed(() => [
  [resume.value.taux === null ? '—' : resume.value.taux + ' %', 'Taux de présence', 'c1'],
  [resume.value.presents, 'Présences', 'c2'],
  [resume.value.retards, 'Retards', 'c3'],
  [resume.value.absences, 'Absences', 'c4'],
])

const formaterDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const formaterHeure = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—'

async function charger() {
  chargement.value = true
  erreur.value = ''
  try {
    const params = new URLSearchParams()
    if (moduleFiltre.value) params.set('module', moduleFiltre.value)
    if (statutFiltre.value !== 'tous') params.set('statut', statutFiltre.value)
    const qs = params.toString() ? `?${params.toString()}` : ''
    const r = await fetch(`/api/etudiant/historique${qs}`, { credentials: 'include' })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) {
      erreur.value = data.message || 'Impossible de charger l’historique.'
      return
    }
    modules.value = data.modules ?? []
    resume.value = data.resume ?? { total: 0, presents: 0, retards: 0, absences: 0, taux: null }
    historique.value = data.historique ?? []
  } catch {
    erreur.value = 'Impossible de joindre le serveur.'
  } finally {
    chargement.value = false
  }
}

onMounted(charger)
watch([moduleFiltre, statutFiltre], charger)
</script>

<template>
  <EtudiantLayout titre="Historique">
    <main>
      <section class="bloc">
        <div class="tete">
          <div>
            <h2>Historique des présences</h2>
            <p>Consultation personnelle en lecture seule de vos séances.</p>
          </div>
          <button class="plein" @click="router.push('/etudiant/justifications')">Mes justifications</button>
        </div>
        <div class="filtres">
          <select v-model="moduleFiltre" aria-label="Module">
            <option value="">Tous les modules</option>
            <option v-for="m in modules" :key="m.id" :value="String(m.id)">{{ m.nom }}</option>
          </select>
        </div>
        <p v-if="chargement" role="status">Chargement…</p>
        <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
      </section>

      <section class="cartes">
        <article v-for="[valeur, texte, c] in cartes" :key="texte" :class="c">
          <strong>{{ valeur }}</strong>{{ texte }}
        </article>
      </section>

      <section class="bloc">
        <div class="onglets">
          <button
            v-for="(texte, cle) in onglets"
            :key="cle"
            :class="{ plein: statutFiltre === cle }"
            :aria-pressed="statutFiltre === cle"
            @click="statutFiltre = cle"
          >
            {{ texte }}
          </button>
        </div>
        <div class="defile">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Module</th>
                <th>Horaire</th>
                <th>Pointage</th>
                <th>Statut</th>
                <th>Justification</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in historique" :key="l.idSession">
                <td>{{ formaterDate(l.debut) }}</td>
                <td>
                  <strong>{{ l.module }}</strong><br />
                  <small>{{ l.nomSession }} · {{ l.enseignant }}</small>
                </td>
                <td>{{ formaterHeure(l.debut) }} – {{ formaterHeure(l.fin) }}</td>
                <td>
                  <template v-if="l.heurePointage">
                    {{ formaterHeure(l.heurePointage) }}<br />
                    <small>{{ libelleOrigine[l.origine] ?? l.origine }}</small>
                  </template>
                  <span v-else>—</span>
                </td>
                <td>
                  <span
                    class="etat"
                    :class="{ non: l.statut === 'absent', attente: l.statut === 'retard' }"
                  >
                    ● {{ libelleStatut[l.statut] ?? l.statut }}
                  </span>
                </td>
                <td>
                  <span
                    v-if="l.justification"
                    class="etat"
                    :class="{
                      non: l.justification.statut === 'refusee',
                      attente: l.justification.statut === 'en_attente',
                    }"
                    :title="l.justification.commentaire || ''"
                  >
                    ● {{ libelleJustif[l.justification.statut] ?? l.justification.statut }}
                  </span>
                  <button
                    v-else-if="l.statut === 'absent'"
                    class="btn"
                    @click="router.push({ path: '/etudiant/justifications', query: { seance: l.idSession } })"
                  >
                    Justifier
                  </button>
                  <span v-else>—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="!chargement && !historique.length">Aucune séance pour ces filtres.</p>
      </section>
    </main>
  </EtudiantLayout>
</template>
