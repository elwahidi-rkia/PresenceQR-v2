# Guide de style — PrésenceQR (UCA / ENSA Safi)

Ce document permet à **chaque membre de l'équipe** d'appliquer exactement la même charte visuelle sur sa partie (**Auth**, **Étudiant**, **Enseignant**, **Administrateur**, **Module IA**) afin de garder une plateforme cohérente, professionnelle et **100 % hors ligne** (`P1-D05`).

## 1. Identité & Palette (`frontend/src/assets/uca-theme.css`)

| Variable CSS | Valeur | Utilisation |
| --- | --- | --- |
| `--uca-primary` | `#c67037` | Terracotta UCA : boutons principaux, onglets actifs, bordures d'accent |
| `--uca-primary-dark` | `#a54f25` | Terre de Sienne : titres de section, survols, badges |
| `--uca-primary-soft` | `#fdf4ee` | Fond doux d'élément actif (navigation, alertes info) |
| `--uca-espresso` | `#2b1e16` | Hover des boutons, cartes hero sombres, tuiles du code court |
| `--uca-charcoal` | `#222020` | Footer institutionnel & écran de projection QR |
| `--uca-bg` | `#f5f4f2` | Arrière-plan général de l'application |
| `--uca-surface` | `#ffffff` | Cartes, tableaux, sidebars, barres supérieures |
| `--uca-success` / `-bg` | `#166534` / `#ebf7ef` | Statut **Présent**, **Acceptée**, **Ouverte** |
| `--uca-warning` / `-bg` | `#9a5208` / `#fef5e7` | Statut **En retard**, **En attente** |
| `--uca-danger` / `-bg` | `#9e2a2b` / `#fdecec` | Statut **Absent**, **Refusée**, erreurs |

## 2. Typographie & Mode hors ligne (0 ressource externe)

- **Polices embarquées localement** dans `frontend/public/fonts/` et chargées via `frontend/src/assets/fonts.css` :
  - `Playfair Display` (`.uca-serif`) : grands titres éditoriaux et portail de connexion
  - `Inter` : interface SaaS, tableaux, formulaires, chiffres tabulaires (`font-variant-numeric: tabular-nums`)
  - `Almarai` : affichage automatique en **Arabe (`dir="rtl"`)**
- **Assets officiels UCA embarqués** dans `frontend/public/uca/` :
  - `logo-dark.webp`, `logo-white.webp`, `favicon.png`
  - `hero-presidency.jpg`, `campus-bg.webp`, `campus-cultural.webp`, `campus-clubs.webp`, `campus-sports.webp`, `ensa-m.jpg`, `news-digital.png`, `newsletter-bg.webp`
  - `footer-shape1.webp`, `footer-shape2.webp`

## 3. Composants partagés réutilisables

- **`src/stores/i18n.js`** : store Pinia trilingue (**FR / EN / AR RTL**). Utilisez `const i18n = useI18nStore()` et ajoutez vos clés dans `messages.fr`, `messages.en`, `messages.ar`.
- **`src/components/LangSwitcher.vue`** : sélecteur de langue (`variant="light"` ou `"dark"`).
- **`src/components/UcaFooter.vue`** : pied de page officiel (`compact` pour l'intérieur de l'application).
- **Classes utilitaires** (`uca-theme.css`) : `.uca-btn`, `.uca-btn-outline`, `.uca-btn-white`, `.uca-zellige-light`, `.uca-zellige-dark`, `.uca-zellige-charcoal`, `.uca-bar`.

## 4. Référence de style par espace

| Espace | Fichiers de référence à réutiliser |
| --- | --- |
| **Auth / Portail** | `src/views/auth/Login.vue`, `MotDePasse.vue`, `auth.css` |
| **Étudiant** | `src/views/etudiant/EtudiantLayout.vue`, `etudiant.css`, `DashboardEtudiant.vue`, `Historique.vue`, `Justifications.vue`, `ProfilEtudiant.vue`, `ScannerQR.vue` |
| **Enseignant** | `src/views/auth/Accueil.vue`, `src/views/enseignant/SeanceProfesseur.vue`, `src/views/SeanceQR.vue` — réutiliser le layout SaaS (sidebar blanche + topbar + cartes `border-radius: 14px`, bordure `#e7e3dd`, KPI tabulaires) pour `DashboardEnseignant.vue` et `Presences.vue` |
| **Administrateur** | Réutiliser exactement le même layout SaaS (`EtudiantLayout.vue` / `etudiant.css` : sidebar, onglets segmentés, tableaux, pills de statut) pour `DashboardAdmin.vue`, `Groupes.vue`, `Modules.vue`, `Utilisateurs.vue` |

## 5. Règles à respecter avant chaque Pull Request

1. Aucune URL externe (`https://fonts.googleapis.com`, CDN, images distantes).
2. Utiliser `margin-inline`, `padding-inline`, `inset-inline-start/end`, `text-align: start` pour garantir la compatibilité **RTL Arabe**.
3. Ne jamais commiter `.env`, mots de passe réels ou `node_modules/`.
4. Tester `npm run build` et `npx oxlint src/` (0 erreur, 0 avertissement).
