<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18nStore } from '@/stores/i18n'
import LangSwitcher from '@/components/LangSwitcher.vue'
import UcaFooter from '@/components/UcaFooter.vue'
import i from './icones.js'
import './etudiant.css'

defineProps({ titre: { type: String, required: true } })

const router = useRouter()
const route = useRoute()
const i18n = useI18nStore()

const profil = ref(null)
const seancesOuvertes = ref([])
const lues = ref(lireLues())
const fenetre = ref(null)
const menuOuvert = ref(false)
let minuterie

const menuItems = computed(() => [
  { icon: 'bord', label: i18n.t.nav.dashboard, path: '/etudiant' },
  { icon: 'scan', label: i18n.t.nav.scan, path: '/etudiant/scanner', alt: '/pointage' },
  { icon: 'historique', label: i18n.t.nav.history, path: '/etudiant/historique' },
  { icon: 'fichier', label: i18n.t.nav.justifications, path: '/etudiant/justifications' },
  { icon: 'user', label: i18n.t.nav.profile, path: '/etudiant/profil' },
])

function isActive(item) {
  if (item.path === '/etudiant') return route.path === '/etudiant'
  return route.path.startsWith(item.path) || (item.alt && route.path.startsWith(item.alt))
}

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
    // ignore storage errors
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
const aujourdhui = computed(() =>
  new Date().toLocaleDateString(i18n.locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }),
)

function aller(path) {
  menuOuvert.value = false
  router.push(path)
}
async function actualiser() {
  const r = await fetch('/api/etudiant/tableau-de-bord', { credentials: 'include' }).catch(
    () => null,
  )
  if (r?.ok) seancesOuvertes.value = (await r.json()).seancesOuvertes ?? []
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
    <aside id="navigation" :class="{ ouvert: menuOuvert }">
      <div class="titre-nav">
        <strong>{{ i18n.t.nav.navigation }}</strong>
        <button :aria-label="i18n.t.nav.closeMenu" @click="menuOuvert = false">✕</button>
      </div>

      <RouterLink to="/etudiant" class="brand-box">
        <img src="/uca/logo-dark.webp" alt="Université Cadi Ayyad" />
        <span class="brand-meta">
          <strong>{{ i18n.t.brand.name }}</strong>
          <small>{{ i18n.t.brand.school }}</small>
        </span>
      </RouterLink>

      <div class="espace">
        <small>{{ i18n.t.student.spaceLabel }}</small>
        <strong>{{ groupeNom || i18n.t.brand.uni }}</strong>
      </div>

      <nav>
        <button
          v-for="item in menuItems"
          :key="item.path"
          :class="{ actif: isActive(item) }"
          @click="aller(item.path)"
        >
          <svg viewBox="0 0 24 24"><path :d="i[item.icon]" /></svg>
          {{ item.label }}
        </button>
      </nav>

      <div class="moi">
        <span class="avatar">{{ initiales || 'ET' }}</span>
        <span>{{ nom }}</span>
      </div>
      <button class="sortie" @click="deconnexion">
        <svg viewBox="0 0 24 24"><path :d="i.sortie" /></svg>
        {{ i18n.t.nav.logout }}
      </button>
    </aside>

    <div class="contenu">
      <header>
        <button
          class="burger"
          :aria-label="i18n.t.nav.openMenu"
          aria-controls="navigation"
          :aria-expanded="menuOuvert"
          @click="menuOuvert = true"
        >
          ☰
        </button>
        <div class="header-title">
          <small>{{ i18n.t.brand.uni }}</small>
          <strong>{{ titre }}</strong>
        </div>
        <span class="date">{{ aujourdhui }}</span>
        <LangSwitcher variant="light" />
        <button
          class="cloche"
          :aria-label="`${i18n.t.nav.notifications}, ${nonLues.length}`"
          @click="fenetre.showModal()"
        >
          <svg viewBox="0 0 24 24"><path :d="i.cloche" /></svg>
          <span v-if="nonLues.length" class="pastille-notif"></span>
        </button>
        <span class="avatar">{{ initiales || 'ET' }}</span>
      </header>

      <slot />

      <UcaFooter compact />

      <dialog ref="fenetre">
        <button class="croix" :aria-label="i18n.t.login.close" @click="fenetre.close()">✕</button>
        <h2>{{ i18n.t.nav.notifications }}</h2>
        <p>{{ i18n.t.nav.unreadCount(nonLues.length) }}</p>
        <button v-if="nonLues.length" @click="marquer(seancesOuvertes.map((s) => s.id))">
          {{ i18n.t.nav.markAllRead }}
        </button>
        <div
          v-for="s in seancesOuvertes"
          :key="s.id"
          class="notif"
          :class="{ lue: s.statut_presence || lues.includes(s.id) }"
        >
          <div>
            <strong>{{ s.statut_presence ? i18n.t.nav.recordedTitle : i18n.t.nav.openTitle }}</strong>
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
            {{ i18n.t.nav.markBtn }}
          </button>
        </div>
        <p v-if="!seancesOuvertes.length">{{ i18n.t.nav.noNotifications }}</p>
      </dialog>
    </div>
  </div>
</template>
