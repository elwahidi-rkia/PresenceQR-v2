<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { accueils } from '@/router'
import illustration from '@/assets/illustration-qr.svg'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/manrope/800.css'

const route = useRoute()
const router = useRouter()
const email = ref('')
const motDePasse = ref('')
const seSouvenir = ref(false)
const voir = ref(false)
const chargement = ref(false)
const erreur = ref('')
const champs = reactive({ email: '', mdp: '' })
const fenetre = ref(null)
const aide = ref('')

const icones = {
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17l2 2 4-5',
  cadenas: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  oeil: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM9 12a3 3 0 106 0 3 3 0 10-6 0',
  barre: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM4 4l16 16',
  fleche: 'M4 12h16M14 6l6 6-6 6',
}

function ouvrir(texte) {
  aide.value = texte
  fenetre.value.showModal()
}

function valider() {
  champs.email = /^\S+@\S+\.\S+$/.test(email.value) ? '' : 'Saisissez une adresse e-mail valide.'
  champs.mdp = motDePasse.value ? '' : 'Saisissez votre mot de passe.'
  return !champs.email && !champs.mdp
}

async function seConnecter() {
  erreur.value = ''
  if (!valider()) return
  chargement.value = true
  try {
    const r = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.value, motDePasse: motDePasse.value, seSouvenir: seSouvenir.value }),
    })
    if (r.ok) {
      const u = await r.json()
      const q = route.query.retour
      const retour = typeof q === 'string' && q.startsWith('/') && !q.startsWith('//') ? q : accueils[u.role]
      router.push(u.doitChanger ? { path: '/mot-de-passe', query: { retour } } : retour)
    }
    else if (r.status === 401) erreur.value = 'E-mail ou mot de passe incorrect.'
    else if (r.status === 429) erreur.value = 'Trop d’essais. Réessayez plus tard.'
    else erreur.value = 'La connexion est indisponible pour le moment.'
  } catch {
    erreur.value = 'Impossible de joindre le serveur.'
  } finally {
    chargement.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="bande">
      <p class="logo">
        <span class="marque"><svg viewBox="0 0 24 24"><path :d="icones.qr" /></svg></span>
        <span>Présence<b>QR</b></span>
      </p>
      <span class="badge espace">● Espace universitaire</span>
    </header>

    <main class="bande">
      <section class="accueil">
        <span class="badge">✦ La présence réinventée</span>
        <h1>La présence <span>intelligente,</span> simplement<b>.</b></h1>
        <p>Un scan, et vous êtes là. Redécouvrez le suivi des présences sur votre campus.</p>
        <img :src="illustration" alt="" />
      </section>

      <form class="carte" novalidate @submit.prevent="seConnecter">
        <span class="pastille"><svg viewBox="0 0 24 24"><path :d="icones.cadenas" /></svg></span>
        <h2>Bon retour !</h2>
        <p class="sous">Connectez-vous à votre espace PrésenceQR.</p>

        <label for="email">Adresse e-mail</label>
        <div class="champ" :class="{ invalide: champs.email }">
          <svg viewBox="0 0 24 24"><path :d="icones.mail" /></svg>
          <input id="email" v-model.trim="email" type="email" autocomplete="username"
            placeholder="Votre adresse e-mail" :aria-invalid="!!champs.email" aria-describedby="e-email" />
        </div>
        <small id="e-email" class="rouge">{{ champs.email }}</small>

        <label for="mdp">Mot de passe</label>
        <div class="champ" :class="{ invalide: champs.mdp }">
          <svg viewBox="0 0 24 24"><path :d="icones.cadenas" /></svg>
          <input id="mdp" v-model="motDePasse" :type="voir ? 'text' : 'password'" autocomplete="current-password"
            placeholder="Votre mot de passe" :aria-invalid="!!champs.mdp" aria-describedby="e-mdp" />
          <button type="button" class="oeil" :aria-label="voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
            @click="voir = !voir">
            <svg viewBox="0 0 24 24"><path :d="voir ? icones.barre : icones.oeil" /></svg>
          </button>
        </div>
        <small id="e-mdp" class="rouge">{{ champs.mdp }}</small>

        <div class="options">
          <label><input v-model="seSouvenir" type="checkbox" /> Se souvenir de moi</label>
          <button type="button" class="lien"
            @click="ouvrir('Contactez l’administrateur pour obtenir un mot de passe temporaire.')">
            Mot de passe oublié ?
          </button>
        </div>

        <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>

        <button class="principal" :disabled="chargement">
          {{ chargement ? 'Connexion…' : 'Se connecter' }}
          <svg viewBox="0 0 24 24"><path :d="icones.fleche" /></svg>
        </button>
      </form>
    </main>

    <footer class="bande">
      <span>© 2026 PrésenceQR</span>
      <button type="button" class="lien" @click="ouvrir('Contactez l’administrateur de votre établissement.')">
        Besoin d’aide ?
      </button>
    </footer>

    <dialog ref="fenetre">
      <p>{{ aide }}</p>
      <button type="button" class="principal" @click="fenetre.close()">Fermer</button>
    </dialog>
  </div>
</template>

<style>
body { margin: 0; display: block; min-width: 0; }
#app { width: 100%; max-width: none; margin: 0; padding: 0; display: block; }
</style>

<style scoped>
* { box-sizing: border-box; }
/* --u = 1 "pixel du modèle" : toute la page garde les mêmes proportions */
.page { --u: clamp(0.75px, min(0.093vw, 0.16vh), 1.2px);
  min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; padding: 0 1rem;
  font: 400 calc(13 * var(--u)) Manrope, 'Segoe UI', sans-serif; color: #211640;
  background: radial-gradient(circle at 5% 35%, #e9d8ff, transparent 40%),
    radial-gradient(circle at 55% 95%, #f3ddff, transparent 35%),
    radial-gradient(circle at 100% 0, #ece3ff, transparent 35%), #faf8ff; }
.bande { width: 100%; max-width: calc(960 * var(--u)); margin: 0 auto; }
svg { width: 1.25em; height: 1.25em; flex: none; fill: none; stroke: currentColor;
  stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
b { color: #7433e0; }
header, footer { display: flex; justify-content: space-between; align-items: center; }
header { padding-top: calc(22 * var(--u)); }
.logo { display: flex; align-items: center; gap: calc(9 * var(--u)); margin: 0;
  font-size: calc(18 * var(--u)); font-weight: 800; letter-spacing: -0.03em; }
.marque, .pastille { display: grid; place-items: center; width: calc(33 * var(--u)); height: calc(33 * var(--u));
  border-radius: calc(10 * var(--u)); }
.marque { background: linear-gradient(135deg, #8b4cf0, #6320d0); color: #fff; }
.pastille { background: #eee5ff; color: #6d28d9; width: calc(36 * var(--u)); height: calc(36 * var(--u)); }
.badge { align-self: flex-start; padding: calc(5 * var(--u)) calc(11 * var(--u)); border: 1px solid #e3d8f8;
  border-radius: 99px; background: #ffffffa0; color: #5b3a94; font-size: calc(10 * var(--u));
  font-weight: 800; letter-spacing: 0.09em; text-transform: uppercase; }
.espace { align-self: center; }
main { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) calc(380 * var(--u));
  align-items: center; gap: calc(60 * var(--u)); padding: calc(10 * var(--u)) 0; }
.accueil { display: flex; flex-direction: column; }
h1 { margin: calc(14 * var(--u)) 0; font-size: calc(54 * var(--u)); font-weight: 800;
  line-height: 1.05; letter-spacing: -0.045em; }
h1 span { display: block; width: max-content; background: linear-gradient(90deg, #6d28d9, #b0368f);
  -webkit-background-clip: text; background-clip: text; color: transparent; }
.accueil p { max-width: calc(300 * var(--u)); margin: 0; line-height: 1.65; color: #5d5478; }
.accueil img { width: calc(320 * var(--u)); max-width: 100%; margin: calc(8 * var(--u)) 0 0 calc(20 * var(--u)); }
.carte { display: flex; flex-direction: column; padding: calc(26 * var(--u)) calc(28 * var(--u));
  background: #fffffff2; border: 1px solid #fff; border-radius: calc(24 * var(--u));
  box-shadow: 0 calc(24 * var(--u)) calc(60 * var(--u)) #6d28d91c; }
h2 { margin: calc(12 * var(--u)) 0 0; font-size: calc(24 * var(--u)); font-weight: 800; letter-spacing: -0.03em; }
.sous { margin: calc(3 * var(--u)) 0 calc(18 * var(--u)); font-size: calc(12 * var(--u)); color: #5d5478; }
.carte > label { margin-bottom: calc(6 * var(--u)); font-size: calc(12 * var(--u)); font-weight: 700; }
.champ { display: flex; align-items: center; gap: calc(9 * var(--u)); height: calc(40 * var(--u));
  padding: 0 calc(11 * var(--u)); border: 1px solid #ece5fa; border-radius: calc(10 * var(--u));
  background: #fbfaff; color: #8a7da8; }
.champ:focus-within { border-color: #7433e0; box-shadow: 0 0 0 3px #7433e026; }
.champ.invalide { border-color: #b00020; }
.champ input { flex: 1; min-width: 0; border: 0; outline: 0; background: none; font: inherit;
  font-weight: 600; color: #211640; }
.champ input:-webkit-autofill { -webkit-box-shadow: 0 0 0 100px #fbfaff inset; -webkit-text-fill-color: #211640; }
small { min-height: calc(18 * var(--u)); font-size: calc(10.5 * var(--u)); }
button { font: inherit; cursor: pointer; }
.oeil, .lien { border: 0; background: none; padding: 0; }
.oeil { display: flex; color: inherit; }
.lien { font-weight: 700; font-size: calc(12 * var(--u)); color: #5b1fa8; }
.options { display: flex; justify-content: space-between; align-items: center; }
.options label { display: flex; align-items: center; gap: calc(6 * var(--u)); font-size: calc(12 * var(--u)); color: #5d5478; }
input[type='checkbox'] { margin: 0; accent-color: #7433e0; }
.alerte { margin: calc(14 * var(--u)) 0 0; padding: calc(9 * var(--u)) calc(11 * var(--u));
  border-radius: calc(9 * var(--u)); background: #ffe8f0; color: #9d1c4a; font-size: calc(12 * var(--u)); }
.rouge { color: #b00020; }
.principal { display: flex; justify-content: center; align-items: center; gap: calc(8 * var(--u)); width: 100%;
  height: calc(42 * var(--u)); margin-top: calc(16 * var(--u)); border: 0; border-radius: calc(10 * var(--u));
  color: #fff; font-weight: 700; background: linear-gradient(90deg, #6d28d9, #8b35e0);
  box-shadow: 0 calc(8 * var(--u)) calc(18 * var(--u)) #6d28d940; }
.principal:disabled { opacity: 0.6; cursor: wait; }
button:focus-visible { outline: 2px solid #7433e0; outline-offset: 2px; }
footer { padding: calc(14 * var(--u)) 0; border-top: 1px solid #e8defa; font-size: calc(12 * var(--u)); color: #5d5478; }
dialog { max-width: min(22rem, 90vw); border: 0; border-radius: 1rem; padding: 1.5rem; }
dialog::backdrop { background: #21164066; }
@media (max-width: 700px) {
  .page { --u: 1.1px; }
  .accueil, .espace { display: none; }
  header { justify-content: center; }
  main { grid-template-columns: minmax(0, 1fr); max-width: 420px; }
}
</style>