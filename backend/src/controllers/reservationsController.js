const { query } = require('../config/database');

// Commission appliquée selon la formule de l'établissement (cf. modèle économique du dossier)
const TAUX_COMMISSION = 0.06; // 6%, dans la fourchette 5-8% annoncée

// POST /api/reservations
async function creer(req, res, next) {
  try {
    const { etablissement_id, date_debut, date_fin, nombre_personnes, montant_total, methode_paiement, notes } = req.body;

    if (!etablissement_id || !date_debut || !montant_total) {
      return res.status(400).json({ erreur: 'etablissement_id, date_debut et montant_total sont requis.' });
    }

    const { rows: etabs } = await query(
      "SELECT id, statut FROM etablissements WHERE id = $1",
      [etablissement_id]
    );
    if (etabs.length === 0) {
      return res.status(404).json({ erreur: 'Établissement introuvable.' });
    }
    if (etabs[0].statut !== 'publie') {
      return res.status(400).json({ erreur: 'Cet établissement n\'accepte pas de réservations actuellement.' });
    }

    const commission = Math.round(montant_total * TAUX_COMMISSION);

    const { rows } = await query(
      `INSERT INTO reservations
        (utilisateur_id, etablissement_id, date_debut, date_fin, nombre_personnes,
         montant_total, methode_paiement, commission_montant, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [
        req.user.id, etablissement_id, date_debut, date_fin || null,
        nombre_personnes || 1, montant_total, methode_paiement || null, commission, notes || null,
      ]
    );

    res.status(201).json({ reservation: rows[0] });
  } catch (err) {
    next(err);
  }
}

// GET /api/reservations/mes-reservations (visiteur connecté)
async function mesReservations(req, res, next) {
  try {
    const { rows } = await query(
      `SELECT r.*, e.nom AS etablissement_nom, e.categorie, e.ville
       FROM reservations r
       JOIN etablissements e ON e.id = r.etablissement_id
       WHERE r.utilisateur_id = $1
       ORDER BY r.cree_le DESC`,
      [req.user.id]
    );
    res.json({ donnees: rows });
  } catch (err) {
    next(err);
  }
}

// GET /api/reservations/etablissement/:id (gérant propriétaire)
async function reservationsEtablissement(req, res, next) {
  try {
    const { id } = req.params;

    const { rows: etabs } = await query('SELECT proprietaire_id FROM etablissements WHERE id = $1', [id]);
    if (etabs.length === 0) {
      return res.status(404).json({ erreur: 'Établissement introuvable.' });
    }
    if (etabs[0].proprietaire_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ erreur: 'Accès refusé.' });
    }

    const { rows } = await query(
      `SELECT r.*, u.nom_complet AS client_nom, u.telephone AS client_telephone
       FROM reservations r
       JOIN users u ON u.id = r.utilisateur_id
       WHERE r.etablissement_id = $1
       ORDER BY r.date_debut DESC`,
      [id]
    );
    res.json({ donnees: rows });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/reservations/:id/statut (gérant propriétaire)
async function changerStatut(req, res, next) {
  try {
    const { id } = req.params;
    const { statut } = req.body;
    const statutsValides = ['en_attente', 'confirmee', 'annulee', 'terminee'];

    if (!statutsValides.includes(statut)) {
      return res.status(400).json({ erreur: `statut doit être l'un de : ${statutsValides.join(', ')}` });
    }

    const { rows: resa } = await query(
      `SELECT r.utilisateur_id, e.proprietaire_id
       FROM reservations r JOIN etablissements e ON e.id = r.etablissement_id
       WHERE r.id = $1`,
      [id]
    );
    if (resa.length === 0) {
      return res.status(404).json({ erreur: 'Réservation introuvable.' });
    }
    const estProprietaire = resa[0].proprietaire_id === req.user.id;
    const estClient = resa[0].utilisateur_id === req.user.id;
    if (!estProprietaire && !estClient && req.user.role !== 'admin') {
      return res.status(403).json({ erreur: 'Accès refusé.' });
    }

    const { rows } = await query(
      'UPDATE reservations SET statut = $1 WHERE id = $2 RETURNING *',
      [statut, id]
    );
    res.json({ reservation: rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { creer, mesReservations, reservationsEtablissement, changerStatut };
