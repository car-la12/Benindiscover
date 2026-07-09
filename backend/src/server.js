require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const etablissementsRoutes = require('./routes/etablissementsRoutes');
const reservationsRoutes = require('./routes/reservationsRoutes');
const avisRoutes = require('./routes/avisRoutes');
const favorisRoutes = require('./routes/favorisRoutes');
const adminRoutes = require('./routes/adminRoutes');
const mediaRoutes = require('./routes/mediaRoutes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middlewares globaux ───────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// ── Route de santé ────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    statut: 'ok',
    service: 'BeninDiscover API',
    version: '1.0.0',
    horodatage: new Date().toISOString(),
  });
});

// ── Routes API ────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/etablissements', etablissementsRoutes);
app.use('/api/reservations', reservationsRoutes);
app.use('/api/avis', avisRoutes);
app.use('/api/favoris', favorisRoutes);
app.use('/api/admin',  adminRoutes);
app.use('/api/media',  mediaRoutes);

// Servir les fichiers uploadés statiquement
app.use('/uploads', express.static(require('path').join(__dirname, '../uploads')));

// ── Récapitulatif des routes disponibles (dev uniquement) ─────
if (process.env.NODE_ENV === 'development') {
  app.get('/api', (req, res) => {
    res.json({
      message: 'BeninDiscover API — Documentation des routes',
      version: '1.0.0',
      routes: {
        auth: {
          'POST /api/auth/inscription':   'Créer un compte (visiteur ou gérant)',
          'POST /api/auth/connexion':     'Se connecter — retourne un token JWT',
          'GET  /api/auth/moi':           '[Auth] Profil de l\'utilisateur connecté',
        },
        etablissements: {
          'GET    /api/etablissements':                      'Liste avec filtres (categorie, ville, recherche, prix_max, note_min, page, limite, tri)',
          'GET    /api/etablissements/:id':                  'Détail + photos + avis',
          'GET    /api/etablissements/mes-etablissements':   '[Gérant] Mes établissements',
          'POST   /api/etablissements':                      '[Gérant] Créer un établissement',
          'PUT    /api/etablissements/:id':                  '[Gérant] Modifier mon établissement',
          'DELETE /api/etablissements/:id':                  '[Gérant/Admin] Supprimer',
        },
        reservations: {
          'POST  /api/reservations':                       '[Auth] Créer une réservation',
          'GET   /api/reservations/mes-reservations':      '[Auth] Mes réservations',
          'GET   /api/reservations/etablissement/:id':     '[Gérant] Réservations d\'un établissement',
          'PATCH /api/reservations/:id/statut':            '[Auth] Changer le statut',
        },
        avis: {
          'POST   /api/avis':              '[Auth] Laisser un avis',
          'POST   /api/avis/:id/reponse':  '[Gérant] Répondre à un avis',
          'DELETE /api/avis/:id':          '[Auth] Supprimer mon avis',
        },
        favoris: {
          'GET    /api/favoris':                   '[Auth] Mes favoris',
          'POST   /api/favoris/:etablissement_id': '[Auth] Ajouter aux favoris',
          'DELETE /api/favoris/:etablissement_id': '[Auth] Retirer des favoris',
        },
      },
    });
  });
}

// ── Gestion des erreurs ───────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ── Démarrage du serveur ──────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════╗');
  console.log('  ║     BeninDiscover API — v1.0.0           ║');
  console.log('  ╚══════════════════════════════════════════╝');
  console.log(`  → Serveur       : http://localhost:${PORT}`);
  console.log(`  → Santé         : http://localhost:${PORT}/health`);
  console.log(`  → Documentation : http://localhost:${PORT}/api`);
  console.log(`  → Environnement : ${process.env.NODE_ENV || 'development'}`);
  console.log('');
});

module.exports = app;
