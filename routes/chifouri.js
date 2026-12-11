const router = require('express').Router();
const { repondre, bonjour } = require('../chifouri/moteur');

router.get('/hello', (req, res) => res.json({ message: bonjour() }));

router.post('/chat', (req, res) => {
  const { message, besoin } = req.body || {};
  const r = repondre(message, besoin);
  res.status(r.status).json(r.body);
});

module.exports = router;
