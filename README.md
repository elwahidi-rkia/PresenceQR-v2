# PrésenceQR — ENSA Safi | Université Cadi Ayyad

Application web locale de gestion des présences par **QR Code dynamique** et **code court sécurisé** (renouvellement toutes les **2 minutes**, arbitrage A1), conçue pour fonctionner **100 % sur le réseau local sans Internet**.

- **Design system** : inspiré du portail officiel de l'Université Cadi Ayyad (`uca.ma`) avec un intérieur façon plateforme SaaS de présence moderne. Voir **[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)** pour le guide complet par membre d'équipe.
- **Multilingue** : Français (`fr`), English (`en`), العربية (`ar` avec mode **RTL** automatique).
- **100 % hors ligne (`P1-D05`)** : polices `.woff2`, logo et photos UCA embarqués localement dans `frontend/public/`.

## Architecture du dépôt

```text
PresenceQR/
├── backend/
│   ├── database/migrations/    # 001_init.sql & 002_session.sql (PostgreSQL 17)
│   ├── scripts/creer-compte.js # Création manuelle d'un compte local
│   ├── src/                    # API Express 5 (auth, seances, etudiant, ...)
│   └── .env.example            # Modèle de configuration (NE PAS commiter .env)
├── frontend/
│   ├── public/fonts/           # Polices locales woff2 (Inter, Playfair Display, Almarai)
│   ├── public/uca/             # Logo officiel & photos campus UCA
│   └── src/
│       ├── assets/             # fonts.css, uca-theme.css
│       ├── components/         # LangSwitcher.vue, UcaFooter.vue
│       ├── stores/i18n.js      # Traductions FR / EN / AR
│       └── views/              # auth, etudiant, enseignant, admin, SeanceQR.vue
└── DESIGN_SYSTEM.md            # Charte graphique et guide par partie d'équipe
```

## Installation locale

### 1. Base de données PostgreSQL 17
```bash
psql -U postgres -c "CREATE DATABASE presenceqr ENCODING 'UTF8';"
psql -U postgres -d presenceqr -f backend/database/migrations/001_init.sql
psql -U postgres -d presenceqr -f backend/database/migrations/002_session.sql
```

### 2. Backend (Node.js + Express)
```bash
cd backend
cp .env.example .env
# Compléter DB_PASSWORD, SESSION_SECRET et URL_APP (IP Wi-Fi du PC pour le scan mobile)
npm install
npm run dev
```

Pour créer des comptes locaux :
```bash
node backend/scripts/creer-compte.js
```

### 3. Frontend (Vue 3 + Vite + Pinia + Vue Router)
```bash
cd frontend
npm install
npm run dev
```

Le frontend écoute sur le réseau local (`host: true`, port `5173`) et proxifie `/api` vers `http://localhost:3000`.
Pour tester le scan QR depuis un téléphone : connectez-le au même Wi-Fi et renseignez `URL_APP=http://<IP_DU_PC>:5173` dans `backend/.env`.

## Vérification qualité

```bash
cd frontend
npm run build
npx oxlint src/
```

## Sécurité dépôt (`P1-Q02`)
- Ne **jamais** commiter de fichier `.env`, de mot de passe réel ni de secret.
- Les comptes utilisés en démonstration/recette sont locaux à chaque poste.
