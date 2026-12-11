const router = require('express').Router();
const pool = require('../db');
const QRCode = require('qrcode');
const { verifierToken, role } = require('../middleware/auth');

router.use(verifierToken, role('client'));

// Créer une réservation
router.post('/', async (req, res) => {
  const { trajet_id, numero_place } = req.body;
  if (!trajet_id || !numero_place)
    return res.status(400).json({ erreur: 'trajet_id et numero_place requis' });
  try {
    const r = await pool.query(
      `INSERT INTO reservations (client_id, trajet_id, numero_place)
       VALUES ($1,$2,$3)
       RETURNING id, trajet_id, numero_place, statut, code_unique`,
      [req.user.id, trajet_id, numero_place]);
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erreur: 'Place déjà réservée' });
    if (e.code === '23503') return res.status(404).json({ erreur: 'Trajet introuvable' });
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

// Historique du client
router.get('/', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT r.id, r.numero_place, r.statut, r.code_unique,
              t.depart, t.arrivee, t.date_heure
       FROM reservations r JOIN trajets t ON t.id = r.trajet_id
       WHERE r.client_id=$1 ORDER BY t.date_heure DESC`, [req.user.id]);
    res.json(r.rows);
  } catch (e) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

// Annuler une réservation
router.delete('/:id', async (req, res) => {
  try {
    const r = await pool.query(
      `UPDATE reservations SET statut='annulee'
       WHERE id=$1 AND client_id=$2 RETURNING id, statut`,
      [req.params.id, req.user.id]);
    if (!r.rowCount) return res.status(404).json({ erreur: 'Réservation introuvable' });
    res.json(r.rows[0]);
  } catch (e) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});
router.get('/:id/qr', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT code_unique FROM reservations WHERE id=$1 AND client_id=$2`,
      [req.params.id, req.user.id]);
    if (!r.rowCount) return res.status(404).json({ erreur: 'Réservation introuvable' });
    const qr = await QRCode.toDataURL(r.rows[0].code_unique, { width: 260, margin: 1 });
    res.json({ qr, code_unique: r.rows[0].code_unique });
  } catch (e) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});
module.exports = router;