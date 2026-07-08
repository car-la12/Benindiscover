const jwt = require('jsonwebtoken');

/**
 * Vérifie le token JWT et attache l'utilisateur décodé à req.user.
 * Bloque la requête si le token est absent ou invalide.
 */
function authRequired(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ erreur: 'Authentification requise. Fournissez un token Bearer.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, email, role }
    next();
  } catch (err) {
    return res.status(401).json({ erreur: 'Token invalide ou expiré.' });
  }
}

/**
 * Attache l'utilisateur si un token valide est présent, mais ne bloque pas
 * la requête s'il est absent (utile pour les routes publiques avec contenu enrichi).
 */
function authOptional(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      // Token invalide → on continue simplement sans utilisateur attaché
    }
  }
  next();
}

/**
 * Restreint l'accès à certains rôles. À utiliser après authRequired.
 * Exemple : requireRole('gerant', 'admin')
 */
function requireRole(...rolesAutorises) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ erreur: 'Authentification requise.' });
    }
    if (!rolesAutorises.includes(req.user.role)) {
      return res.status(403).json({ erreur: 'Accès refusé. Rôle insuffisant.' });
    }
    next();
  };
}

module.exports = { authRequired, authOptional, requireRole };
