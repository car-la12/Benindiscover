require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

async function seed() {
  const client = await pool.connect();
  try {
    console.log('→ Insertion des données de démonstration...');

    // ── Utilisateurs ──────────────────────────────────────────
    const passwordHash = await bcrypt.hash('motdepasse123', 10);

    const { rows: users } = await client.query(
      `INSERT INTO users (nom_complet, email, mot_de_passe, role, ville)
       VALUES
        ('Admin BeninDiscover', 'admin@benindiscover.bj', $1, 'admin', 'Cotonou'),
        ('Aïcha Gérante', 'gerant@benindiscover.bj', $1, 'gerant', 'Cotonou'),
        ('Koffi Visiteur', 'visiteur@benindiscover.bj', $1, 'visiteur', 'Porto-Novo')
       RETURNING id, role`,
      [passwordHash]
    );
    const gerantId = users.find(u => u.role === 'gerant').id;

    // ── Établissements ────────────────────────────────────────
    const etablissements = [
      ['Golden Tulip Cotonou', 'hotel', 'Hôtel 5 étoiles', 'Cotonou', 45000, 120000, true, 'professionnel'],
      ['Auberge du Sahel', 'hotel', 'Auberge', 'Parakou', 18000, 35000, false, 'essentiel'],
      ['La Terrasse Béninoise', 'restaurant', 'Gastronomique', 'Porto-Novo', 3500, 12000, false, 'essentiel'],
      ['Maquis Le Wologuédé', 'restaurant', 'Maquis local', 'Cotonou', 2000, 8000, false, 'gratuit'],
      ['Plage de Grand-Popo', 'loisir', 'Plage', 'Grand-Popo', 0, 5000, true, 'professionnel'],
      ['Parc National de la Pendjari', 'loisir', 'Safari', 'Natitingou', 15000, 50000, true, 'enterprise'],
      ['Ganvié - Venise du Bénin', 'loisir', 'Village lacustre', 'Sô-Ava', 5000, 15000, false, 'essentiel'],
      ['Palais Royaux d\'Abomey', 'loisir', 'Patrimoine UNESCO', 'Abomey', 2000, 5000, true, 'professionnel'],
    ];

    for (const [nom, categorie, sous_categorie, ville, prix_min, prix_max, mise_en_avant, formule] of etablissements) {
      await client.query(
        `INSERT INTO etablissements
          (proprietaire_id, nom, categorie, sous_categorie, ville, prix_min, prix_max, statut, mise_en_avant, formule, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'publie', $8, $9, $10)`,
        [
          gerantId, nom, categorie, sous_categorie, ville, prix_min, prix_max, mise_en_avant, formule,
          `${nom} est un établissement vérifié sur BeninDiscover, situé à ${ville}.`
        ]
      );
    }

    console.log(`✓ ${users.length} utilisateurs et ${etablissements.length} établissements insérés.`);
    console.log('\n  Comptes de test (mot de passe: motdepasse123) :');
    console.log('  - admin@benindiscover.bj    (rôle: admin)');
    console.log('  - gerant@benindiscover.bj   (rôle: gerant)');
    console.log('  - visiteur@benindiscover.bj (rôle: visiteur)');
  } catch (error) {
    console.error('✗ Échec du seed :', error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
