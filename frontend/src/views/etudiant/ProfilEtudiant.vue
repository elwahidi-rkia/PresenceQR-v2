<script setup>
import { onMounted, ref } from 'vue'
import EtudiantLayout from './EtudiantLayout.vue'
import i from './icones.js'

const p = ref(null)
const erreur = ref('')

function formaterDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

onMounted(async () => {
  const r = await fetch('/api/etudiant/profil', { credentials: 'include' }).catch(() => null)
  if (r?.ok) p.value = await r.json()
  else erreur.value = 'Impossible de charger votre profil.'
})
</script>

<template>
  <EtudiantLayout titre="Mon profil">
    <main>
      <p v-if="erreur" class="message erreur" role="alert">{{ erreur }}</p>

      <div v-if="p" class="rangee egale">
        <section class="bloc">
          <h2>Informations personnelles</h2>
          <p>Vos informations de compte en lecture seule.</p>
          <div class="formulaire">
            <div class="info"><span>Identifiant</span>ETU-{{ p.id }}</div>
            <div class="info"><span>Nom complet</span>{{ p.nom }}</div>
            <div class="info"><span>Adresse e-mail</span>{{ p.email }}</div>
            <div class="info"><span>Rôle</span>Étudiant</div>
            <div class="info">
              <span>Groupe</span>
              {{ p.groupe ? `${p.groupe.nom} (${p.groupe.code})` : 'Non affecté' }}
            </div>
            <div class="info"><span>Compte créé le</span>{{ formaterDate(p.dateCreation) }}</div>
          </div>
        </section>

        <section class="bloc">
          <h2>Sécurité du compte</h2>
          <p>Protégez votre accès à PrésenceQR.</p>
          <div class="formulaire">
            <div class="message">
              <svg viewBox="0 0 24 24"><path :d="i.cadenas" /></svg>
              <span>
                Votre groupe et votre rôle sont attribués par l’administration et ne peuvent pas
                être modifiés depuis votre espace.
              </span>
            </div>
            <RouterLink class="lien-bouton" to="/mot-de-passe?retour=/etudiant/profil">
              <svg viewBox="0 0 24 24"><path :d="i.cadenas" /></svg>
              Changer mon mot de passe
            </RouterLink>
          </div>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
