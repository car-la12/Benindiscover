const { query } = require('../config/database');

// GET /api/admin/stats — tableau de bord PDG complet
async function stats(req, res, next) {
  try {
    const [
      utilisateurs,
      etablissements,
      reservations,
      revenus,
      avis,
      inscriptionsParMois,
      etablissementsParCategorie,
      etablissementsParVille,
      reservationsParStatut,
      topEtablissements,
      derniersUtilisateurs,
      derniersEtablissements,
      dernieresReservations,
    ] = await Promise.all([

      // ── Utilisateurs ──────────────────────────────────────────
      query(`
        SELECT
          COUNT(*)::int                                            AS total,
          COUNT(*) FILTER (WHERE role = 'visiteur')::int          AS visiteurs,
          COUNT(*) FILTER (WHERE role = 'gerant')::int            AS gerants,
          COUNT(*) FILTER (WHERE role = 'admin')::int             AS admins,
          COUNT(*) FILTER (WHERE cree_le >= NOW() - INTERVAL '30 days')::int AS nouveaux_30j,
          COUNT(*) FILTER (WHERE cree_le >= NOW() - INTERVAL '7 days')::int  AS nouveaux_7j
        FROM users
      `),

      // ── Établissements ────────────────────────────────────────
      query(`
        SELECT
          COUNT(*)::int                                                    AS total,
          COUNT(*) FILTER (WHERE statut = 'publie')::int                  AS publies,
          COUNT(*) FILTER (WHERE statut = 'en_attente')::int              AS en_attente,
          COUNT(*) FILTER (WHERE statut = 'brouillon')::int               AS brouillons,
          COUNT(*) FILTER (WHERE statut = 'suspendu')::int                AS suspendus,
          COUNT(*) FILTER (WHERE categorie = 'hotel')::int                AS hotels,
          COUNT(*) FILTER (WHERE categorie = 'restaurant')::int           AS restaurants,
          COUNT(*) FILTER (WHERE categorie = 'loisir')::int               AS loisirs,
          COUNT(*) FILTER (WHERE mise_en_avant = true)::int               AS premium,
          COALESCE(SUM(nombre_vues), 0)::int                              AS vues_total,
          COALESCE(ROUND(AVG(note_moyenne) FILTER (WHERE note_moyenne > 0), 1), 0) AS note_moyenne_globale
        FROM etablissements
      `),

      // ── Réservations ──────────────────────────────────────────
      query(`
        SELECT
          COUNT(*)::int                                                          AS total,
          COUNT(*) FILTER (WHERE statut = 'en_attente')::int                    AS en_attente,
          COUNT(*) FILTER (WHERE statut = 'confirmee')::int                     AS confirmees,
          COUNT(*) FILTER (WHERE statut = 'annulee')::int                       AS annulees,
          COUNT(*) FILTER (WHERE statut = 'terminee')::int                      AS terminees,
          COUNT(*) FILTER (WHERE cree_le >= NOW() - INTERVAL '30 days')::int    AS ce_mois,
          COUNT(*) FILTER (WHERE cree_le >= NOW() - INTERVAL '7 days')::int     AS cette_semaine
        FROM reservations
      `),

      // ── Revenus (commissions) ─────────────────────────────────
      query(`
        SELECT
          COALESCE(SUM(montant_total), 0)::bigint                                            AS volume_total,
          COALESCE(SUM(commission_montant), 0)::bigint                                       AS commissions_total,
          COALESCE(SUM(commission_montant) FILTER (WHERE cree_le >= NOW() - INTERVAL '30 days'), 0)::bigint AS commissions_30j,
          COALESCE(SUM(commission_montant) FILTER (WHERE cree_le >= NOW() - INTERVAL '7 days'), 0)::bigint  AS commissions_7j,
          COALESCE(ROUND(AVG(montant_total)), 0)::bigint                                     AS panier_moyen
        FROM reservations
        WHERE statut IN ('confirmee', 'terminee')
      `),

      // ── Avis ──────────────────────────────────────────────────
      query(`
        SELECT
          COUNT(*)::int                                AS total,
          COUNT(*) FILTER (WHERE verifie = true)::int AS verifies,
          COALESCE(ROUND(AVG(note), 1), 0)            AS note_moyenne,
          COUNT(*) FILTER (WHERE cree_le >= NOW() - INTERVAL '30 days')::int AS ce_mois
        FROM avis
      `),

      // ── Inscriptions par mois (12 derniers mois) ──────────────
      query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', cree_le), 'Mon YYYY') AS mois,
          DATE_TRUNC('month', cree_le)                       AS mois_date,
          COUNT(*)::int                                      AS total,
          COUNT(*) FILTER (WHERE role = 'visiteur')::int    AS visiteurs,
          COUNT(*) FILTER (WHERE role = 'gerant')::int      AS gerants
        FROM users
        WHERE cree_le >= NOW() - INTERVAL '12 months'
        GROUP BY DATE_TRUNC('month', cree_le)
        ORDER BY mois_date ASC
      `),

      // ── Établissements par catégorie ──────────────────────────
      query(`
        SELECT categorie, COUNT(*)::int AS total
        FROM etablissements
        WHERE statut = 'publie'
        GROUP BY categorie
        ORDER BY total DESC
      `),

      // ── Top villes ────────────────────────────────────────────
      query(`
        SELECT ville, COUNT(*)::int AS total
        FROM etablissements
        WHERE statut = 'publie'
        GROUP BY ville
        ORDER BY total DESC
        LIMIT 8
      `),

      // ── Réservations par statut par mois ─────────────────────
      query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', cree_le), 'Mon YYYY') AS mois,
          DATE_TRUNC('month', cree_le)                       AS mois_date,
          COUNT(*)::int                                      AS total,
          COALESCE(SUM(commission_montant), 0)::bigint       AS commissions
        FROM reservations
        WHERE cree_le >= NOW() - INTERVAL '6 months'
        GROUP BY DATE_TRUNC('month', cree_le)
        ORDER BY mois_date ASC
      `),

      // ── Top 5 établissements (vues + réservations) ────────────
      query(`
        SELECT e.id, e.nom, e.categorie, e.ville, e.note_moyenne, e.nombre_avis,
               e.nombre_vues, e.statut,
               COUNT(r.id)::int AS nb_reservations,
               COALESCE(SUM(r.commission_montant), 0)::bigint AS commissions
        FROM etablissements e
        LEFT JOIN reservations r ON r.etablissement_id = e.id AND r.statut IN ('confirmee','terminee')
        WHERE e.statut = 'publie'
        GROUP BY e.id
        ORDER BY nb_reservations DESC, e.nombre_vues DESC
        LIMIT 5
      `),

      // ── 10 derniers utilisateurs inscrits ─────────────────────
      query(`
        SELECT id, nom_complet, email, role, ville, cree_le
        FROM users
        ORDER BY cree_le DESC
        LIMIT 10
      `),

      // ── Établissements en attente de validation ────────────────
      query(`
        SELECT e.id, e.nom, e.categorie, e.ville, e.cree_le,
               u.nom_complet AS gerant_nom, u.email AS gerant_email
        FROM etablissements e
        LEFT JOIN users u ON u.id = e.proprietaire_id
        WHERE e.statut = 'en_attente'
        ORDER BY e.cree_le ASC
      `),

      // ── 10 dernières réservations ─────────────────────────────
      query(`
        SELECT r.id, r.statut, r.montant_total, r.commission_montant, r.cree_le,
               e.nom AS etablissement_nom, e.categorie,
               u.nom_complet AS client_nom
        FROM reservations r
        JOIN etablissements e ON e.id = r.etablissement_id
        JOIN users u ON u.id = r.utilisateur_id
        ORDER BY r.cree_le DESC
        LIMIT 10
      `),
    ]);

    res.json({
      kpis: {
        utilisateurs:   utilisateurs.rows[0],
        etablissements: etablissements.rows[0],
        reservations:   reservations.rows[0],
        revenus:        revenus.rows[0],
        avis:           avis.rows[0],
      },
      graphiques: {
        inscriptions_par_mois:      inscriptionsParMois.rows,
        etablissements_par_categorie: etablissementsParCategorie.rows,
        etablissements_par_ville:   etablissementsParVille.rows,
        reservations_par_mois:      reservationsParStatut.rows,
      },
      listes: {
        top_etablissements:        topEtablissements.rows,
        derniers_utilisateurs:     derniersUtilisateurs.rows,
        etablissements_en_attente: derniersEtablissements.rows,
        dernieres_reservations:    dernieresReservations.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/utilisateurs — liste complète des utilisateurs
async function utilisateurs(req, res, next) {
  try {
    const { page = 1, limite = 20, role, recherche } = req.query;
    const conditions = [];
    const params = [];
    let i = 1;

    if (role) { conditions.push(`role = $${i++}`); params.push(role); }
    if (recherche) {
      conditions.push(`(LOWER(nom_complet) LIKE LOWER($${i}) OR LOWER(email) LIKE LOWER($${i}))`);
      params.push(`%${recherche}%`); i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limite);

    const { rows } = await query(
      `SELECT id, nom_complet, email, role, ville, telephone, email_verifie, cree_le
       FROM users ${where}
       ORDER BY cree_le DESC
       LIMIT $${i} OFFSET $${i+1}`,
      [...params, parseInt(limite), offset]
    );
    const { rows: cnt } = await query(`SELECT COUNT(*)::int AS total FROM users ${where}`, params);

    res.json({ donnees: rows, pagination: { total: cnt[0].total, page: parseInt(page), limite: parseInt(limite) } });
  } catch (err) { next(err); }
}

// PATCH /api/admin/etablissements/:id/statut — valider ou rejeter
async function changerStatutEtablissement(req, res, next) {
  try {
    const { id } = req.params;
    const { statut } = req.body;
    const valides = ['publie', 'en_attente', 'brouillon', 'suspendu'];
    if (!valides.includes(statut)) {
      return res.status(400).json({ erreur: `statut doit être : ${valides.join(', ')}` });
    }
    const { rows } = await query(
      `UPDATE etablissements SET statut = $1 WHERE id = $2 RETURNING id, nom, statut`,
      [statut, id]
    );
    if (rows.length === 0) return res.status(404).json({ erreur: 'Établissement introuvable.' });
    res.json({ etablissement: rows[0] });
  } catch (err) { next(err); }
}

// PATCH /api/admin/utilisateurs/:id/role — changer le rôle d'un utilisateur
async function changerRoleUtilisateur(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!['visiteur', 'gerant', 'admin'].includes(role)) {
      return res.status(400).json({ erreur: 'role doit être : visiteur, gerant ou admin' });
    }
    const { rows } = await query(
      `UPDATE users SET role = $1 WHERE id = $2 RETURNING id, nom_complet, email, role`,
      [role, id]
    );
    if (rows.length === 0) return res.status(404).json({ erreur: 'Utilisateur introuvable.' });
    res.json({ utilisateur: rows[0] });
  } catch (err) { next(err); }
}

module.exports = { stats, utilisateurs, changerStatutEtablissement, changerRoleUtilisateur };
