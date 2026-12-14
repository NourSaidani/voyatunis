require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pool = require('./db');
const initialiserBase = require('./init_db');

const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'script-src': ["'self'", "'unsafe-inline'"],
      'script-src-attr': ["'unsafe-inline'"],
      'upgrade-insecure-requests': null
    }
  },
  hsts: false
}));
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/api/health', async (req, res) => {
  try {
    const r = await pool.query('SELECT NOW() AS heure');
    res.json({ api: 'OK', base: 'connectée', heure: r.rows[0].heure });
  } catch (e) {
    res.status(500).json({ api: 'OK', base: 'erreur' });
  }
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/trajets', require('./routes/trajets'));
app.use('/api/reservations', require('./routes/reservations'));
app.use('/api/chauffeur', require('./routes/chauffeur'));
app.use('/api/chifouri', require('./routes/chifouri'));

const PORT = process.env.PORT || 3000;
initialiserBase()
  .then(() => app.listen(PORT, '0.0.0.0', () => console.log(`VoyaTunis sur le port ${PORT}`)))
  .catch(error => {
    console.error('Échec initialisation base de données:', error.message);
    process.exit(1);
  });
