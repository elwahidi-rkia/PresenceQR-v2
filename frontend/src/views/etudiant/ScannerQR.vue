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

function formaterDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formaterHeure(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

const libelleOrigine = {
  qr: 'QR code',
  code_court: 'Code court',
  manuel: 'Saisie manuelle',
}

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
      <div class="pointage-wrap">
        <!-- Écran de confirmation après pointage réussi -->
        <section v-if="confirmation" class="bloc">
          <div class="pointage-statut" :class="confirmation.presence.statut">
            <svg viewBox="0 0 24 24">
              <path
                :d="confirmation.presence.statut === 'present' ? i.checkCircle : i.horloge"
              />
            </svg>
            <h2>
              {{
                confirmation.presence.statut === 'present'
                  ? 'Présence enregistrée !'
                  : 'Présence enregistrée (en retard)'
              }}
            </h2>
            <p style="margin: 0">
              {{ confirmation.seance.module }} — {{ confirmation.seance.nom }}
            </p>
          </div>
          <div class="formulaire" style="margin-top: 1rem">
            <div class="info">
              <span>Heure serveur</span>
              {{ formaterHeure(confirmation.presence.heure_pointage) }}
            </div>
            <div class="info">
              <span>Mode de pointage</span>
              {{ libelleOrigine[confirmation.presence.origine] ?? confirmation.presence.origine }}
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 0.4rem">
              <button class="plein" @click="router.push('/etudiant/historique')">
                Voir mon historique
              </button>
              <button class="btn" @click="router.push('/etudiant')">Retour à l’accueil</button>
            </div>
          </div>
        </section>

        <!-- Chargement de la séance via QR -->
        <section v-else-if="chargement" class="bloc">
          <p class="vide">Vérification de la séance en cours…</p>
        </section>

        <!-- Détails de la séance (QR scanné ou code court vérifié) -->
        <section v-else-if="seance" class="bloc">
          <h2>{{ seance.module }}</h2>
          <p>{{ seance.nom }}</p>

          <div class="formulaire">
            <div class="info"><span>Groupe</span>{{ seance.groupe }}</div>
            <div class="info"><span>Enseignant</span>{{ seance.enseignant }}</div>
            <div class="info"><span>Date</span>{{ formaterDate(seance.debut) }}</div>
            <div class="info">
              <span>Horaires</span>{{ formaterHeure(seance.debut) }} – {{ formaterHeure(seance.fin) }}
            </div>

            <div v-if="seance.dejaPointee" class="message succes" role="status">
              <svg viewBox="0 0 24 24"><path :d="i.checkCircle" /></svg>
              <div>
                <strong>Vous avez déjà pointé pour cette séance.</strong>
                <div style="font-size: 0.82rem; margin-top: 0.2rem">
                  Statut :
                  {{ seance.presence?.statut === 'retard' ? 'En retard' : 'Présent' }} · Enregistré
                  à {{ formaterHeure(seance.presence?.heurePointage) }} (heure du serveur).
                </div>
              </div>
            </div>

            <div v-else-if="seance.raisonBlocage" class="message erreur" role="alert">
              <svg viewBox="0 0 24 24"><path :d="i.alerte" /></svg>
              <span>{{ seance.raisonBlocage }}</span>
            </div>

            <template v-else-if="idSession && !jeton && !modeCodeValide">
              <div class="message avertissement" role="status">
                <svg viewBox="0 0 24 24"><path :d="i.alerte" /></svg>
                <span>
                  Pour valider votre présence, scannez le QR code projeté ou saisissez le code
                  court affiché par l’enseignant.
                </span>
              </div>
              <form class="formulaire" @submit.prevent="verifierCode">
                <label for="code-court-direct">
                  Code court de la séance
                  <input
                    id="code-court-direct"
                    v-model="codeCourt"
                    class="code-input"
                    maxlength="6"
                    autocomplete="off"
                    autocapitalize="characters"
                    placeholder="A1B2C3"
                    required
                  />
                </label>
                <button class="plein" type="submit" :disabled="occupe">
                  {{ occupe ? 'Vérification…' : 'Vérifier le code' }}
                </button>
              </form>
            </template>

            <template v-else>
              <div v-if="seance.statutPrevu === 'retard'" class="message avertissement" role="status">
                <svg viewBox="0 0 24 24"><path :d="i.horloge" /></svg>
                <span>
                  Le seuil de retard est dépassé : votre présence sera enregistrée comme
                  <strong>en retard</strong> selon l’heure du serveur.
                </span>
              </div>
              <button class="plein" :disabled="occupe" @click="confirmerPresence">
                <svg viewBox="0 0 24 24"><path :d="i.check" /></svg>
                {{ occupe ? 'Enregistrement…' : 'Confirmer ma présence' }}
              </button>
            </template>

            <p v-if="erreur" class="message erreur" role="alert">{{ erreur }}</p>

            <div style="display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 0.3rem">
              <button v-if="modeCodeValide" class="btn" @click="reinitialiserCode">
                Saisir un autre code
              </button>
              <button class="btn" @click="router.push('/etudiant')">Retour au tableau de bord</button>
            </div>
          </div>
        </section>

        <!-- Formulaire de saisie du code court (P1-F22) -->
        <section v-if="!idSession && !confirmation && !seance" class="bloc">
          <h2>Saisir le code court de séance</h2>
          <p>
            Si votre téléphone ne lit pas le QR code projeté, entrez le code à 6 caractères affiché
            à l’écran.
          </p>
          <form class="formulaire" @submit.prevent="verifierCode">
            <label for="code-court">
              Code de séance (6 caractères)
              <input
                id="code-court"
                v-model="codeCourt"
                class="code-input"
                maxlength="6"
                autocomplete="off"
                autocapitalize="characters"
                placeholder="A1B2C3"
                required
              />
            </label>
            <p v-if="erreur" class="message erreur" role="alert">{{ erreur }}</p>
            <button class="plein" type="submit" :disabled="occupe">
              <svg viewBox="0 0 24 24"><path :d="i.scan" /></svg>
              {{ occupe ? 'Vérification…' : 'Vérifier le code' }}
            </button>
          </form>
        </section>

        <!-- Message d'erreur sur lien QR invalide -->
        <section v-if="idSession && !chargement && !seance && erreur" class="bloc">
          <h2>Pointage impossible</h2>
          <p class="message erreur" role="alert">{{ erreur }}</p>
          <div style="display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1rem">
            <button class="plein" @click="router.push('/etudiant/scanner')">
              Utiliser le code court
            </button>
            <button class="btn" @click="router.push('/etudiant')">Retour au tableau de bord</button>
          </div>
        </section>

        <!-- Aide caméra native (contrainte HTTP réseau local) -->
        <section v-if="!idSession && !confirmation" class="bloc">
          <h2>Utiliser le QR code</h2>
          <p>
            Ouvrez directement l’appareil photo natif de votre téléphone et visez le QR code projeté
            par l’enseignant. Le lien vous ouvrira automatiquement l’écran de pointage de la bonne
            séance.
          </p>
          <div class="message">
            <svg viewBox="0 0 24 24"><path :d="i.cadenas" /></svg>
            <span>
              L’heure enregistrée est toujours celle du serveur de l’école. Un code expiré ou
              partagé après renouvellement est refusé automatiquement.
            </span>
          </div>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
