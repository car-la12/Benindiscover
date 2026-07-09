const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/adminController');
const { authRequired, requireRole } = require('../middleware/auth');

// Toutes les routes admin nécessitent d'être authentifié ET d'avoir le rôle admin
router.use(authRequired, requireRole('admin'));

router.get('/stats',                              ctrl.stats);
router.get('/utilisateurs',                       ctrl.utilisateurs);
router.patch('/etablissements/:id/statut',        ctrl.changerStatutEtablissement);
router.patch('/utilisateurs/:id/role',            ctrl.changerRoleUtilisateur);

module.exports = router;
