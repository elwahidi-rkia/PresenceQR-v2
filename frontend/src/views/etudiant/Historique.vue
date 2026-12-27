<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'
import i from './icones.js'

defineOptions({ name: 'HistoriqueEtudiant' })

const router = useRouter()
const chargement = ref(true)
const erreur = ref('')
const modules = ref([])
const historique = ref([])
const resume = ref({ total: 0, presents: 0, retards: 0, absences: 0, taux: null })

const moduleFiltre = ref('')
const statutFiltre = ref('tous')

const onglets = [
  ['tous', 'Tous'],
  ['present', 'Présent'],
  ['retard', 'En retard'],
  ['absent', 'Absent'],
]

const libelleStatut = {
  present: 'Présent',
  retard: 'En retard',
  absent: 'Absent',
}

const libelleOrigine = {
  qr: 'QR code',
  code_court: 'Code court',
  manuel: 'Manuelle',
}

const libelleJustif = {
  en_attente: 'En attente',
  acceptee: 'Acceptée',
  refusee: 'Refusée',
}

const cartes = computed(() => [
  ['rapports', resume.value.taux === null ? '—' : `${resume.value.taux} %`, 'Taux global', 'c1'],
  ['checkCircle', resume.value.presents, 'Présences', 'c2'],
  ['horloge', resume.value.retards, 'Retards', 'c3'],
  ['xCircle', resume.value.absences, 'Absences', 'c4'],
])

function formaterDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formaterHeure(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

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
      erreur.value = data.message || 'Impossible de charger votre historique.'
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
      <p v-if="erreur" class="message erreur" role="alert">{{ erreur }}</p>

      <section class="cartes" aria-label="Résumé de l'historique">
        <article v-for="[icone, valeur, texte, c] in cartes" :key="texte" :class="c">
          <span><svg viewBox="0 0 24 24"><path :d="i[icone]" /></svg></span>
          <strong>{{ valeur }}</strong>{{ texte }}
        </article>
      </section>

      <section class="bloc">
        <div class="tete">
          <div>
            <h2>Mes présences et absences</h2>
            <p style="margin: 0.2rem 0 0; font-size: 0.82rem; color: #6b6285">
              Consultation personnelle et en lecture seule de vos séances.
            </p>
          </div>
          <button class="plein" @click="router.push('/etudiant/justifications')">
            <svg viewBox="0 0 24 24"><path :d="i.fichier" /></svg>
            Mes justifications
          </button>
        </div>

        <div class="filtres" style="margin-top: 1rem">
          <label for="filtre-module" style="display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.8rem; font-weight: 600">
            Filtrer par module
            <select id="filtre-module" v-model="moduleFiltre">
              <option value="">Tous les modules</option>
              <option v-for="m in modules" :key="m.id" :value="String(m.id)">
                {{ m.nom }} ({{ m.code }})
              </option>
            </select>
          </label>
        </div>

        <div class="onglets" role="tablist" aria-label="Filtrer par statut">
          <button
            v-for="[val, label] in onglets"
            :key="val"
            role="tab"
            :aria-selected="statutFiltre === val"
            :class="{ actif: statutFiltre === val }"
            @click="statutFiltre = val"
          >
            {{ label }}
          </button>
        </div>

        <p v-if="chargement" class="vide">Chargement de l’historique…</p>
        <p v-else-if="!historique.length" class="vide">
          Aucune séance ne correspond à vos critères.
        </p>

        <div v-else class="defile">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Module & séance</th>
                <th>Horaire</th>
                <th>Pointage</th>
                <th>Statut</th>
                <th>Justification</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="ligne in historique" :key="ligne.idSession">
                <td>{{ formaterDate(ligne.debut) }}</td>
                <td>
                  <strong>{{ ligne.module }}</strong>
                  <div style="font-size: 0.78rem; color: #6b6285">
                    {{ ligne.nomSession }} · {{ ligne.enseignant }}
                  </div>
                </td>
                <td>{{ formaterHeure(ligne.debut) }} – {{ formaterHeure(ligne.fin) }}</td>
                <td>
                  <template v-if="ligne.heurePointage">
                    {{ formaterHeure(ligne.heurePointage) }}
                    <div style="font-size: 0.74rem; color: #6b6285">
                      {{ libelleOrigine[ligne.origine] ?? ligne.origine }}
                    </div>
                  </template>
                  <span v-else style="color: #6b6285">—</span>
                </td>
                <td>
                  <span class="badge-etat" :class="ligne.statut">
                    ● {{ libelleStatut[ligne.statut] ?? ligne.statut }}
                  </span>
                </td>
                <td>
                  <span
                    v-if="ligne.justification"
                    class="badge-etat"
                    :class="ligne.justification.statut"
                    :title="ligne.justification.commentaire || ''"
                  >
                    ● {{ libelleJustif[ligne.justification.statut] ?? ligne.justification.statut }}
                  </span>
                  <button
                    v-else-if="ligne.statut === 'absent'"
                    class="btn"
                    style="padding: 0.35rem 0.65rem; font-size: 0.76rem"
                    @click="
                      router.push({
                        path: '/etudiant/justifications',
                        query: { seance: ligne.idSession },
                      })
                    "
                  >
                    Justifier
                  </button>
                  <span v-else style="color: #6b6285">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  </EtudiantLayout>
</template>
