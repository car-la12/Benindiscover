# BeninDiscover — API Backend

API REST Node.js/Express pour la plateforme touristique nationale du Bénin.

---

## Prérequis

- **Node.js** v18 ou supérieur
- **PostgreSQL** v14 ou supérieur (local ou cloud)

---

## Installation

### 1. Copier et remplir le fichier de configuration

```bash
cp .env.example .env
```

Ouvre `.env` et renseigne au minimum :

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=benindiscover
DB_USER=postgres
DB_PASSWORD=TON_MOT_DE_PASSE
JWT_SECRET=une-chaine-secrete-longue-et-aleatoire
```

> **Alternative cloud** : si tu utilises Railway, Render ou Supabase, remplace tout par :
> ```env
> DATABASE_URL=postgresql://user:password@host:port/database
> ```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Créer la base de données PostgreSQL

Connecte-toi à PostgreSQL et crée la base :

```sql
CREATE DATABASE benindiscover;
```

### 4. Initialiser le schéma (tables, triggers)

```bash
npm run db:init
```

### 5. Peupler avec des données de démonstration

```bash
npm run db:seed
```

Cela crée 3 comptes et 8 établissements béninois de test.

**Comptes disponibles après le seed** (mot de passe : `motdepasse123`) :

| Email | Rôle |
|---|---|
| `admin@benindiscover.bj` | admin |
| `gerant@benindiscover.bj` | gérant |
| `visiteur@benindiscover.bj` | visiteur |

### 6. Démarrer le serveur

```bash
# Développement (avec rechargement automatique)
npm run dev

# Production
npm start
```

Le serveur démarre sur **http://localhost:5000**

---

## Routes disponibles

Consulte la documentation interactive en démarrant le serveur puis en ouvrant :

```
http://localhost:5000/api
```

### Résumé

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | `/api/auth/inscription` | Public | Créer un compte |
| POST | `/api/auth/connexion` | Public | Se connecter → token JWT |
| GET | `/api/auth/moi` | Auth | Mon profil |
| GET | `/api/etablissements` | Public | Liste avec filtres |
| GET | `/api/etablissements/:id` | Public | Détail + photos + avis |
| POST | `/api/etablissements` | Gérant | Créer un établissement |
| PUT | `/api/etablissements/:id` | Gérant | Modifier |
| DELETE | `/api/etablissements/:id` | Gérant/Admin | Supprimer |
| GET | `/api/etablissements/mes-etablissements` | Gérant | Mes établissements |
| POST | `/api/reservations` | Auth | Réserver |
| GET | `/api/reservations/mes-reservations` | Auth | Mes réservations |
| PATCH | `/api/reservations/:id/statut` | Auth | Changer le statut |
| POST | `/api/avis` | Auth | Laisser un avis |
| POST | `/api/avis/:id/reponse` | Gérant | Répondre à un avis |
| GET | `/api/favoris` | Auth | Mes favoris |
| POST | `/api/favoris/:id` | Auth | Ajouter aux favoris |

---

## Authentification

L'API utilise **JWT (JSON Web Token)**. Après connexion, inclus le token dans chaque requête protégée :

```
Authorization: Bearer <ton_token_jwt>
```

---

## Filtres disponibles sur GET /api/etablissements

| Paramètre | Type | Exemple | Description |
|---|---|---|---|
| `categorie` | string | `hotel` | Filtrer par categorie (hotel, restaurant, loisir) |
| `ville` | string | `Cotonou` | Filtrer par ville |
| `recherche` | string | `golden` | Recherche dans nom et description |
| `prix_max` | integer | `30000` | Prix minimum ≤ cette valeur (XOF) |
| `note_min` | float | `4` | Note moyenne ≥ cette valeur |
| `tri` | string | `note` | Ordre : recent, note, prix_asc, prix_desc |
| `page` | integer | `2` | Numéro de page (défaut: 1) |
| `limite` | integer | `6` | Résultats par page (défaut: 12, max: 50) |

**Exemple :**
```
GET /api/etablissements?categorie=hotel&ville=Cotonou&tri=note&limite=6
```

---

## Structure du projet

```
benindiscover-backend/
├── src/
│   ├── server.js                    ← Point d'entrée
│   ├── config/
│   │   └── database.js              ← Pool PostgreSQL
│   ├── db/
│   │   ├── schema.sql               ← Schéma complet (tables, triggers)
│   │   ├── init.js                  ← npm run db:init
│   │   └── seed.js                  ← npm run db:seed
│   ├── middleware/
│   │   ├── auth.js                  ← Vérification JWT + rôles
│   │   └── errorHandler.js          ← Gestion globale des erreurs
│   ├── controllers/
│   │   ├── authController.js        ← Inscription, connexion, profil
│   │   ├── etablissementsController.js ← CRUD + recherche
│   │   ├── reservationsController.js   ← Réservations
│   │   └── avisController.js           ← Avis et réponses
│   └── routes/
│       ├── authRoutes.js
│       ├── etablissementsRoutes.js
│       ├── reservationsRoutes.js
│       ├── avisRoutes.js
│       └── favorisRoutes.js
├── .env.example                     ← Modèle de configuration
├── package.json
└── README.md
```

---

## Test rapide avec curl

**1. S'inscrire**
```bash
curl -X POST http://localhost:5000/api/auth/inscription \
  -H "Content-Type: application/json" \
  -d '{"nom_complet":"Test User","email":"test@test.com","mot_de_passe":"123456"}'
```

**2. Se connecter et récupérer le token**
```bash
curl -X POST http://localhost:5000/api/auth/connexion \
  -H "Content-Type: application/json" \
  -d '{"email":"visiteur@benindiscover.bj","mot_de_passe":"motdepasse123"}'
```

**3. Lister les hôtels de Cotonou**
```bash
curl "http://localhost:5000/api/etablissements?categorie=hotel&ville=Cotonou"
```

**4. Accéder à une route protégée (remplace TOKEN)**
```bash
curl http://localhost:5000/api/auth/moi \
  -H "Authorization: Bearer TOKEN"
```

---

## Déploiement cloud (Railway — gratuit)

1. Crée un compte sur [railway.app](https://railway.app)
2. "New Project" → "Deploy from GitHub repo"
3. Ajoute un service PostgreSQL dans le même projet
4. Railway injecte automatiquement `DATABASE_URL`
5. Ajoute `JWT_SECRET` dans les variables d'environnement

---

## Prochaines étapes (Phase 2)

- [ ] Upload de photos (Cloudinary ou S3)
- [ ] Intégration MTN MoMo / Moov Money
- [ ] Carte interactive (Google Maps API)
- [ ] Notifications email (Nodemailer)
- [ ] Mise en cache Redis
- [ ] Tests unitaires (Jest + Supertest)
