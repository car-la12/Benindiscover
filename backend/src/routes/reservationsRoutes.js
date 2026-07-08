const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/reservationsController');
const { authRequired, requireRole } = require('../middleware/auth');

router.post('/', authRequired, ctrl.creer);
router.get('/mes-reservations', authRequired, ctrl.mesReservations);
router.get('/etablissement/:id', authRequired, requireRole('gerant', 'admin'), ctrl.reservationsEtablissement);
router.patch('/:id/statut', authRequired, ctrl.changerStatut);

module.exports = router;
