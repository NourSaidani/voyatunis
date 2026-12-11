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
  const login = await appel('/auth/login', 'POST',
    { email: 'ali@test.com', mot_de_passe: 'Test1234' });
  console.log('1. Connexion :', login.code, login.data.role);

  const token = login.data.token;

  const res1 = await appel('/reservations', 'POST',
    { trajet_id: 1, numero_place: 10 }, token);
  console.log('2. Réservation place 10 :', res1.code, res1.data);

  const res2 = await appel('/reservations', 'POST',
    { trajet_id: 1, numero_place: 10 }, token);
  console.log('3. Même place (doit être 409) :', res2.code, res2.data);

  const hist = await appel('/reservations', 'GET', null, token);
  console.log('4. Historique :', hist.code, hist.data);

  const sans = await appel('/reservations', 'POST',
    { trajet_id: 1, numero_place: 11 });
  console.log('5. Sans token (doit être 401) :', sans.code, sans.data);
})();