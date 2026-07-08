const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { authRequired } = require('../middleware/auth');

// GET /api/favoris — liste des favoris de l'utilisateur connecté
router.get('/', authRequired, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT e.id, e.nom, e.categorie, e.ville, e.prix_min, e.note_moyenne, e.nombre_avis, f.cree_le AS ajoute_le
       FROM favoris f
       JOIN etablissements e ON e.id = f.etablissement_id
       WHERE f.utilisateur_id = $1
       ORDER BY f.cree_le DESC`,
      [req.user.id]
    );
    res.json({ donnees: rows });
  } catch (err) { next(err); }
});

// POST /api/favoris/:etablissement_id — ajouter aux favoris
router.post('/:etablissement_id', authRequired, async (req, res, next) => {
  try {
    const { etablissement_id } = req.params;
    await query(
      'INSERT INTO favoris (utilisateur_id, etablissement_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.user.id, etablissement_id]
    );
    res.status(201).json({ message: 'Ajouté aux favoris.' });
  } catch (err) { next(err); }
});

// DELETE /api/favoris/:etablissement_id — retirer des favoris
router.delete('/:etablissement_id', authRequired, async (req, res, next) => {
  try {
    const { etablissement_id } = req.params;
    await query(
      'DELETE FROM favoris WHERE utilisateur_id = $1 AND etablissement_id = $2',
      [req.user.id, etablissement_id]
    );
    res.status(204).send();
  } catch (err) { next(err); }
});

module.exports = router;
