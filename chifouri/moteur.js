// Moteur de Chifouri (logique reprise de server.js, sans Express)
const { recommander, publier, conseilVehicule } = require('./trajets');

const VILLES = ['Sousse', 'Sfax', 'Hammamet', 'Bizerte', 'Monastir'];

function sansAccent(texte) {
  return texte.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function comprendre(message) {
  const m = sansAccent(message);
  const destination = VILLES.find(v => m.includes(sansAccent(v))) || null;
  const heure = m.match(/(\d{1,2})\s*(?:h|:)\s*(\d{2})?/);
  const pers = m.match(/(\d+)\s*(?:personnes?|pers|passagers?)/) || m.match(/on est\s*(\d+)/);
  const bag = m.match(/(\d+)\s*(?:valises?|bagages?|sacs?)/);

  let personnes = pers ? Number(pers[1]) : null;
  if (personnes === null && /\bseule?\b/.test(m)) personnes = 1;

  let bagages = bag ? Number(bag[1]) : null;
  if (bagages === null && /(sans|pas de|aucun)\s+(valise|bagage|sac)/.test(m)) bagages = 0;

  let heureTexte = null;
  if (heure && Number(heure[1]) <= 23 && Number(heure[2] || 0) <= 59) {
    heureTexte = heure[1] + 'h' + (heure[2] || '');
  }
  return { destination, heure: heureTexte, personnes, bagages };
}

function fusionner(ancien, nouveau, message) {
  const b = { destination: null, heure: null, personnes: null, bagages: null };
  if (ancien && typeof ancien === 'object') {
    for (const k of Object.keys(b)) {
      if (typeof ancien[k] === 'string' || typeof ancien[k] === 'number') b[k] = ancien[k];
    }
  }
  for (const k of Object.keys(b)) {
    if (nouveau[k] !== null) b[k] = nouveau[k];
  }
  if (/^\s*\d+\s*$/.test(message)) {
    const n = Number(message);
    if (b.personnes === null) b.personnes = n;
    else if (b.bagages === null) b.bagages = n;
  }
  return b;
}

function question(b) {
  if (!b.destination) return 'Je pars de Tunis 🚌 Où veux-tu aller ? Je connais : ' + VILLES.join(', ') + '.';
  if (!b.heure) return 'Super, direction ' + b.destination + ' ! À quelle heure veux-tu arriver ?';
  if (b.personnes === null) return 'Noté : arrivée à ' + b.destination + ' pour ' + b.heure + '. Vous êtes combien de personnes ?';
  if (b.bagages === null) return "D'accord, " + b.personnes + ' personne(s). Et combien de bagages ? 🧳';
  return null;
}

function conseil(b, reco) {
  const t = reco.trajets[0];
  if (!t) {
    return 'Je ne trouve aucun trajet avec assez de places pour ton groupe vers ' + b.destination + ' dans les 2 prochains jours. 😕';
  }
  if (reco.aTemps) {
    let s = 'J’ai trouvé ! 🎉 Pour ' + b.personnes + ' personne(s) et ' + b.bagages + ' bagage(s), je te conseille le ' +
      t.vehicule.toLowerCase() + ' de ' + t.depart + ' (' + t.jour.toLowerCase() + ') : tu arrives à ' + t.arrivee +
      ', avant ' + b.heure + '. ' + conseilVehicule(t.type);
    if (t.type !== reco.prefere) s += ' (Ce n’est pas le véhicule idéal pour ton groupe, mais c’est celui qui te fait arriver à temps.)';
    return s + ' Clique sur « Réserver » pour choisir tes places et obtenir ton billet QR.';
  }
  return 'Aucun trajet ne te fait arriver avant ' + b.heure + '. 😕 Voici les départs les plus proches : ils arrivent un peu plus tard.';
}

function bonjour() {
  return 'Salut, je suis Chifouri, ton assistant de conduite ECEG ! 🚌 Dis-moi où tu vas et à quelle heure tu veux arriver.';
}

// Renvoie { status, body }
function repondre(message, besoin) {
  if (typeof message !== 'string' || message.trim() === '' || message.length > 300) {
    return { status: 400, body: { error: 'Écris un message de 300 caractères maximum.' } };
  }
  const b = fusionner(besoin, comprendre(message), message);
  const suite = question(b);
  if (suite) return { status: 200, body: { reponse: suite, besoin: b, trajets: [] } };
  const reco = recommander(b);
  return { status: 200, body: { reponse: conseil(b, reco), besoin: b, trajets: reco.trajets.map(publier) } };
}

module.exports = { repondre, bonjour, comprendre };
