require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/database');

async function migrate() {
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'migrate.sql'), 'utf8');
    console.log('→ Application de la migration...');
    await pool.query(sql);
    console.log('✓ Migration appliquée avec succès.');
    console.log('  Nouveaux éléments :');
    console.log('  - Colonnes localisation dans etablissements');
    console.log('  - Table etablissement_videos');
    console.log('  - Vue v_etablissements_complets');
  } catch (err) {
    console.error('✗ Échec de la migration :', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
