<script setup>
import { onMounted, ref } from 'vue'
import EtudiantLayout from './EtudiantLayout.vue'

const p = ref(null)
const erreur = ref('')

const formaterDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—'

onMounted(async () => {
  const r = await fetch('/api/etudiant/profil', { credentials: 'include' }).catch(() => null)
  if (r?.ok) p.value = await r.json()
  else erreur.value = 'Impossible de charger le profil.'
})
</script>

<template>
  <EtudiantLayout titre="Mon profil">
    <main>
      <p v-if="erreur && !p" class="alerte" role="alert">{{ erreur }}</p>
      <div v-if="p" class="rangee egale">
        <section class="bloc">
          <h2>Mon profil</h2>
          <p>Vos informations de compte en lecture seule.</p>
          <div class="formulaire">
            <div class="info"><span>Identifiant</span>ETU-{{ p.id }}</div>
            <div class="info"><span>Rôle</span>Étudiant</div>
            <div class="info"><span>Nom complet</span>{{ p.nom }}</div>
            <div class="info"><span>Adresse e-mail</span>{{ p.email }}</div>
            <div class="info">
              <span>Groupe</span>{{ p.groupe ? `${p.groupe.nom} (${p.groupe.code})` : '—' }}
            </div>
            <div class="info"><span>Créé le</span>{{ formaterDate(p.dateCreation) }}</div>
            <RouterLink class="lien-securite" to="/mot-de-passe?retour=/etudiant/profil">
              Changer mon mot de passe
            </RouterLink>
          </div>
        </section>
        <section class="bloc">
          <h2>Sécurité du compte</h2>
          <p>Votre rôle et votre groupe sont fixés par l’administration.</p>
          <div class="formulaire">
            <RouterLink class="lien-bouton" to="/mot-de-passe?retour=/etudiant/profil">
              Modifier mon mot de passe
            </RouterLink>
          </div>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
