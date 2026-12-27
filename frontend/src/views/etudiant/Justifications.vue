<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'

defineOptions({ name: 'JustificationsEtudiant' })

const route = useRoute()
const chargement = ref(true)
const occupe = ref(false)
const erreur = ref('')
const erreurForm = ref('')
const succes = ref('')
const justifications = ref([])
const absences = ref([])
const idSession = ref('')
const motif = ref('')

const libelle = { en_attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée' }
const nbEnAttente = computed(() => justifications.value.filter((j) => j.statut === 'en_attente').length)
const nbAcceptees = computed(() => justifications.value.filter((j) => j.statut === 'acceptee').length)
const nbRefusees = computed(() => justifications.value.filter((j) => j.statut === 'refusee').length)

const cartes = computed(() => [
  [justifications.value.length, 'Total déposées', 'c1'],
  [nbEnAttente.value, 'En attente', 'c2'],
  [nbAcceptees.value, 'Acceptées', 'c5'],
  [nbRefusees.value, 'Refusées', 'c4'],
])

const formaterDateHeure = (iso) =>
  iso
    ? new Date(iso).toLocaleString('fr-FR', {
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
      erreur.value = data.message || 'Impossible de charger les justifications.'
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
    erreur.value = 'Impossible de joindre le serveur.'
  } finally {
    chargement.value = false
  }
}

async function soumettre() {
  erreurForm.value = ''
  succes.value = ''
  if (!idSession.value) {
    erreurForm.value = 'Sélectionnez la séance concernée.'
    return
  }
  const propre = motif.value.trim()
  if (propre.length < 5) {
    erreurForm.value = 'Décrivez le motif en au moins 5 caractères.'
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
      erreurForm.value = data.message || 'Envoi impossible.'
      return
    }
    succes.value = data.message || 'Justification transmise.'
    motif.value = ''
    idSession.value = ''
    await charger()
  } catch {
    erreurForm.value = 'Impossible de joindre le serveur.'
  } finally {
    occupe.value = false
  }
}

onMounted(charger)
</script>

<template>
  <EtudiantLayout titre="Justifications">
    <main>
      <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>

      <section class="cartes">
        <article v-for="[valeur, texte, c] in cartes" :key="texte" :class="c">
          <strong>{{ valeur }}</strong>{{ texte }}
        </article>
      </section>

      <div class="rangee egale">
        <section class="bloc">
          <h2>Déposer une justification</h2>
          <p>Indiquez le motif de votre absence sur une séance clôturée.</p>
          <p v-if="chargement" role="status">Chargement…</p>
          <p v-else-if="!absences.length">Aucune absence non justifiée pour le moment.</p>
          <form v-else class="formulaire" @submit.prevent="soumettre">
            <label>
              Séance concernée
              <select v-model="idSession" required>
                <option value="" disabled>Choisir une absence…</option>
                <option v-for="a in absences" :key="a.id" :value="String(a.id)">
                  {{ a.module }} — {{ a.nom }} ({{ formaterDateHeure(a.debut) }})
                </option>
              </select>
            </label>
            <label>
              Motif ({{ motif.length }}/1000)
              <textarea v-model="motif" maxlength="1000" required></textarea>
            </label>
            <p v-if="erreurForm" class="alerte" role="alert">{{ erreurForm }}</p>
            <p v-if="succes" class="succes" role="status">{{ succes }}</p>
            <button class="plein" :disabled="occupe">{{ occupe ? 'Envoi…' : 'Envoyer' }}</button>
          </form>
        </section>

        <section class="bloc">
          <h2>Suivi de mes demandes</h2>
          <p>Statut et commentaire de l’enseignant.</p>
          <p v-if="chargement" role="status">Chargement…</p>
          <p v-else-if="!justifications.length">Aucune justification déposée.</p>
          <div v-for="j in justifications" :key="j.id" class="demande">
            <div class="demande-tete">
              <strong>{{ j.module }} · {{ j.nom_session }}</strong>
              <span
                class="etat"
                :class="{ non: j.statut === 'refusee', attente: j.statut === 'en_attente' }"
              >
                ● {{ libelle[j.statut] ?? j.statut }}
              </span>
            </div>
            <p>{{ j.motif }}</p>
            <small>Séance du {{ formaterDateHeure(j.debut) }} · Déposée le {{ formaterDateHeure(j.date_depot) }}</small>
            <div v-if="j.commentaire || j.date_traitement" class="reponse">
              <strong>{{ j.enseignant }} :</strong> {{ j.commentaire || 'Aucun commentaire.' }}
            </div>
          </div>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
