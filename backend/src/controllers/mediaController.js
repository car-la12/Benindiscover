const { query } = require('../config/database');
const fs = require('fs');
const path = require('path');

// ── Helpers ───────────────────────────────────────────────────

// Vérifie que l'utilisateur est propriétaire ou admin
async function verifierPropriete(etablissementId, userId, role) {
  const { rows } = await query(
    'SELECT proprietaire_id FROM etablissements WHERE id = $1',
    [etablissementId]
  );
  if (rows.length === 0) return { erreur: 'Établissement introuvable.', statut: 404 };
  if (rows[0].proprietaire_id !== userId && role !== 'admin') {
    return { erreur: 'Accès refusé.', statut: 403 };
  }
  return { ok: true };
}

// Extraire l'ID YouTube depuis une URL
function extractYoutubeId(url) {
  const regex = /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
}

// Déterminer le type de vidéo et construire thumbnail
function analyserUrlVideo(url) {
  const youtubeId = extractYoutubeId(url);
  if (youtubeId) {
    return {
      type: 'youtube',
      url: `https://www.youtube.com/embed/${youtubeId}`,
      thumbnail_url: `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
    };
  }
  if (url.includes('vimeo.com')) {
    return { type: 'vimeo', url, thumbnail_url: null };
  }
  return { type: 'externe', url, thumbnail_url: null };
}

// ── PHOTOS ────────────────────────────────────────────────────

// POST /api/media/:etablissementId/photos
// Body: multipart/form-data, champ "photos" (multiple)
async function uploadPhotos(req, res, next) {
  try {
    const { etablissementId } = req.params;

    const check = await verifierPropriete(etablissementId, req.user.id, req.user.role);
    if (check.erreur) {
      // Supprimer les fichiers uploadés si accès refusé
      req.files?.forEach(f => fs.unlinkSync(f.path));
      return res.status(check.statut).json({ erreur: check.erreur });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ erreur: 'Aucun fichier reçu.' });
    }

    // Vérifier le nombre de photos déjà existantes
    const { rows: existantes } = await query(
      'SELECT COUNT(*)::int AS total FROM etablissement_photos WHERE etablissement_id = $1',
      [etablissementId]
    );
    if (existantes[0].total + req.files.length > 20) {
      req.files.forEach(f => fs.unlinkSync(f.path));
      return res.status(400).json({ erreur: `Limite de 20 photos atteinte (vous en avez déjà ${existantes[0].total}).` });
    }

    // Insérer chaque photo en DB
    const BASE_URL = `${req.protocol}://${req.get('host')}`;
    const photosInserted = [];

    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const url = `${BASE_URL}/uploads/etablissements/${file.filename}`;
      const estPremiere = existantes[0].total === 0 && i === 0;

      const { rows } = await query(
        `INSERT INTO etablissement_photos (etablissement_id, url, ordre, couverture, legende)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [etablissementId, url, existantes[0].total + i, estPremiere, req.body.legende || null]
      );
      photosInserted.push(rows[0]);
    }

    res.status(201).json({
      message: `${photosInserted.length} photo(s) uploadée(s) avec succès.`,
      photos: photosInserted,
    });
  } catch (err) {
    // Nettoyer les fichiers en cas d'erreur DB
    req.files?.forEach(f => { try { fs.unlinkSync(f.path); } catch {} });
    next(err);
  }
}

// GET /api/media/:etablissementId/photos
async function listePhotos(req, res, next) {
  try {
    const { etablissementId } = req.params;
    const { rows } = await query(
      'SELECT * FROM etablissement_photos WHERE etablissement_id = $1 ORDER BY couverture DESC, ordre ASC',
      [etablissementId]
    );
    res.json({ photos: rows });
  } catch (err) { next(err); }
}

// PATCH /api/media/photos/:photoId/couverture — définir comme photo de couverture
async function definirCouverture(req, res, next) {
  try {
    const { photoId } = req.params;

    const { rows: photo } = await query('SELECT * FROM etablissement_photos WHERE id = $1', [photoId]);
    if (photo.length === 0) return res.status(404).json({ erreur: 'Photo introuvable.' });

    const check = await verifierPropriete(photo[0].etablissement_id, req.user.id, req.user.role);
    if (check.erreur) return res.status(check.statut).json({ erreur: check.erreur });

    // Retirer couverture de toutes les photos de cet établissement
    await query(
      'UPDATE etablissement_photos SET couverture = FALSE WHERE etablissement_id = $1',
      [photo[0].etablissement_id]
    );
    // Définir celle-ci comme couverture
    await query('UPDATE etablissement_photos SET couverture = TRUE WHERE id = $1', [photoId]);

    res.json({ message: 'Photo de couverture mise à jour.' });
  } catch (err) { next(err); }
}

// PATCH /api/media/photos/reordonner — réorganiser l'ordre des photos
async function reordonnerPhotos(req, res, next) {
  try {
    const { ordre } = req.body; // [{ id: uuid, ordre: 0 }, ...]
    if (!Array.isArray(ordre)) return res.status(400).json({ erreur: 'ordre doit être un tableau.' });

    for (const item of ordre) {
      await query('UPDATE etablissement_photos SET ordre = $1 WHERE id = $2', [item.ordre, item.id]);
    }
    res.json({ message: 'Ordre mis à jour.' });
  } catch (err) { next(err); }
}

// DELETE /api/media/photos/:photoId
async function supprimerPhoto(req, res, next) {
  try {
    const { photoId } = req.params;

    const { rows } = await query('SELECT * FROM etablissement_photos WHERE id = $1', [photoId]);
    if (rows.length === 0) return res.status(404).json({ erreur: 'Photo introuvable.' });

    const check = await verifierPropriete(rows[0].etablissement_id, req.user.id, req.user.role);
    if (check.erreur) return res.status(check.statut).json({ erreur: check.erreur });

    // Supprimer le fichier physique
    const filename = rows[0].url.split('/uploads/etablissements/').pop();
    const filepath = path.join(__dirname, '../../uploads/etablissements', filename);
    try { fs.unlinkSync(filepath); } catch {}

    await query('DELETE FROM etablissement_photos WHERE id = $1', [photoId]);
    res.status(204).send();
  } catch (err) { next(err); }
}

// ── VIDÉOS ────────────────────────────────────────────────────

// POST /api/media/:etablissementId/videos
async function ajouterVideo(req, res, next) {
  try {
    const { etablissementId } = req.params;
    const { url, titre, description } = req.body;

    if (!url) return res.status(400).json({ erreur: 'L\'URL de la vidéo est requise.' });

    const check = await verifierPropriete(etablissementId, req.user.id, req.user.role);
    if (check.erreur) return res.status(check.statut).json({ erreur: check.erreur });

    // Vérifier limite
    const { rows: existing } = await query(
      'SELECT COUNT(*)::int AS total FROM etablissement_videos WHERE etablissement_id = $1',
      [etablissementId]
    );
    if (existing[0].total >= 5) {
      return res.status(400).json({ erreur: 'Limite de 5 vidéos atteinte.' });
    }

    const infos = analyserUrlVideo(url);

    const { rows } = await query(
      `INSERT INTO etablissement_videos
        (etablissement_id, url, type, titre, description, thumbnail_url, ordre)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [etablissementId, infos.url, infos.type, titre || null, description || null, infos.thumbnail_url, existing[0].total]
    );

    res.status(201).json({ video: rows[0] });
  } catch (err) { next(err); }
}

// GET /api/media/:etablissementId/videos
async function listeVideos(req, res, next) {
  try {
    const { etablissementId } = req.params;
    const { rows } = await query(
      'SELECT * FROM etablissement_videos WHERE etablissement_id = $1 ORDER BY ordre ASC',
      [etablissementId]
    );
    res.json({ videos: rows });
  } catch (err) { next(err); }
}

// DELETE /api/media/videos/:videoId
async function supprimerVideo(req, res, next) {
  try {
    const { videoId } = req.params;
    const { rows } = await query('SELECT * FROM etablissement_videos WHERE id = $1', [videoId]);
    if (rows.length === 0) return res.status(404).json({ erreur: 'Vidéo introuvable.' });

    const check = await verifierPropriete(rows[0].etablissement_id, req.user.id, req.user.role);
    if (check.erreur) return res.status(check.statut).json({ erreur: check.erreur });

    await query('DELETE FROM etablissement_videos WHERE id = $1', [videoId]);
    res.status(204).send();
  } catch (err) { next(err); }
}

// ── LOCALISATION ──────────────────────────────────────────────

// PUT /api/media/:etablissementId/localisation
async function mettreAJourLocalisation(req, res, next) {
  try {
    const { etablissementId } = req.params;
    const { latitude, longitude, adresse_complete, quartier, google_maps_url } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({ erreur: 'latitude et longitude sont obligatoires.' });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (isNaN(lat) || lat < -90 || lat > 90) {
      return res.status(400).json({ erreur: 'latitude invalide (doit être entre -90 et 90).' });
    }
    if (isNaN(lng) || lng < -180 || lng > 180) {
      return res.status(400).json({ erreur: 'longitude invalide (doit être entre -180 et 180).' });
    }

    const check = await verifierPropriete(etablissementId, req.user.id, req.user.role);
    if (check.erreur) return res.status(check.statut).json({ erreur: check.erreur });

    const { rows } = await query(
      `UPDATE etablissements SET
        latitude = $1, longitude = $2, adresse_complete = $3,
        quartier = $4, google_maps_url = $5, localisation_validee = TRUE
       WHERE id = $6
       RETURNING id, nom, latitude, longitude, adresse_complete, quartier, google_maps_url, localisation_validee`,
      [lat, lng, adresse_complete || null, quartier || null, google_maps_url || null, etablissementId]
    );

    if (rows.length === 0) return res.status(404).json({ erreur: 'Établissement introuvable.' });

    res.json({ etablissement: rows[0], message: 'Localisation mise à jour.' });
  } catch (err) { next(err); }
}

// GET /api/media/carte — tous les établissements publiés avec coordonnées (pour la carte)
async function etablissementsCarte(req, res, next) {
  try {
    const { categorie, ville } = req.query;
    const conditions = ["statut = 'publie'", 'latitude IS NOT NULL', 'longitude IS NOT NULL'];
    const params = [];
    let i = 1;

    if (categorie) { conditions.push(`categorie = $${i++}`); params.push(categorie); }
    if (ville)     { conditions.push(`LOWER(ville) = LOWER($${i++})`); params.push(ville); }

    const { rows } = await query(
      `SELECT id, nom, categorie, ville, quartier, latitude, longitude,
              note_moyenne, nombre_avis, prix_min,
              (SELECT url FROM etablissement_photos WHERE etablissement_id = etablissements.id
               ORDER BY couverture DESC, ordre ASC LIMIT 1) AS photo_couverture
       FROM etablissements
       WHERE ${conditions.join(' AND ')}
       ORDER BY mise_en_avant DESC, note_moyenne DESC`,
      params
    );

    res.json({ marqueurs: rows });
  } catch (err) { next(err); }
}

// GET /api/media/:etablissementId/validation — vérifie si un établissement est complet
async function validerCompletude(req, res, next) {
  try {
    const { etablissementId } = req.params;

    const [etab, photos, videos] = await Promise.all([
      query('SELECT * FROM etablissements WHERE id = $1', [etablissementId]),
      query('SELECT COUNT(*)::int AS total FROM etablissement_photos WHERE etablissement_id = $1', [etablissementId]),
      query('SELECT COUNT(*)::int AS total FROM etablissement_videos WHERE etablissement_id = $1', [etablissementId]),
    ]);

    if (etab.rows.length === 0) return res.status(404).json({ erreur: 'Établissement introuvable.' });

    const e = etab.rows[0];
    const checks = {
      infos_base:    { ok: !!(e.nom && e.categorie && e.ville && e.description), label: 'Informations de base' },
      localisation:  { ok: !!(e.latitude && e.longitude), label: 'Localisation GPS' },
      adresse:       { ok: !!(e.adresse_complete), label: 'Adresse complète' },
      photos:        { ok: photos.rows[0].total >= 3, label: `Photos (${photos.rows[0].total}/3 minimum)` },
      video:         { ok: videos.rows[0].total >= 1, label: `Vidéo (${videos.rows[0].total}/1 minimum)` },
      contact:       { ok: !!(e.telephone || e.email_contact), label: 'Contact (téléphone ou email)' },
      prix:          { ok: e.prix_min != null, label: 'Tarif minimum renseigné' },
    };

    const toutComplet = Object.values(checks).every(c => c.ok);
    const score = Math.round((Object.values(checks).filter(c => c.ok).length / Object.keys(checks).length) * 100);

    res.json({ complet: toutComplet, score, checks });
  } catch (err) { next(err); }
}

module.exports = {
  uploadPhotos, listePhotos, definirCouverture, reordonnerPhotos, supprimerPhoto,
  ajouterVideo, listeVideos, supprimerVideo,
  mettreAJourLocalisation, etablissementsCarte, validerCompletude,
};
