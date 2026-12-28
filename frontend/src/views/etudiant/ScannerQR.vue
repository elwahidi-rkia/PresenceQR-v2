<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18nStore } from '@/stores/i18n'
import EtudiantLayout from './EtudiantLayout.vue'
import i from './icones.js'

const route = useRoute()
const router = useRouter()
const i18n = useI18nStore()

const idSession = computed(() => route.params.id ?? null)
const jeton = computed(() => (typeof route.query.t === 'string' ? route.query.t.trim() : ''))
const titrePage = computed(() => (idSession.value ? i18n.t.scanner.titlePage : i18n.t.scanner.titleDefault))

const chargement = ref(false)
const occupe = ref(false)
const seance = ref(null)
const confirmation = ref(null)
const erreur = ref('')
const codeCourt = ref('')
const codeValide = ref('')

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString(i18n.locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })
    : '—'
const fmtHeure = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString(i18n.locale, { hour: '2-digit', minute: '2-digit' })
    : '—'

async function appelApi(url, options) {
  erreur.value = ''
  const r = await fetch(url, { credentials: 'include', ...options }).catch(() => null)
  if (!r) {
    erreur.value = i18n.t.scanner.errServer
    return null
  }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) {
    erreur.value = data.message || i18n.t.scanner.errGeneric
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
    erreur.value = i18n.t.scanner.errInvalidCode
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
          <h2>
            {{
              confirmation.presence.statut === 'present'
                ? i18n.t.scanner.recordedOk
                : i18n.t.scanner.recordedLate
            }}
          </h2>
          <p>{{ confirmation.seance.module }} · {{ confirmation.seance.nom }}</p>
          <dl>
            <div>
              <dt>{{ i18n.t.scanner.statusLabel }}</dt>
              <dd>
                <span class="etat" :class="{ attente: confirmation.presence.statut === 'retard' }">
                  ● {{ i18n.t.student.status[confirmation.presence.statut] ?? confirmation.presence.statut }}
                </span>
              </dd>
            </div>
            <div>
              <dt>{{ i18n.t.scanner.serverTime }}</dt>
              <dd>{{ fmtHeure(confirmation.presence.heure_pointage) }}</dd>
            </div>
            <div>
              <dt>{{ i18n.t.scanner.originLabel }}</dt>
              <dd>{{ i18n.t.student.origin[confirmation.presence.origine] ?? confirmation.presence.origine }}</dd>
            </div>
          </dl>
          <div class="boutons" style="margin-top: 1.2rem">
            <button class="plein" @click="router.push('/etudiant/historique')">
              {{ i18n.t.scanner.viewHistory }}
            </button>
            <button class="btn" @click="router.push('/etudiant')">
              {{ i18n.t.scanner.backDash }}
            </button>
          </div>
        </section>

        <section v-else-if="chargement" class="bloc">
          <p role="status">{{ i18n.t.scanner.loading }}</p>
        </section>

        <section v-else-if="seance" class="bloc">
          <h2>{{ seance.module }}</h2>
          <p>{{ seance.nom }}</p>
          <dl>
            <div><dt>{{ i18n.t.scanner.group }}</dt><dd>{{ seance.groupe }}</dd></div>
            <div><dt>{{ i18n.t.scanner.teacher }}</dt><dd>{{ seance.enseignant }}</dd></div>
            <div><dt>{{ i18n.t.scanner.date }}</dt><dd>{{ fmtDate(seance.debut) }}</dd></div>
            <div><dt>{{ i18n.t.scanner.hours }}</dt><dd>{{ fmtHeure(seance.debut) }} – {{ fmtHeure(seance.fin) }}</dd></div>
          </dl>
          <p v-if="seance.dejaPointee" class="succes" style="margin-top: 0.9rem" role="status">
            {{ i18n.t.scanner.alreadyMarked(fmtHeure(seance.presence?.heurePointage)) }}
          </p>
          <p v-else-if="seance.raisonBlocage" class="alerte" style="margin-top: 0.9rem" role="alert">
            {{ seance.raisonBlocage }}
          </p>
          <form
            v-else-if="idSession && !jeton && !codeValide"
            class="formulaire"
            style="margin-top: 1rem"
            @submit.prevent="verifierCode"
          >
            <label>
              {{ i18n.t.scanner.shortCode }}
              <input v-model="codeCourt" class="code-input" maxlength="6" autocomplete="off" placeholder="A1B2C3" required />
            </label>
            <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
            <button class="plein" :disabled="occupe">{{ i18n.t.scanner.verifyCode }}</button>
          </form>
          <template v-else>
            <p v-if="seance.statutPrevu === 'retard'" style="margin-top: 0.9rem">
              {{ i18n.t.scanner.lateWarning }}
            </p>
            <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
            <div class="boutons" style="margin-top: 1.1rem">
              <button class="plein" :disabled="occupe" @click="confirmer">
                <svg viewBox="0 0 24 24"><path :d="i.check" /></svg>
                {{ i18n.t.scanner.confirmBtn }}
              </button>
              <button v-if="codeValide" class="btn" @click="resetCode">
                {{ i18n.t.scanner.otherCode }}
              </button>
            </div>
          </template>
        </section>

        <section v-if="!idSession && !confirmation && !seance" class="bloc">
          <h2>{{ i18n.t.scanner.shortCodeTitle }}</h2>
          <p>{{ i18n.t.scanner.shortCodeSub }}</p>
          <form class="formulaire" @submit.prevent="verifierCode">
            <label>
              {{ i18n.t.scanner.sessionCode }}
              <input v-model="codeCourt" class="code-input" maxlength="6" autocomplete="off" placeholder="A1B2C3" required />
            </label>
            <p v-if="erreur" class="alerte" role="alert">{{ erreur }}</p>
            <button class="plein" :disabled="occupe">{{ i18n.t.scanner.verifyCode }}</button>
          </form>
        </section>

        <section v-if="idSession && !chargement && !seance && erreur" class="bloc">
          <h2>{{ i18n.t.scanner.impossible }}</h2>
          <p class="alerte" role="alert">{{ erreur }}</p>
          <div class="boutons" style="margin-top: 1rem">
            <button class="plein" @click="router.push('/etudiant/scanner')">
              {{ i18n.t.scanner.useShortCode }}
            </button>
            <button class="btn" @click="router.push('/etudiant')">
              {{ i18n.t.scanner.backDash }}
            </button>
          </div>
        </section>

        <section class="bloc uca-zellige-light">
          <h2>{{ i18n.t.scanner.infoTitle }}</h2>
          <p>{{ i18n.t.scanner.infoSub }}</p>
          <dl>
            <div><dt>{{ i18n.t.scanner.infoTimeLabel }}</dt><dd>{{ i18n.t.scanner.infoTimeVal }}</dd></div>
            <div><dt>{{ i18n.t.scanner.infoCodeLabel }}</dt><dd>{{ i18n.t.scanner.infoCodeVal }}</dd></div>
            <div><dt>{{ i18n.t.scanner.infoUniqueLabel }}</dt><dd>{{ i18n.t.scanner.infoUniqueVal }}</dd></div>
          </dl>
        </section>
      </div>
    </main>
  </EtudiantLayout>
</template>
