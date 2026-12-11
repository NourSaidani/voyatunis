const router = require('express').Router();
const pool = require('../db');

router.get('/', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT t.id, t.depart, t.arrivee, t.date_heure,
              v.capacite,
              v.capacite - COUNT(r.id) FILTER (WHERE r.statut <> 'annulee') AS places_libres
       FROM trajets t
       JOIN vehicules v ON v.id = t.vehicule_id
       LEFT JOIN reservations r ON r.trajet_id = t.id
       WHERE t.date_heure > NOW() - INTERVAL '1 day'
       GROUP BY t.id, v.capacite
       ORDER BY t.date_heure`);
    res.json(r.rows.map(x => ({ ...x, places_libres: Number(x.places_libres) })));
  } catch (e) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

router.get('/:id/places', async (req, res) => {
  try {
    const t = await pool.query(
      `SELECT t.id, t.depart, t.arrivee, t.date_heure, v.capacite
       FROM trajets t JOIN vehicules v ON v.id = t.vehicule_id WHERE t.id = $1`, [req.params.id]);
    if (!t.rowCount) return res.status(404).json({ erreur: 'Trajet introuvable' });
    const p = await pool.query(
      `SELECT numero_place FROM reservations WHERE trajet_id = $1 AND statut <> 'annulee'`,
      [req.params.id]);
    res.json({ ...t.rows[0], prises: p.rows.map(x => x.numero_place) });
  } catch (e) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

module.exports = router;