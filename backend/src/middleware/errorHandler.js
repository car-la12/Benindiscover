/**
 * Middleware global de gestion des erreurs.
 * Doit être enregistré en dernier dans server.js.
 */
function errorHandler(err, req, res, next) {
  console.error('Erreur non gérée :', err);

  // Erreurs PostgreSQL connues
  if (err.code === '23505') {
    return res.status(409).json({ erreur: 'Cette ressource existe déjà (conflit d\'unicité).' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ erreur: 'Référence invalide vers une ressource liée.' });
  }
  if (err.code === '22P02') {
    return res.status(400).json({ erreur: 'Format d\'identifiant invalide.' });
  }

  const status = err.status || 500;
  const message = process.env.NODE_ENV === 'production' && status === 500
    ? 'Erreur interne du serveur.'
    : err.message || 'Erreur interne du serveur.';

  res.status(status).json({ erreur: message });
}

function notFoundHandler(req, res) {
  res.status(404).json({ erreur: `Route non trouvée : ${req.method} ${req.originalUrl}` });
}

module.exports = { errorHandler, notFoundHandler };
