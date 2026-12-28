import { createApp } from 'vue'
import { createPinia } from 'pinia'

import './assets/fonts.css'
import './assets/uca-theme.css'
import App from './App.vue'
import router from './router'
import { useI18nStore } from './stores/i18n'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
useI18nStore(pinia)
app.use(router)

app.mount('#app')
