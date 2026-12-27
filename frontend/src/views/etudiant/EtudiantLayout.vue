<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import i from './icones.js'
import './etudiant.css'

defineProps({ titre: { type: String, required: true } })

const router = useRouter()
const profil = ref(null)
const seancesOuvertes = ref([])
const lues = ref(lireLues())
const fenetre = ref(null)
const menuOuvert = ref(false)
let minuterie

const liens = {
  'Tableau de bord': '/etudiant',
  'Pointer une séance': '/etudiant/scanner',
  Historique: '/etudiant/historique',
  Justifications: '/etudiant/justifications',
  'Mon profil': '/etudiant/profil',
}

const menu = [
  ['bord', 'Tableau de bord'],
  ['scan', 'Pointer une séance'],
  ['historique', 'Historique'],
  ['fichier', 'Justifications'],
  ['user', 'Mon profil'],
]

function lireLues() {
  try {
    return JSON.parse(localStorage.getItem('etudiant-notifications-lues')) ?? []
  } catch {
    return []
  }
}

function marquer(ids) {
  lues.value = [...new Set([...lues.value, ...ids])]
  try {
    localStorage.setItem('etudiant-notifications-lues', JSON.stringify(lues.value))
  } catch {
    // stockage indisponible : état conservé en mémoire
  }
}

const nonLues = computed(() =>
  seancesOuvertes.value.filter((s) => !s.statut_presence && !lues.value.includes(s.id)),
)

const nom = computed(() => profil.value?.nom ?? '')
const groupeNom = computed(() => profil.value?.groupe?.nom ?? '')
const initiales = computed(() =>
  nom.value
    .split(' ')
    .filter(Boolean)
    .map((m) => m[0])
    .join('')
    .slice(0, 2)
    .toUpperCase(),
)

const aujourdhui = new Date().toLocaleDateString('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

function aller(texte) {
  menuOuvert.value = false
  router.push(liens[texte])
}

async function actualiser() {
  const r = await fetch('/api/etudiant/tableau-de-bord', { credentials: 'include' }).catch(
    () => null,
  )
  if (r?.ok) {
    const data = await r.json()
    seancesOuvertes.value = data.seancesOuvertes ?? []
  }
}

const fermerAvecEchap = (e) => {
  if (e.key === 'Escape') menuOuvert.value = false
}

onMounted(async () => {
  window.addEventListener('keydown', fermerAvecEchap)
  const r = await fetch('/api/etudiant/profil', { credentials: 'include' }).catch(() => null)
  if (r?.ok) profil.value = await r.json()
  await actualiser()
  minuterie = setInterval(actualiser, 30000)
})

onUnmounted(() => {
  window.removeEventListener('keydown', fermerAvecEchap)
  clearInterval(minuterie)
})

async function deconnexion() {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
  router.push('/login')
}
</script>

<template>
  <div class="etudiant">
    <div v-if="menuOuvert" class="voile" @click="menuOuvert = false"></div>
    <aside id="navigation-etudiant" :class="{ ouvert: menuOuvert }">
      <div class="titre-nav">
        <strong>Navigation</strong>
        <button aria-label="Fermer le menu" @click="menuOuvert = false">✕</button>
      </div>
      <p class="logo">
        <span><svg viewBox="0 0 24 24"><path :d="i.qr" /></svg></span>
        Présence<b>QR</b>
      </p>
      <div class="espace">
        <small>ESPACE ÉTUDIANT</small>
        <strong>{{ groupeNom || 'Mon groupe' }}</strong>
      </div>
      <nav aria-label="Menu étudiant">
        <button
          v-for="[icone, texte] in menu"
          :key="texte"
          :class="{ actif: texte === titre }"
          :aria-current="texte === titre ? 'page' : undefined"
          @click="aller(texte)"
        >
          <svg viewBox="0 0 24 24"><path :d="i[icone]" /></svg>{{ texte }}
        </button>
      </nav>
      <div class="moi">
        <span class="avatar">{{ initiales || 'ET' }}</span>
        <div class="moi-texte">
          <strong>{{ nom || 'Étudiant' }}</strong>
          <small>{{ profil?.groupe?.code || 'Compte étudiant' }}</small>
        </div>
      </div>
      <button class="sortie" @click="deconnexion">
        <svg viewBox="0 0 24 24"><path :d="i.sortie" /></svg>Déconnexion
      </button>
    </aside>

    <div class="contenu">
      <header>
        <button
          class="burger"
          aria-label="Ouvrir le menu"
          aria-controls="navigation-etudiant"
          :aria-expanded="menuOuvert"
          @click="menuOuvert = true"
        >
          ☰
        </button>
        <strong>{{ titre }}</strong>
        <span class="date">{{ aujourdhui }}</span>
        <button
          class="cloche"
          :aria-label="`Notifications, ${nonLues.length} non lue(s)`"
          @click="fenetre.showModal()"
        >
          <svg viewBox="0 0 24 24"><path :d="i.cloche" /></svg>
          <span v-if="nonLues.length" class="pastille-notif"></span>
        </button>
        <span class="avatar" aria-hidden="true">{{ initiales || 'ET' }}</span>
      </header>

      <slot />

      <dialog ref="fenetre" aria-label="Notifications">
        <button class="croix" aria-label="Fermer" @click="fenetre.close()">✕</button>
        <h2>Notifications</h2>
        <p>{{ nonLues.length }} séance(s) à pointer</p>
        <button
          v-if="nonLues.length"
          class="btn"
          @click="marquer(seancesOuvertes.map((s) => s.id))"
        >
          Tout marquer comme lu
        </button>
        <div
          v-for="s in seancesOuvertes"
          :key="s.id"
          class="notif"
          :class="{ lue: s.statut_presence || lues.includes(s.id) }"
        >
          <div>
            <strong>{{ s.statut_presence ? 'Présence déjà enregistrée' : 'Séance ouverte' }}</strong>
            <small>{{ s.module }} · {{ s.nom }}</small>
          </div>
          <button
            v-if="!s.statut_presence"
            class="plein"
            @click="
              () => {
                fenetre.close()
                router.push(`/pointage/${s.id}`)
              }
            "
          >
            Pointer
          </button>
        </div>
        <p v-if="!seancesOuvertes.length" class="vide">Aucune séance ouverte pour votre groupe.</p>
      </dialog>
    </div>
  </div>
</template>
