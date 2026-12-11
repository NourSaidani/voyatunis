const BASE = 'http://192.168.1.6:3000/api';

async function appel(chemin, methode, corps, token) {
  const r = await fetch(BASE + chemin, {
    method: methode,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    body: corps ? JSON.stringify(corps) : undefined
  });
  return { code: r.status, data: await r.json() };
}

(async () => {
  // Le client se connecte pour tester l'accès refusé
  const cl = await appel('/auth/login', 'POST',
    { email: 'ali@test.com', mot_de_passe: 'Test1234' });
  const refus = await appel('/chauffeur/trajets/1/reservations', 'GET', null, cl.data.token);
  console.log('1. Client sur route chauffeur (doit être 403) :', refus.code, refus.data);

  // Connexion chauffeur
  const ch = await appel('/auth/login', 'POST',
    { email: 'chauffeur@test.com', mot_de_passe: 'Chauffeur1234' });
  console.log('2. Connexion chauffeur :', ch.code, ch.data.role);
  const token = ch.data.token;

  // Liste des réservations du trajet 1
  const liste = await appel('/chauffeur/trajets/1/reservations', 'GET', null, token);
  console.log('3. Réservations du trajet 1 :', liste.code, liste.data);

  // Récupère le code d'une réservation confirmée
  const billet = liste.data.find(r => r.statut === 'confirmee');
  if (!billet) return console.log('Aucune réservation confirmée à vérifier');

  const v1 = await appel('/chauffeur/verifier', 'POST', { code_unique: billet.code_unique }, token);
  console.log('4. Vérification billet (doit être valide) :', v1.code, v1.data);

  const v2 = await appel('/chauffeur/verifier', 'POST', { code_unique: billet.code_unique }, token);
  console.log('5. Deuxième vérification (doit être 409) :', v2.code, v2.data);

  const v3 = await appel('/chauffeur/verifier', 'POST', { code_unique: 'code-bidon' }, token);
  console.log('6. Code inconnu (doit être 404) :', v3.code, v3.data);
})();