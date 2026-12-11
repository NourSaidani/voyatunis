const fs = require('fs');
let s = fs.readFileSync('app.js', 'utf8');
const ligne = "app.use('/api/chifouri', require('./routes/chifouri'));";
if (s.includes(ligne)) {
  console.log('app.js contient déjà la route Chifouri. Rien à faire.');
} else if (s.includes("app.use('/api/chauffeur'")) {
  s = s.replace(/(app\.use\('\/api\/chauffeur'[^\n]*\n)/, '$1' + ligne + '\n');
  fs.writeFileSync('app.js', s);
  console.log('Route Chifouri ajoutée dans app.js.');
} else {
  console.log("Ligne /api/chauffeur introuvable : ajoutez à la main cette ligne dans app.js :\n" + ligne);
}
