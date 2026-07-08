const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/etablissementsController');
const { authRequired, authOptional, requireRole } = require('../middleware/auth');

// Routes publiques
router.get('/', authOptional, ctrl.liste);
router.get('/mes-etablissements', authRequired, requireRole('gerant', 'admin'), ctrl.mesEtablissements);
router.get('/:id', authOptional, ctrl.detail);

// Routes protégées
router.post('/', authRequired, requireRole('gerant', 'admin'), ctrl.creer);
router.put('/:id', authRequired, requireRole('gerant', 'admin'), ctrl.modifier);
router.delete('/:id', authRequired, requireRole('gerant', 'admin'), ctrl.supprimer);

module.exports = router;
