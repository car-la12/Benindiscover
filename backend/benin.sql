CREATE DATABASE IF NOT EXISTS benin_discover;
use benin_discover;

CREATE TABLE IF NOT EXISTS users (
    id INT NOT NULL AUTO_INCREMENT,
    nom VARCHAR(255) NOT NULL,
    prenom VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    rôle VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP 
)

CREATE TABLE IF NOT EXISTS etablissements (
    id INT NOT NULL AUTO_INCREMENT,
    nom VARCHAR(255) NOT NULL,
    categorie VARCHAR(255) NOT NULL,
    descriptions VARCHAR(255) NOT NULL,
    adresse NOT NULL,
    ville VARCHAR(255) NOT NULL,
    telephone NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    longitude NOT NULL,
    lagitude NOT NULL,
    images,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

CREATE TABLE IF NOT EXISTS avis (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    etablissement_id INT NOT NULL,
    note INT NOT NULL,
    commentaires NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)

CREATE TABLE IF NOT EXISTS reservation (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    etablissement_id INT NOT NULL,
    dates INT NOT NULL,
    heure TIME,
    nombre_de_personne INT NOT NULL,
    statut VARCHAR(20) CHECK (statut IN ('en_attente', 'confirmee', 'annulee')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)