// Intègre la bulle Chifouri dans la page d'accueil (avec sauvegarde)
const fs = require('fs');
const f = 'public/index.html';
if (!fs.existsSync(f)) { console.log('public\\index.html introuvable. Lancez cette commande dans C:\\transport-api'); process.exit(1); }
let s = fs.readFileSync(f, 'utf8');
if (s.includes('chifouri-bulle.js')) { console.log('La bulle Chifouri est déjà intégrée. Rien à faire.'); process.exit(0); }
fs.writeFileSync('public/index.avant-chifouri.html', s);        // sauvegarde
const balise = '<script src="chifouri-bulle.js" defer></script>';
const ancien = /<script[^>]*src=["']chatbot\.js["'][^>]*>\s*<\/script>/i;
if (ancien.test(s)) {
  s = s.replace(ancien, balise);
  console.log("Ancienne bulle (chatbot.js) remplacée par Chifouri.");
} else if (/<\/body>/i.test(s)) {
  s = s.replace(/<\/body>/i, balise + '\n</body>');
  console.log('Bulle Chifouri ajoutée à la page.');
} else { s += '\n' + balise + '\n'; console.log('Bulle Chifouri ajoutée en fin de page.'); }
fs.writeFileSync(f, s);
console.log('Sauvegarde : public\\index.avant-chifouri.html');
