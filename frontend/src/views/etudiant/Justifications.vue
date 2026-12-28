<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18nStore } from '@/stores/i18n'
import EtudiantLayout from './EtudiantLayout.vue'

defineOptions({ name: 'JustificationsEtudiant' })

const route = useRoute()
const i18n = useI18nStore()
const chargement = ref(true)
const occupe = ref(false)
const erreur = ref('')
const erreurForm = ref('')
const succes = ref('')
const justifications = ref([])
const absences = ref([])
const idSession = ref('')
const motif = ref('')

const nbEnAttente = computed(() => justifications.value.filter((j) => j.statut === 'en_attente').length)
const nbAcceptees = computed(() => justifications.value.filter((j) => j.statut === 'acceptee').length)
const nbRefusees = computed(() => justifications.value.filter((j) => j.statut === 'refusee').length)

const cartes = computed(() => [
  [justifications.value.length, i18n.t.justif.total, 'c1'],
  [nbEnAttente.value, i18n.t.justif.pending, 'c3'],
  [nbAcceptees.value, i18n.t.justif.accepted, 'c2'],
  [nbRefusees.value, i18n.t.justif.refused, 'c4'],
])

const formaterDateHeure = (iso) =>
  iso
    ? new Date(iso).toLocaleString(i18n.locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

async function charger() {
  chargement.value = true
  erreur.value = ''
  try {
    const r = await fetch('/api/etudiant/justifications', { credentials: 'include' })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) {
      erreur.value = data.message || i18n.t.justif.errLoad
      return
    }
    justifications.value = data.justifications ?? []
    absences.value = data.absencesAJustifier ?? []
    const preselect = route.query.seance ? String(route.query.seance) : ''
    if (preselect && absences.value.some((a) => String(a.id) === preselect)) {
      idSession.value = preselect
    } else if (!absences.value.some((a) => String(a.id) === idSession.value)) {
      idSession.value = ''
    }
  } catch {
    erreur.value = i18n.t.scanner.errServer
  } finally {
    chargement.value = false
  }
}

async function soumettre() {
  erreurForm.value = ''
  succes.value = ''
  if (!idSession.value) {
    erreurForm.value = i18n.t.justif.errSelect
    return
  }
  const propre = motif.value.trim()
  if (propre.length < 5) {
    erreurForm.value = i18n.t.justif.errShort
    return
  }
  occupe.value = true
  try {
    const r = await fetch('/api/etudiant/justifications', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idSession: Number(idSession.value), motif: propre }),
    })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) {
      erreurForm.value = data.message || i18n.t.justif.errSend
      return
    }
    succes.value = data.message || i18n.t.justif.sentOk
    motif.value = ''
    idSession.value = ''
    await charger()
  } catch {
    erreurForm.value = i18n.t.scanner.errServer
  } finally {
    occupe.value = false
  }
}

onMounted(charger)
</script>

<template>
  <EtudiantLayout :titre="i18n.t.nav.justifications">
    <main>
      <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>

      <section class="cartes">
        <article v-for="[valeur, texte, c] in cartes" :key="c" class="kpi" :class="c">
          <strong>{{ valeur }}</strong>
          <span>{{ texte }}</span>
        </article>
      </section>

      <div class="rangee egale">
        <section class="bloc">
          <h2>{{ i18n.t.justif.formTitle }}</h2>
          <p>{{ i18n.t.justif.formSub }}</p>
          <p v-if="chargement" role="status">{{ i18n.t.history.loading }}</p>
          <p v-else-if="!absences.length">{{ i18n.t.justif.emptyAbsences }}</p>
          <form v-else class="formulaire" @submit.prevent="soumettre">
            <label>
              {{ i18n.t.justif.sessionLabel }}
              <select v-model="idSession" required>
                <option value="" disabled>{{ i18n.t.justif.chooseAbsence }}</option>
                <option v-for="a in absences" :key="a.id" :value="String(a.id)">
                  {{ a.module }} — {{ a.nom }} ({{ formaterDateHeure(a.debut) }})
                </option>
              </select>
            </label>
            <label>
              {{ i18n.t.justif.reasonLabel }} ({{ motif.length }}/1000)
              <textarea v-model="motif" maxlength="1000" required></textarea>
            </label>
            <p v-if="erreurForm" class="alerte" role="alert">{{ erreurForm }}</p>
            <p v-if="succes" class="succes" role="status">{{ succes }}</p>
            <button class="plein" :disabled="occupe">
              {{ occupe ? i18n.t.justif.sending : i18n.t.justif.submit }}
            </button>
          </form>
        </section>

        <section class="bloc">
          <h2>{{ i18n.t.justif.trackTitle }}</h2>
          <p>{{ i18n.t.justif.trackSub }}</p>
          <p v-if="chargement" role="status">{{ i18n.t.history.loading }}</p>
          <p v-else-if="!justifications.length">{{ i18n.t.justif.emptyList }}</p>
          <div v-for="j in justifications" :key="j.id" class="demande">
            <div class="demande-tete">
              <strong>{{ j.module }} · {{ j.nom_session }}</strong>
              <span
                class="etat"
                :class="{ non: j.statut === 'refusee', attente: j.statut === 'en_attente' }"
              >
                ● {{ i18n.t.student.status[j.statut] ?? j.statut }}
              </span>
            </div>
            <p>{{ j.motif }}</p>
            <small>
              {{ i18n.t.justif.sessionOf }} {{ formaterDateHeure(j.debut) }} ·
              {{ i18n.t.justif.submittedOn }} {{ formaterDateHeure(j.date_depot) }}
            </small>
            <div v-if="j.commentaire || j.date_traitement" class="reponse">
              <strong>{{ j.enseignant }} :</strong> {{ j.commentaire || i18n.t.justif.noComment }}
            </div>
          </div>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
