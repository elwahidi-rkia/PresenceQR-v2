<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18nStore } from '@/stores/i18n'
import LangSwitcher from '@/components/LangSwitcher.vue'
import UcaFooter from '@/components/UcaFooter.vue'
import './auth.css'

const route = useRoute()
const router = useRouter()
const i18n = useI18nStore()
const ancien = ref('')
const nouveau = ref('')
const confirmation = ref('')
const erreur = ref('')

async function valider() {
  erreur.value = ''
  if (nouveau.value !== confirmation.value) {
    erreur.value = i18n.t.password.mismatch
    return
  }
  const r = await fetch('/api/auth/mot-de-passe', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ancien: ancien.value, nouveau: nouveau.value }),
  })
  if (r.ok) router.push(typeof route.query.retour === 'string' ? route.query.retour : '/login')
  else erreur.value = (await r.json().catch(() => ({}))).message ?? i18n.t.password.fail
}
</script>

<template>
  <div class="auth-shell">
    <header class="auth-topbar">
      <RouterLink to="/login" class="auth-brand">
        <img src="/uca/logo-dark.webp" alt="Université Cadi Ayyad" />
        <span class="auth-brand-text">
          <strong>{{ i18n.t.brand.name }}</strong>
          <small>{{ i18n.t.brand.school }} · {{ i18n.t.brand.uni }}</small>
        </span>
      </RouterLink>
      <div class="auth-topbar-actions">
        <LangSwitcher variant="light" />
      </div>
    </header>

    <main class="auth-hero-bg">
      <form class="auth-carte" @submit.prevent="valider">
        <span class="auth-eyebrow">{{ i18n.t.password.title }}</span>
        <h1>{{ i18n.t.password.heading }}</h1>
        <p>{{ i18n.t.password.sub }}</p>
        <label>
          {{ i18n.t.password.old }}
          <input v-model="ancien" type="password" autocomplete="current-password" required />
        </label>
        <label>
          {{ i18n.t.password.new }}
          <input
            v-model="nouveau"
            type="password"
            autocomplete="new-password"
            minlength="8"
            required
          />
        </label>
        <label>
          {{ i18n.t.password.confirm }}
          <input v-model="confirmation" type="password" autocomplete="new-password" required />
        </label>
        <p v-if="erreur" class="auth-erreur" role="alert">{{ erreur }}</p>
        <button class="uca-btn">{{ i18n.t.password.save }}</button>
        <RouterLink class="auth-link" :to="typeof route.query.retour === 'string' ? route.query.retour : '/login'">
          ← {{ i18n.t.password.back }}
        </RouterLink>
      </form>
    </main>

    <UcaFooter compact />
  </div>
</template>
