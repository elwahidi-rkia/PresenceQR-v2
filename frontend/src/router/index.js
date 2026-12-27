import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/prof/seance', component: () => import('@/views/enseignant/SeanceProfesseur.vue') },
    { path: '/prof/qr/:id', component: () => import('@/views/SeanceQR.vue') },
  ],
})

export default router