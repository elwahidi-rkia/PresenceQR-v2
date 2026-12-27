<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EtudiantLayout from './EtudiantLayout.vue'
import i from './icones.js'

const route = useRoute()
const router = useRouter()

const idSession = computed(() => route.params.id ?? null)
const jeton = computed(() => (typeof route.query.t === 'string' ? route.query.t.trim() : ''))

const chargement = ref(false)
const occupe = ref(false)
const seance = ref(null)
const confirmation = ref(null)
const erreur = ref('')
const codeCourt = ref('')
const modeCodeValide = ref('')

const titrePage = computed(() => (idSession.value ? 'Pointage de séance' : 'Pointer une séance'))

const formaterDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '—'
const formaterHeure = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—'

const libelleOrigine = { qr: 'QR code', code_court: 'Code court', manuel: 'Saisie manuelle' }

async function chargerSeance() {
  if (!idSession.value) return
  chargement.value = true
  erreur.value = ''
  confirmation.value = null
  seance.value = null
  modeCodeValide.value = ''
  try {
    const query = jeton.value ? `?t=${encodeURIComponent(jeton.value)}` : ''
    const r = await fetch(`/api/etudiant/pointage/${encodeURIComponent(idSession.value)}${query}`, {
      credentials: 'include',
    })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) {
      erreur.value = data.message || 'Impossible de charger cette séance.'
      return
    }
    seance.value = data
  } catch {
    erreur.value = 'Impossible de joindre le serveur.'
  } finally {
    chargement.value = false
  }
}

async function verifierCode() {
  erreur.value = ''
  confirmation.value = null
  seance.value = null
  const code = codeCourt.value.trim().replace(/\s+/g, '').toUpperCase()
  if (!/^[A-F0-9]{6}$/.test(code)) {
    erreur.value = 'Saisissez un code de séance valide (6 caractères hexadécimaux).'
    return
  }
  occupe.value = true
  try {
    const r = await fetch('/api/etudiant/code-court/verifier', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codeCourt: code }),
    })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) {
      erreur.value = data.message || 'Code de séance invalide ou expiré.'
      return
    }
    modeCodeValide.value = code
    seance.value = data
  } catch {
    erreur.value = 'Impossible de joindre le serveur.'
  } finally {
    occupe.value = false
  }
}

async function confirmerPresence() {
  if (!seance.value) return
  erreur.value = ''
  occupe.value = true
  try {
    const payload = modeCodeValide.value
      ? { codeCourt: modeCodeValide.value }
      : { idSession: seance.value.id, jeton: jeton.value }
    const r = await fetch('/api/etudiant/pointage', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await r.json().catch(() => ({}))
    if (!r.ok) {
      erreur.value = data.message || 'Impossible d’enregistrer votre présence.'
      return
    }
    confirmation.value = data
    seance.value = {
      ...seance.value,
      dejaPointee: true,
      presence: {
        statut: data.presence.statut,
        heurePointage: data.presence.heure_pointage,
        origine: data.presence.origine,
      },
      raisonBlocage: null,
    }
  } catch {
    erreur.value = 'Impossible de joindre le serveur.'
  } finally {
    occupe.value = false
  }
}

function reinitialiserCode() {
  seance.value = null
  confirmation.value = null
  modeCodeValide.value = ''
  codeCourt.value = ''
  erreur.value = ''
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
            <div>
              <dt>Statut</dt>
              <dd>
                <span class="etat" :class="{ attente: confirmation.presence.statut === 'retard' }">
                  ● {{ confirmation.presence.statut === 'retard' ? 'En retard' : 'Présent' }}
                </span>
              </dd>
            </div>
            <div><dt>Heure serveur</dt><dd>{{ formaterHeure(confirmation.presence.heure_pointage) }}</dd></div>
            <div><dt>Origine</dt><dd>{{ libelleOrigine[confirmation.presence.origine] ?? confirmation.presence.origine }}</dd></div>
          </dl>
          <div class="boutons" style="margin-top: 1rem">
            <button class="plein" @click="router.push('/etudiant/historique')">Voir l’historique</button>
            <button class="btn" @click="router.push('/etudiant')">Tableau de bord</button>
          </div>
        </section>

        <section v-else-if="chargement" class="bloc">
          <p role="status">Chargement de la séance…</p>
        </section>

        <section v-else-if="seance" class="bloc">
          <h2>{{ seance.module }}</h2>
          <p>{{ seance.nom }}</p>
          <dl>
            <div><dt>Groupe</dt><dd>{{ seance.groupe }}</dd></div>
            <div><dt>Enseignant</dt><dd>{{ seance.enseignant }}</dd></div>
            <div><dt>Date</dt><dd>{{ formaterDate(seance.debut) }}</dd></div>
            <div><dt>Horaires</dt><dd>{{ formaterHeure(seance.debut) }} – {{ formaterHeure(seance.fin) }}</dd></div>
            <div v-if="seance.dejaPointee">
              <dt>Statut</dt>
              <dd>
                <span class="etat" :class="{ attente: seance.presence?.statut === 'retard' }">
                  ● {{ seance.presence?.statut === 'retard' ? 'En retard' : 'Présent' }} ({{ formaterHeure(seance.presence?.heurePointage) }})
                </span>
              </dd>
            </div>
          </dl>

          <p v-if="seance.dejaPointee" class="succes" style="margin-top: 0.8rem" role="status">
            Vous avez déjà pointé pour cette séance.
          </p>
          <p v-else-if="seance.raisonBlocage" class="alerte" style="margin-top: 0.8rem" role="alert">
            {{ seance.raisonBlocage }}
          </p>
          <form
            v-else-if="idSession && !jeton && !modeCodeValide"
            class="formulaire"
            style="margin-top: 0.9rem"
            @submit.prevent="verifierCode"
          >
            <label>
              Code court de la séance
              <input
                v-model="codeCourt"
                class="code-input"
                maxlength="6"
                autocomplete="off"
                autocapitalize="characters"
                placeholder="A1B2C3"
                required
              />
            </label>
            <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
            <button class="plein" :disabled="occupe">{{ occupe ? 'Vérification…' : 'Vérifier le code' }}</button>
          </form>
          <template v-else>
            <p v-if="seance.statutPrevu === 'retard'" style="margin-top: 0.8rem">
              Le seuil de retard est dépassé : votre présence sera enregistrée comme « en retard ».
            </p>
            <p v-if="erreur" class="alerte" style="margin-top: 0.6rem" role="alert">{{ erreur }}</p>
            <div class="boutons" style="margin-top: 1rem">
              <button class="plein" :disabled="occupe" @click="confirmerPresence">
                <svg viewBox="0 0 24 24"><path :d="i.check" /></svg>
                {{ occupe ? 'Enregistrement…' : 'Confirmer ma présence' }}
              </button>
              <button v-if="modeCodeValide" class="btn" @click="reinitialiserCode">Autre code</button>
            </div>
          </template>
        </section>

        <section v-if="!idSession && !confirmation && !seance" class="bloc">
          <h2>Code court de séance</h2>
          <p>Saisissez le code à 6 caractères affiché à côté du QR code projeté.</p>
          <form class="formulaire" @submit.prevent="verifierCode">
            <label>
              Code de séance
              <input
                v-model="codeCourt"
                class="code-input"
                maxlength="6"
                autocomplete="off"
                autocapitalize="characters"
                placeholder="A1B2C3"
                required
              />
            </label>
            <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
            <button class="plein" :disabled="occupe">
              {{ occupe ? 'Vérification…' : 'Vérifier le code' }}
            </button>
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
          <p>Utilisez l’appareil photo natif de votre téléphone pour scanner le QR code projeté.</p>
          <dl>
            <div><dt>Horodatage</dt><dd>Heure enregistrée par le serveur uniquement</dd></div>
            <div><dt>Sécurité</dt><dd>Chaque code expire automatiquement après renouvellement</dd></div>
            <div><dt>Unicité</dt><dd>Une seule présence autorisée par séance</dd></div>
          </dl>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
