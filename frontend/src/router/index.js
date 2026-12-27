import { createRouter, createWebHistory } from 'vue-router'

const Accueil = () => import('@/views/auth/Accueil.vue')
export const accueils = { administrateur: '/admin', enseignant: '/prof', etudiant: '/etudiant' }

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/login' },
    { path: '/login', component: () => import('@/views/auth/Login.vue') },
    {
      path: '/mot-de-passe',
      component: () => import('@/views/auth/MotDePasse.vue'),
      meta: { connecte: true },
    },
    { path: '/admin', component: Accueil, meta: { connecte: true, role: 'administrateur' } },
    { path: '/prof', component: Accueil, meta: { connecte: true, role: 'enseignant' } },
    {
      path: '/prof/seance',
      component: () => import('@/views/enseignant/SeanceProfesseur.vue'),
      meta: { connecte: true, role: 'enseignant' },
    },
    {
      path: '/prof/qr/:id',
      component: () => import('@/views/SeanceQR.vue'),
      meta: { connecte: true, role: 'enseignant' },
    },
    {
      path: '/etudiant',
      component: () => import('@/views/etudiant/DashboardEtudiant.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    {
      path: '/etudiant/scanner',
      component: () => import('@/views/etudiant/ScannerQR.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    {
      path: '/pointage/:id',
      component: () => import('@/views/etudiant/ScannerQR.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    {
      path: '/etudiant/historique',
      component: () => import('@/views/etudiant/Historique.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    {
      path: '/etudiant/justifications',
      component: () => import('@/views/etudiant/Justifications.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
    {
      path: '/etudiant/profil',
      component: () => import('@/views/etudiant/ProfilEtudiant.vue'),
      meta: { connecte: true, role: 'etudiant' },
    },
  ],
})

router.beforeEach(async (to) => {
  if (!to.meta.connecte) return
  const r = await fetch('/api/auth/moi', {
    credentials: 'include',
  }).catch(() => null)
  if (!r?.ok) return { path: '/login', query: { retour: to.fullPath } }
  const u = await r.json()
  if (u.doitChanger && to.path !== '/mot-de-passe') {
    return { path: '/mot-de-passe', query: { retour: to.fullPath } }
  }
  if (to.meta.role && to.meta.role !== u.role) return accueils[u.role]
})

export default router
