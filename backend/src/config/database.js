require('dotenv').config();
const { Pool } = require('pg');

// Supporte soit DATABASE_URL (Railway/Render/Supabase), soit les variables séparées
const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'benindiscover',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
    };

const pool = new Pool(poolConfig);

pool.on('connect', () => {
  console.log('✓ Connexion à PostgreSQL établie');
});

pool.on('error', (err) => {
  console.error('✗ Erreur inattendue sur le pool PostgreSQL :', err.message);
  process.exit(-1);
});

// Helper pour exécuter une requête avec logging en dev
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === 'development') {
      console.log('SQL', { text, duration: `${duration}ms`, rows: res.rowCount });
    }
    return res;
  } catch (error) {
    console.error('Erreur SQL:', error.message, '\nRequête:', text);
    throw error;
  }
};

module.exports = { pool, query };
