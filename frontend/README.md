# BeninDiscover — Frontend React

Interface utilisateur React.js pour la plateforme touristique nationale du Bénin.

## Prérequis
- Node.js v18+
- Le backend `benindiscover-backend` en cours d'exécution sur le port 5000

## Installation

```bash
npm install
npm run dev
```

Le site s'ouvre sur **http://localhost:5173**

## Pages disponibles

| Route | Description |
|---|---|
| `/` | Page d'accueil avec hero, destinations, top établissements |
| `/etablissements` | Liste avec filtres (catégorie, ville, recherche, tri, pagination) |
| `/etablissements/:id` | Détail, réservation, avis |
| `/connexion` | Connexion (avec comptes de démo) |
| `/inscription` | Inscription visiteur ou gérant |
| `/dashboard` | Espace personnel (réservations, favoris, établissements) |

## Structure

```
src/
├── api/index.js           ← Toutes les fonctions API (axios)
├── context/AuthContext.jsx ← État global authentification
├── components/
│   ├── layout/Navbar.jsx
│   ├── layout/Footer.jsx
│   └── EtablissementCard.jsx
└── pages/
    ├── Home.jsx
    ├── Etablissements.jsx
    ├── EtablissementDetail.jsx
    ├── auth/AuthPages.jsx
    └── dashboard/Dashboard.jsx
```

## Connexion au backend

Vite redirige `/api/*` vers `http://localhost:5000` via le proxy configuré dans `vite.config.js`.
En production, définir `VITE_API_URL=https://ton-backend.railway.app/api` dans `.env`.
