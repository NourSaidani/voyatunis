const pool = require('./db');

async function initialiserBase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS utilisateurs (
      id BIGSERIAL PRIMARY KEY,
      nom VARCHAR(120) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      mot_de_passe TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'client'
        CHECK (role IN ('client', 'chauffeur', 'admin'))
    );

    CREATE TABLE IF NOT EXISTS vehicules (
      id BIGSERIAL PRIMARY KEY,
      capacite INTEGER NOT NULL CHECK (capacite > 0)
    );

    CREATE TABLE IF NOT EXISTS trajets (
      id BIGSERIAL PRIMARY KEY,
      depart VARCHAR(120) NOT NULL,
      arrivee VARCHAR(120) NOT NULL,
      date_heure TIMESTAMPTZ NOT NULL,
      vehicule_id BIGINT NOT NULL REFERENCES vehicules(id)
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id BIGSERIAL PRIMARY KEY,
      client_id BIGINT NOT NULL REFERENCES utilisateurs(id),
      trajet_id BIGINT NOT NULL REFERENCES trajets(id),
      numero_place INTEGER NOT NULL,
      statut VARCHAR(20) NOT NULL DEFAULT 'confirmee'
        CHECK (statut IN ('confirmee', 'annulee', 'utilisee')),
      code_unique UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
      CONSTRAINT reservation_place_unique UNIQUE (trajet_id, numero_place)
    );

    CREATE INDEX IF NOT EXISTS idx_trajets_date_heure ON trajets(date_heure);
    CREATE INDEX IF NOT EXISTS idx_reservations_client ON reservations(client_id);
    CREATE INDEX IF NOT EXISTS idx_reservations_trajet ON reservations(trajet_id);
  `);
}

module.exports = initialiserBase;
