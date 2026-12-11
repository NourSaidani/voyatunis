const bcrypt = require('bcrypt');
const pool = require('./db');

(async () => {
  const hash = await bcrypt.hash('Chauffeur1234', 10);
  const r = await pool.query(
    "UPDATE utilisateurs SET mot_de_passe=$1 WHERE email='chauffeur@test.com' RETURNING id, email, role",
    [hash]);
  console.log('Lignes modifiées :', r.rowCount, r.rows);
  await pool.end();
})();