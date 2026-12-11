const router = require('express').Router();
const pool = require('../db');
const { verifierToken, role } = require('../middleware/auth');

router.use(verifierToken, role('chauffeur', 'admin'));

// Lister les réservations d'un trajet
router.get('/trajets/:id/reservations', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT r.id, r.numero_place, r.statut, r.code_unique, u.nom AS client
       FROM reservations r JOIN utilisateurs u ON u.id = r.client_id
       WHERE r.trajet_id=$1 ORDER BY r.numero_place`, [req.params.id]);
    res.json(r.rows);
  } catch (e) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

// Vérifier un billet (via le code du QR)
router.post('/verifier', async (req, res) => {
  const { code_unique } = req.body;
  if (!code_unique) return res.status(400).json({ erreur: 'code_unique requis' });
  try {
    const r = await pool.query(
      `SELECT r.id, r.numero_place, r.statut, u.nom AS client,
              t.depart, t.arrivee, t.date_heure
       FROM reservations r
       JOIN utilisateurs u ON u.id = r.client_id
       JOIN trajets t ON t.id = r.trajet_id
       WHERE r.code_unique=$1`, [code_unique]);
    if (!r.rowCount) return res.status(404).json({ valide: false, raison: 'Billet inconnu' });
    const b = r.rows[0];
    if (b.statut !== 'confirmee')
      return res.status(409).json({ valide: false, raison: `Billet ${b.statut}` });
    await pool.query(`UPDATE reservations SET statut='utilisee' WHERE id=$1`, [b.id]);
    res.json({ valide: true, billet: b });
  } catch (e) {
    // un code qui n'est pas un UUID valide fait aussi échouer la requête
    res.status(404).json({ valide: false, raison: 'Billet inconnu' });
  }
});

module.exports = router;