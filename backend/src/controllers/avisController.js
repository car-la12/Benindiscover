const { query } = require('../config/database');

// POST /api/avis
async function creer(req, res, next) {
  try {
    const { etablissement_id, reservation_id, note, commentaire } = req.body;

    if (!etablissement_id || !note) {
      return res.status(400).json({ erreur: 'etablissement_id et note sont requis.' });
    }
    if (note < 1 || note > 5) {
      return res.status(400).json({ erreur: 'note doit être comprise entre 1 et 5.' });
    }

    let verifie = false;
    if (reservation_id) {
      const { rows } = await query(
        `SELECT id FROM reservations
         WHERE id = $1 AND utilisateur_id = $2 AND statut = 'terminee'`,
        [reservation_id, req.user.id]
      );
      verifie = rows.length > 0;
    }

    const { rows } = await query(
      `INSERT INTO avis (utilisateur_id, etablissement_id, reservation_id, note, commentaire, verifie)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [req.user.id, etablissement_id, reservation_id || null, note, commentaire || null, verifie]
    );

    res.status(201).json({ avis: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ erreur: 'Vous avez déjà laissé un avis pour cette réservation.' });
    }
    next(err);
  }
}

// POST /api/avis/:id/reponse (gérant propriétaire)
async function repondre(req, res, next) {
  try {
    const { id } = req.params;
    const { reponse } = req.body;

    if (!reponse) {
      return res.status(400).json({ erreur: 'reponse est requise.' });
    }

    const { rows: avisExistant } = await query(
      `SELECT a.id, e.proprietaire_id
       FROM avis a JOIN etablissements e ON e.id = a.etablissement_id
       WHERE a.id = $1`,
      [id]
    );
    if (avisExistant.length === 0) {
      return res.status(404).json({ erreur: 'Avis introuvable.' });
    }
    if (avisExistant[0].proprietaire_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ erreur: 'Seul le gérant de l\'établissement peut répondre.' });
    }

    const { rows } = await query(
      'UPDATE avis SET reponse_gerant = $1 WHERE id = $2 RETURNING *',
      [reponse, id]
    );
    res.json({ avis: rows[0] });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/avis/:id (auteur ou admin)
async function supprimer(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await query('SELECT utilisateur_id FROM avis WHERE id = $1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ erreur: 'Avis introuvable.' });
    }
    if (rows[0].utilisateur_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ erreur: 'Accès refusé.' });
    }
    await query('DELETE FROM avis WHERE id = $1', [id]);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = { creer, repondre, supprimer };
