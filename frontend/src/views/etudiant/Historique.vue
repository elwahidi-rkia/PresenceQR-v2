<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18nStore } from '@/stores/i18n'
import EtudiantLayout from './EtudiantLayout.vue'

defineOptions({ name: 'HistoriqueEtudiant' })

const router = useRouter()
const i18n = useI18nStore()
const chargement = ref(true)
const erreur = ref('')
const modules = ref([])
const historique = ref([])
const resume = ref({ total: 0, presents: 0, retards: 0, absences: 0, taux: null })
const moduleFiltre = ref('')
const statutFiltre = ref('tous')

const cartes = computed(() => [
  [resume.value.taux === null ? '—' : resume.value.taux + ' %', i18n.t.history.rate, 'c1'],
  [resume.value.presents, i18n.t.student.kpiPresents, 'c2'],
  [resume.value.retards, i18n.t.student.kpiRetards, 'c3'],
  [resume.value.absences, i18n.t.student.kpiAbsences, 'c4'],
])

const formaterDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString(i18n.locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'
const formaterHeure = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString(i18n.locale, { hour: '2-digit', minute: '2-digit' })
    : '—'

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
      erreur.value = data.message || i18n.t.history.errLoad
      return
    }
    modules.value = data.modules ?? []
    resume.value = data.resume ?? { total: 0, presents: 0, retards: 0, absences: 0, taux: null }
    historique.value = data.historique ?? []
  } catch {
    erreur.value = i18n.t.scanner.errServer
  } finally {
    chargement.value = false
  }
}

onMounted(charger)
watch([moduleFiltre, statutFiltre], charger)
</script>

<template>
  <EtudiantLayout :titre="i18n.t.nav.history">
    <main>
      <section class="bloc">
        <div class="tete">
          <div>
            <h2>{{ i18n.t.history.title }}</h2>
            <p>{{ i18n.t.history.sub }}</p>
          </div>
          <button class="plein" @click="router.push('/etudiant/justifications')">
            {{ i18n.t.history.myJustifs }}
          </button>
        </div>
        <div class="filtres">
          <select v-model="moduleFiltre" :aria-label="i18n.t.history.colModule">
            <option value="">{{ i18n.t.history.allModules }}</option>
            <option v-for="m in modules" :key="m.id" :value="String(m.id)">{{ m.nom }}</option>
          </select>
        </div>
        <p v-if="chargement" role="status">{{ i18n.t.history.loading }}</p>
        <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
      </section>

      <section class="cartes">
        <article v-for="[valeur, texte, c] in cartes" :key="c" class="kpi" :class="c">
          <strong>{{ valeur }}</strong>
          <span>{{ texte }}</span>
        </article>
      </section>

      <section class="bloc">
        <div class="onglets">
          <button
            v-for="(texte, cle) in i18n.t.history.tabs"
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
                <th>{{ i18n.t.history.colDate }}</th>
                <th>{{ i18n.t.history.colModule }}</th>
                <th>{{ i18n.t.history.colTime }}</th>
                <th>{{ i18n.t.history.colCheckin }}</th>
                <th>{{ i18n.t.history.colStatus }}</th>
                <th>{{ i18n.t.history.colJustif }}</th>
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
                    <small>{{ i18n.t.student.origin[l.origine] ?? l.origine }}</small>
                  </template>
                  <span v-else>—</span>
                </td>
                <td>
                  <span
                    class="etat"
                    :class="{ non: l.statut === 'absent', attente: l.statut === 'retard' }"
                  >
                    ● {{ i18n.t.student.status[l.statut] ?? l.statut }}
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
                    ● {{ i18n.t.student.status[l.justification.statut] ?? l.justification.statut }}
                  </span>
                  <button
                    v-else-if="l.statut === 'absent'"
                    class="btn"
                    @click="
                      router.push({
                        path: '/etudiant/justifications',
                        query: { seance: l.idSession },
                      })
                    "
                  >
                    {{ i18n.t.history.justifyBtn }}
                  </button>
                  <span v-else>—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="!chargement && !historique.length">{{ i18n.t.history.empty }}</p>
      </section>
    </main>
  </EtudiantLayout>
</template>
