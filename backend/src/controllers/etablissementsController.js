const { query } = require('../config/database');

const CATEGORIES_VALIDES = ['hotel', 'restaurant', 'loisir'];

// GET /api/etablissements
// Query params: categorie, ville, recherche, prix_max, note_min, page, limite, tri
async function liste(req, res, next) {
  try {
    const {
      categorie,
      ville,
      recherche,
      prix_max,
      note_min,
      page = 1,
      limite = 12,
      tri = 'recent', // recent | note | prix_asc | prix_desc
    } = req.query;

    const conditions = ["statut = 'publie'"];
    const params = [];
    let i = 1;

    if (categorie && CATEGORIES_VALIDES.includes(categorie)) {
      conditions.push(`categorie = $${i++}`);
      params.push(categorie);
    }
    if (ville) {
      conditions.push(`LOWER(ville) = LOWER($${i++})`);
      params.push(ville);
    }
    if (recherche) {
      conditions.push(`(LOWER(nom) LIKE LOWER($${i}) OR LOWER(description) LIKE LOWER($${i}))`);
      params.push(`%${recherche}%`);
      i++;
    }
    if (prix_max) {
      conditions.push(`prix_min <= $${i++}`);
      params.push(Number(prix_max));
    }
    if (note_min) {
      conditions.push(`note_moyenne >= $${i++}`);
      params.push(Number(note_min));
    }

    const ordreSQL = {
      recent: 'mise_en_avant DESC, cree_le DESC',
      note: 'mise_en_avant DESC, note_moyenne DESC, nombre_avis DESC',
      prix_asc: 'prix_min ASC NULLS LAST',
      prix_desc: 'prix_min DESC NULLS LAST',
    }[tri] || 'mise_en_avant DESC, cree_le DESC';

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limiteNum = Math.min(50, Math.max(1, parseInt(limite, 10) || 12));
    const offset = (pageNum - 1) * limiteNum;

    const whereSQL = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await query(
      `SELECT id, nom, categorie, sous_categorie, ville, quartier, prix_min, prix_max, devise,
              note_moyenne, nombre_avis, mise_en_avant, formule, cree_le
       FROM etablissements
       ${whereSQL}
       ORDER BY ${ordreSQL}
       LIMIT $${i} OFFSET $${i + 1}`,
      [...params, limiteNum, offset]
    );

    const { rows: countRows } = await query(
      `SELECT COUNT(*)::int AS total FROM etablissements ${whereSQL}`,
      params
    );

    res.json({
      donnees: rows,
      pagination: {
        page: pageNum,
        limite: limiteNum,
        total: countRows[0].total,
        pages: Math.ceil(countRows[0].total / limiteNum),
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/etablissements/:id
async function detail(req, res, next) {
  try {
    const { id } = req.params;

    const { rows } = await query(
      `SELECT e.*, u.nom_complet AS proprietaire_nom
       FROM etablissements e
       LEFT JOIN users u ON u.id = e.proprietaire_id
       WHERE e.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ erreur: 'Établissement introuvable.' });
    }

    const { rows: photos } = await query(
      'SELECT id, url, ordre FROM etablissement_photos WHERE etablissement_id = $1 ORDER BY ordre ASC',
      [id]
    );

    const { rows: avis } = await query(
      `SELECT a.id, a.note, a.commentaire, a.reponse_gerant, a.verifie, a.cree_le,
              u.nom_complet AS auteur
       FROM avis a
       JOIN users u ON u.id = a.utilisateur_id
       WHERE a.etablissement_id = $1
       ORDER BY a.cree_le DESC
       LIMIT 20`,
      [id]
    );

    // Incrémente le compteur de vues (best-effort, ne bloque pas la réponse)
    query('UPDATE etablissements SET nombre_vues = nombre_vues + 1 WHERE id = $1', [id]).catch(() => {});

    res.json({ etablissement: rows[0], photos, avis });
  } catch (err) {
    next(err);
  }
}

// POST /api/etablissements (gérant ou admin)
async function creer(req, res, next) {
  try {
    const {
      nom, categorie, sous_categorie, description, ville, quartier, adresse,
      latitude, longitude, telephone, email_contact, site_web,
      prix_min, prix_max, horaires,
    } = req.body;

    if (!nom || !categorie || !ville) {
      return res.status(400).json({ erreur: 'nom, categorie et ville sont requis.' });
    }
    if (!CATEGORIES_VALIDES.includes(categorie)) {
      return res.status(400).json({ erreur: `categorie doit être l'une de : ${CATEGORIES_VALIDES.join(', ')}` });
    }

    const { rows } = await query(
      `INSERT INTO etablissements
        (proprietaire_id, nom, categorie, sous_categorie, description, ville, quartier, adresse,
         latitude, longitude, telephone, email_contact, site_web, prix_min, prix_max, horaires, statut)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'en_attente')
       RETURNING *`,
      [
        req.user.id, nom, categorie, sous_categorie || null, description || null, ville,
        quartier || null, adresse || null, latitude || null, longitude || null,
        telephone || null, email_contact || null, site_web || null,
        prix_min || null, prix_max || null, horaires ? JSON.stringify(horaires) : null,
      ]
    );

    res.status(201).json({ etablissement: rows[0] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/etablissements/:id (propriétaire ou admin uniquement)
async function modifier(req, res, next) {
  try {
    const { id } = req.params;

    const { rows: existants } = await query('SELECT proprietaire_id FROM etablissements WHERE id = $1', [id]);
    if (existants.length === 0) {
      return res.status(404).json({ erreur: 'Établissement introuvable.' });
    }
    if (existants[0].proprietaire_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ erreur: 'Vous n\'êtes pas autorisé à modifier cet établissement.' });
    }

    const champsModifiables = [
      'nom', 'sous_categorie', 'description', 'ville', 'quartier', 'adresse',
      'latitude', 'longitude', 'telephone', 'email_contact', 'site_web',
      'prix_min', 'prix_max',
    ];

    const updates = [];
    const params = [];
    let i = 1;

    for (const champ of champsModifiables) {
      if (req.body[champ] !== undefined) {
        updates.push(`${champ} = $${i++}`);
        params.push(req.body[champ]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ erreur: 'Aucun champ valide à mettre à jour.' });
    }

    params.push(id);
    const { rows } = await query(
      `UPDATE etablissements SET ${updates.join(', ')} WHERE id = $${i} RETURNING *`,
      params
    );

    res.json({ etablissement: rows[0] });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/etablissements/:id (propriétaire ou admin uniquement)
async function supprimer(req, res, next) {
  try {
    const { id } = req.params;

    const { rows: existants } = await query('SELECT proprietaire_id FROM etablissements WHERE id = $1', [id]);
    if (existants.length === 0) {
      return res.status(404).json({ erreur: 'Établissement introuvable.' });
    }
    if (existants[0].proprietaire_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ erreur: 'Vous n\'êtes pas autorisé à supprimer cet établissement.' });
    }

    await query('DELETE FROM etablissements WHERE id = $1', [id]);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

// GET /api/etablissements/mes-etablissements (gérant connecté)
async function mesEtablissements(req, res, next) {
  try {
    const { rows } = await query(
      `SELECT id, nom, categorie, ville, statut, note_moyenne, nombre_avis, nombre_vues, cree_le
       FROM etablissements WHERE proprietaire_id = $1 ORDER BY cree_le DESC`,
      [req.user.id]
    );
    res.json({ donnees: rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { liste, detail, creer, modifier, supprimer, mesEtablissements };
