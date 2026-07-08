const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function sanitizeUser(user) {
  const { mot_de_passe, ...safe } = user;
  return safe;
}

// POST /api/auth/inscription
async function inscription(req, res, next) {
  try {
    const { nom_complet, email, mot_de_passe, telephone, ville, role } = req.body;

    if (!nom_complet || !email || !mot_de_passe) {
      return res.status(400).json({ erreur: 'nom_complet, email et mot_de_passe sont requis.' });
    }
    if (mot_de_passe.length < 6) {
      return res.status(400).json({ erreur: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }

    const { rows: existants } = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existants.length > 0) {
      return res.status(409).json({ erreur: 'Un compte existe déjà avec cet email.' });
    }

    const roleAutorise = ['visiteur', 'gerant'].includes(role) ? role : 'visiteur';
    const motDePasseHash = await bcrypt.hash(mot_de_passe, 10);

    const { rows } = await query(
      `INSERT INTO users (nom_complet, email, mot_de_passe, telephone, ville, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, nom_complet, email, telephone, ville, role, cree_le`,
      [nom_complet, email, motDePasseHash, telephone || null, ville || null, roleAutorise]
    );

    const user = rows[0];
    const token = generateToken(user);

    res.status(201).json({ utilisateur: user, token });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/connexion
async function connexion(req, res, next) {
  try {
    const { email, mot_de_passe } = req.body;

    if (!email || !mot_de_passe) {
      return res.status(400).json({ erreur: 'email et mot_de_passe sont requis.' });
    }

    const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ erreur: 'Email ou mot de passe incorrect.' });
    }

    const user = rows[0];
    const motDePasseValide = await bcrypt.compare(mot_de_passe, user.mot_de_passe);
    if (!motDePasseValide) {
      return res.status(401).json({ erreur: 'Email ou mot de passe incorrect.' });
    }

    const token = generateToken(user);
    res.json({ utilisateur: sanitizeUser(user), token });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/moi
async function profil(req, res, next) {
  try {
    const { rows } = await query(
      'SELECT id, nom_complet, email, telephone, ville, role, avatar_url, cree_le FROM users WHERE id = $1',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ erreur: 'Utilisateur introuvable.' });
    }
    res.json({ utilisateur: rows[0] });
  } catch (err) {
    next(err);
  }
}

module.exports = { inscription, connexion, profil };
