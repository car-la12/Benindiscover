const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/avisController');
const { authRequired, requireRole } = require('../middleware/auth');

router.post('/', authRequired, ctrl.creer);
router.post('/:id/reponse', authRequired, requireRole('gerant', 'admin'), ctrl.repondre);
router.delete('/:id', authRequired, ctrl.supprimer);

module.exports = router;
