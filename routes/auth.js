const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');

router.post('/register', async (req, res) => {
  const { nom, email, mot_de_passe } = req.body;
  if (!nom || !email || !mot_de_passe)
    return res.status(400).json({ erreur: 'Champs obligatoires manquants' });
  try {
    const hash = await bcrypt.hash(mot_de_passe, 10);
    const r = await pool.query(
      `INSERT INTO utilisateurs (nom, email, mot_de_passe, role)
       VALUES ($1,$2,$3,'client') RETURNING id, nom, email, role`,
      [nom, email, hash]);
    res.status(201).json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erreur: 'Email déjà utilisé' });
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

router.post('/login', async (req, res) => {
  const { email, mot_de_passe } = req.body;
  if (!email || !mot_de_passe)
    return res.status(400).json({ erreur: 'Email et mot de passe requis' });
  try {
    const r = await pool.query('SELECT * FROM utilisateurs WHERE email=$1', [email]);
    const u = r.rows[0];
    if (!u || !(await bcrypt.compare(mot_de_passe, u.mot_de_passe)))
      return res.status(401).json({ erreur: 'Identifiants incorrects' });
    const token = jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '2h' });
    res.json({ token, role: u.role });
  } catch (e) {
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

module.exports = router;