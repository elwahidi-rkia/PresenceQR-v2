<script setup>
import { onMounted, ref } from 'vue'
import { useI18nStore } from '@/stores/i18n'
import EtudiantLayout from './EtudiantLayout.vue'

const i18n = useI18nStore()
const p = ref(null)
const erreur = ref('')

const formaterDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString(i18n.locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '—'

onMounted(async () => {
  const r = await fetch('/api/etudiant/profil', { credentials: 'include' }).catch(() => null)
  if (r?.ok) p.value = await r.json()
  else erreur.value = i18n.t.profile.errLoad
})
</script>

<template>
  <EtudiantLayout :titre="i18n.t.nav.profile">
    <main>
      <p v-if="erreur && !p" class="alerte" role="alert">{{ erreur }}</p>
      <div v-if="p" class="rangee egale">
        <section class="bloc">
          <h2>{{ i18n.t.profile.title }}</h2>
          <p>{{ i18n.t.profile.sub }}</p>
          <div class="formulaire">
            <div class="info"><span>{{ i18n.t.profile.id }}</span>ETU-{{ p.id }}</div>
            <div class="info"><span>{{ i18n.t.profile.role }}</span>{{ i18n.t.profile.student }}</div>
            <div class="info"><span>{{ i18n.t.profile.fullName }}</span>{{ p.nom }}</div>
            <div class="info"><span>{{ i18n.t.profile.email }}</span>{{ p.email }}</div>
            <div class="info">
              <span>{{ i18n.t.profile.group }}</span>
              {{ p.groupe ? `${p.groupe.nom} (${p.groupe.code})` : '—' }}
            </div>
            <div class="info"><span>{{ i18n.t.profile.createdAt }}</span>{{ formaterDate(p.dateCreation) }}</div>
          </div>
        </section>

        <section class="bloc uca-zellige-light">
          <h2>{{ i18n.t.profile.secTitle }}</h2>
          <p>{{ i18n.t.profile.secSub }}</p>
          <div class="formulaire">
            <RouterLink class="uca-btn" to="/mot-de-passe?retour=/etudiant/profil">
              {{ i18n.t.profile.changePwdBtn }}
            </RouterLink>
          </div>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
