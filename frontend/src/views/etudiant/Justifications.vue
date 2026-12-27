<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'
import i from './icones.js'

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

const libelleStatut = {
  en_attente: 'En attente',
  acceptee: 'Acceptée',
  refusee: 'Refusée',
}

const nbEnAttente = computed(
  () => justifications.value.filter((j) => j.statut === 'en_attente').length,
)
const nbAcceptees = computed(
  () => justifications.value.filter((j) => j.statut === 'acceptee').length,
)
const nbRefusees = computed(
  () => justifications.value.filter((j) => j.statut === 'refusee').length,
)

function formaterDateHeure(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function charger() {
  chargement.value = true
  erreur.value = ''
  try {
    const r = await fetch('/api/etudiant/justifications', { credentials: 'include' })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) {
      erreur.value = data.message || 'Impossible de charger vos justifications.'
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
      erreurForm.value = data.message || 'Impossible d’envoyer la justification.'
      return
    }
    succes.value = data.message || 'Justification envoyée avec succès.'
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
      <p v-if="erreur" class="message erreur" role="alert">{{ erreur }}</p>

      <section class="cartes" aria-label="Résumé des justifications">
        <article class="c5">
          <span><svg viewBox="0 0 24 24"><path :d="i.fichier" /></svg></span>
          <strong>{{ justifications.length }}</strong>Total déposées
        </article>
        <article class="c3">
          <span><svg viewBox="0 0 24 24"><path :d="i.horloge" /></svg></span>
          <strong>{{ nbEnAttente }}</strong>En attente
        </article>
        <article class="c2">
          <span><svg viewBox="0 0 24 24"><path :d="i.checkCircle" /></svg></span>
          <strong>{{ nbAcceptees }}</strong>Acceptées
        </article>
        <article class="c4">
          <span><svg viewBox="0 0 24 24"><path :d="i.xCircle" /></svg></span>
          <strong>{{ nbRefusees }}</strong>Refusées
        </article>
      </section>

      <div class="rangee egale">
        <section class="bloc">
          <h2>Déposer une justification</h2>
          <p>Expliquez en texte le motif de votre absence sur une séance clôturée.</p>

          <p v-if="chargement" class="vide">Chargement…</p>
          <p v-else-if="!absences.length" class="vide">
            Aucune absence non justifiée à traiter pour le moment.
          </p>

          <form v-else class="formulaire" @submit.prevent="soumettre">
            <label for="justif-seance">
              Séance concernée
              <select id="justif-seance" v-model="idSession" required>
                <option value="" disabled>Choisir une absence…</option>
                <option v-for="a in absences" :key="a.id" :value="String(a.id)">
                  {{ a.module }} — {{ a.nom }} ({{ formaterDateHeure(a.debut) }})
                </option>
              </select>
            </label>

            <label for="justif-motif">
              Motif de l’absence ({{ motif.length }}/1000)
              <textarea
                id="justif-motif"
                v-model="motif"
                maxlength="1000"
                placeholder="Ex. Rendez-vous médical, empêchement familial, transport…"
                required
              ></textarea>
            </label>

            <p v-if="erreurForm" class="message erreur" role="alert">{{ erreurForm }}</p>
            <p v-if="succes" class="message succes" role="status">{{ succes }}</p>

            <button class="plein" type="submit" :disabled="occupe">
              <svg viewBox="0 0 24 24"><path :d="i.plus" /></svg>
              {{ occupe ? 'Envoi en cours…' : 'Envoyer la justification' }}
            </button>
          </form>
        </section>

        <section class="bloc">
          <h2>Suivi de mes demandes</h2>
          <p>Statut et commentaire de votre enseignant.</p>

          <p v-if="chargement" class="vide">Chargement…</p>
          <p v-else-if="!justifications.length" class="vide">
            Vous n’avez déposé aucune justification.
          </p>

          <div v-else>
            <div v-for="j in justifications" :key="j.id" class="justif-carte">
              <div class="justif-tete">
                <div>
                  <strong>{{ j.module }} — {{ j.nom_session }}</strong>
                  <div style="font-size: 0.78rem; color: #6b6285">
                    Séance du {{ formaterDateHeure(j.debut) }}
                  </div>
                </div>
                <span class="badge-etat" :class="j.statut">
                  ● {{ libelleStatut[j.statut] ?? j.statut }}
                </span>
              </div>
              <p class="justif-motif">{{ j.motif }}</p>
              <small style="color: #6b6285">
                Déposée le {{ formaterDateHeure(j.date_depot) }}
              </small>
              <div v-if="j.commentaire || j.date_traitement" class="justif-reponse">
                <strong>Réponse de l’enseignant ({{ j.enseignant }}) :</strong>
                <div style="margin-top: 0.2rem">
                  {{ j.commentaire || 'Aucun commentaire laissé.' }}
                </div>
                <small v-if="j.date_traitement" style="color: #6b6285">
                  Traitée le {{ formaterDateHeure(j.date_traitement) }}
                </small>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
