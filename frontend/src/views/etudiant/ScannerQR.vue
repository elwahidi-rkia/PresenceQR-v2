<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'
import i from './icones.js'

const route = useRoute()
const router = useRouter()

const idSession = computed(() => route.params.id ?? null)
const jeton = computed(() => (typeof route.query.t === 'string' ? route.query.t.trim() : ''))
const titrePage = computed(() => (idSession.value ? 'Pointage de séance' : 'Pointer une séance'))

const chargement = ref(false)
const occupe = ref(false)
const seance = ref(null)
const confirmation = ref(null)
const erreur = ref('')
const codeCourt = ref('')
const codeValide = ref('')

const origines = { qr: 'QR code', code_court: 'Code court', manuel: 'Saisie manuelle' }
const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '—'
const fmtHeure = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—'

async function appelApi(url, options) {
  erreur.value = ''
  const r = await fetch(url, { credentials: 'include', ...options }).catch(() => null)
  if (!r) {
    erreur.value = 'Impossible de joindre le serveur.'
    return null
  }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) {
    erreur.value = data.message || 'Une erreur est survenue.'
    return null
  }
  return data
}

async function chargerSeance() {
  if (!idSession.value) return
  chargement.value = true
  confirmation.value = seance.value = null
  codeValide.value = ''
  const q = jeton.value ? `?t=${encodeURIComponent(jeton.value)}` : ''
  seance.value = await appelApi(`/api/etudiant/pointage/${encodeURIComponent(idSession.value)}${q}`)
  chargement.value = false
}

async function verifierCode() {
  const code = codeCourt.value.trim().replace(/\s+/g, '').toUpperCase()
  if (!/^[A-F0-9]{6}$/.test(code)) {
    erreur.value = 'Code invalide (6 caractères hexadécimaux).'
    return
  }
  occupe.value = true
  const data = await appelApi('/api/etudiant/code-court/verifier', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ codeCourt: code }),
  })
  occupe.value = false
  if (!data) return
  codeValide.value = code
  seance.value = data
}

async function confirmer() {
  if (!seance.value) return
  occupe.value = true
  const payload = codeValide.value
    ? { codeCourt: codeValide.value }
    : { idSession: seance.value.id, jeton: jeton.value }
  const data = await appelApi('/api/etudiant/pointage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  occupe.value = false
  if (!data) return
  confirmation.value = data
  seance.value = {
    ...seance.value,
    dejaPointee: true,
    raisonBlocage: null,
    presence: {
      statut: data.presence.statut,
      heurePointage: data.presence.heure_pointage,
      origine: data.presence.origine,
    },
  }
}

function resetCode() {
  seance.value = confirmation.value = null
  codeValide.value = codeCourt.value = erreur.value = ''
}

onMounted(chargerSeance)
watch(() => [route.params.id, route.query.t], chargerSeance)
</script>

<template>
  <EtudiantLayout :titre="titrePage">
    <main>
      <div class="rangee egale">
        <section v-if="confirmation" class="bloc">
          <h2>{{ confirmation.presence.statut === 'present' ? 'Présence enregistrée' : 'Présence enregistrée (en retard)' }}</h2>
          <p>{{ confirmation.seance.module }} · {{ confirmation.seance.nom }}</p>
          <dl>
            <div><dt>Statut</dt><dd><span class="etat" :class="{ attente: confirmation.presence.statut === 'retard' }">● {{ confirmation.presence.statut === 'retard' ? 'En retard' : 'Présent' }}</span></dd></div>
            <div><dt>Heure serveur</dt><dd>{{ fmtHeure(confirmation.presence.heure_pointage) }}</dd></div>
            <div><dt>Origine</dt><dd>{{ origines[confirmation.presence.origine] ?? confirmation.presence.origine }}</dd></div>
          </dl>
          <div class="boutons" style="margin-top: 1rem">
            <button class="plein" @click="router.push('/etudiant/historique')">Voir l’historique</button>
            <button class="btn" @click="router.push('/etudiant')">Tableau de bord</button>
          </div>
        </section>

        <section v-else-if="chargement" class="bloc"><p role="status">Chargement…</p></section>

        <section v-else-if="seance" class="bloc">
          <h2>{{ seance.module }}</h2>
          <p>{{ seance.nom }}</p>
          <dl>
            <div><dt>Groupe</dt><dd>{{ seance.groupe }}</dd></div>
            <div><dt>Enseignant</dt><dd>{{ seance.enseignant }}</dd></div>
            <div><dt>Date</dt><dd>{{ fmtDate(seance.debut) }}</dd></div>
            <div><dt>Horaires</dt><dd>{{ fmtHeure(seance.debut) }} – {{ fmtHeure(seance.fin) }}</dd></div>
          </dl>
          <p v-if="seance.dejaPointee" class="succes" style="margin-top: 0.8rem" role="status">
            Déjà pointée à {{ fmtHeure(seance.presence?.heurePointage) }}.
          </p>
          <p v-else-if="seance.raisonBlocage" class="alerte" style="margin-top: 0.8rem" role="alert">
            {{ seance.raisonBlocage }}
          </p>
          <form v-else-if="idSession && !jeton && !codeValide" class="formulaire" style="margin-top: 0.9rem" @submit.prevent="verifierCode">
            <label>Code court<input v-model="codeCourt" class="code-input" maxlength="6" autocomplete="off" placeholder="A1B2C3" required /></label>
            <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
            <button class="plein" :disabled="occupe">Vérifier le code</button>
          </form>
          <template v-else>
            <p v-if="seance.statutPrevu === 'retard'" style="margin-top: 0.8rem">Seuil de retard dépassé.</p>
            <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
            <div class="boutons" style="margin-top: 1rem">
              <button class="plein" :disabled="occupe" @click="confirmer">
                <svg viewBox="0 0 24 24"><path :d="i.check" /></svg>Confirmer ma présence
              </button>
              <button v-if="codeValide" class="btn" @click="resetCode">Autre code</button>
            </div>
          </template>
        </section>

        <section v-if="!idSession && !confirmation && !seance" class="bloc">
          <h2>Code court de séance</h2>
          <p>Entrez le code à 6 caractères affiché près du QR code.</p>
          <form class="formulaire" @submit.prevent="verifierCode">
            <label>Code de séance<input v-model="codeCourt" class="code-input" maxlength="6" autocomplete="off" placeholder="A1B2C3" required /></label>
            <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
            <button class="plein" :disabled="occupe">Vérifier le code</button>
          </form>
        </section>

        <section v-if="idSession && !chargement && !seance && erreur" class="bloc">
          <h2>Pointage impossible</h2>
          <p class="alerte" role="alert">{{ erreur }}</p>
          <div class="boutons">
            <button class="plein" @click="router.push('/etudiant/scanner')">Utiliser le code court</button>
            <button class="btn" @click="router.push('/etudiant')">Tableau de bord</button>
          </div>
        </section>

        <section class="bloc">
          <h2>Pointage par QR code</h2>
          <p>Scannez le QR code projeté avec l’appareil photo de votre téléphone.</p>
          <dl>
            <div><dt>Heure</dt><dd>Fixée par le serveur uniquement</dd></div>
            <div><dt>Code</dt><dd>Valide pour une courte durée</dd></div>
            <div><dt>Unicité</dt><dd>Une présence par séance</dd></div>
          </dl>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
