require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/database');

async function init() {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    console.log('→ Exécution du schéma SQL...');
    await pool.query(schema);
    console.log('✓ Schéma de base de données créé avec succès.');
    console.log('  Tables : users, etablissements, etablissement_photos, reservations, avis, favoris');
  } catch (error) {
    console.error('✗ Échec de l\'initialisation de la base de données :', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

init();
