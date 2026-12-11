const express = require('express');
const app = express();
app.get('/ping', (req, res) => res.json({ message: 'Serveur OK', heure: new Date() }));
app.listen(3000, '192.168.1.6', () => console.log('Écoute sur 192.168.1.6:3000'));