const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/mediaController');
const { authRequired, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

// ── Routes publiques ──────────────────────────────────────────
router.get('/carte',                                ctrl.etablissementsCarte);
router.get('/:etablissementId/photos',             ctrl.listePhotos);
router.get('/:etablissementId/videos',             ctrl.listeVideos);
router.get('/:etablissementId/validation',         ctrl.validerCompletude);

// ── Routes protégées (gérant ou admin) ───────────────────────
router.post(
  '/:etablissementId/photos',
  authRequired,
  requireRole('gerant', 'admin'),
  upload.array('photos', 10),   // champ "photos", max 10 fichiers
  ctrl.uploadPhotos
);

router.patch(
  '/photos/:photoId/couverture',
  authRequired,
  requireRole('gerant', 'admin'),
  ctrl.definirCouverture
);

router.patch(
  '/photos/reordonner',
  authRequired,
  requireRole('gerant', 'admin'),
  ctrl.reordonnerPhotos
);

router.delete(
  '/photos/:photoId',
  authRequired,
  requireRole('gerant', 'admin'),
  ctrl.supprimerPhoto
);

router.post(
  '/:etablissementId/videos',
  authRequired,
  requireRole('gerant', 'admin'),
  ctrl.ajouterVideo
);

router.delete(
  '/videos/:videoId',
  authRequired,
  requireRole('gerant', 'admin'),
  ctrl.supprimerVideo
);

router.put(
  '/:etablissementId/localisation',
  authRequired,
  requireRole('gerant', 'admin'),
  ctrl.mettreAJourLocalisation
);

module.exports = router;
