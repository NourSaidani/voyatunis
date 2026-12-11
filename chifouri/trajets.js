// Les trajets d'ECEG : horaires, véhicules, et recommandation de Chifouri

const VEHICULES = {
  bus:     { nom: 'Bus',     places: 45, bagages: 45 },
  minibus: { nom: 'Minibus', places: 18, bagages: 20 },
  louage:  { nom: 'Louage',  places: 8,  bagages: 8 },
};

// Tous les départs sont de Tunis. duree en minutes, prix par personne en DT
const LIGNES = [
  { vers: 'Sousse',   duree: 140, prix: 9,  horaires: [['06:30', 'bus'], ['08:00', 'louage'], ['10:30', 'minibus'], ['14:00', 'bus'], ['17:30', 'louage']] },
  { vers: 'Sfax',     duree: 210, prix: 16, horaires: [['07:00', 'bus'], ['09:30', 'louage'], ['13:00', 'minibus'], ['16:30', 'bus']] },
  { vers: 'Hammamet', duree: 75,  prix: 6,  horaires: [['07:30', 'louage'], ['11:00', 'minibus'], ['15:00', 'bus'], ['18:00', 'louage']] },
  { vers: 'Bizerte',  duree: 65,  prix: 5,  horaires: [['06:45', 'bus'], ['09:00', 'louage'], ['12:30', 'minibus'], ['16:00', 'bus']] },
  { vers: 'Monastir', duree: 150, prix: 11, horaires: [['06:00', 'bus'], ['08:30', 'louage'], ['12:00', 'minibus'], ['15:30', 'bus']] },
];

const MARGE_MIN = 20; // marge de sécurité avant l'heure d'arrivée voulue

const pad = n => String(n).padStart(2, '0');
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());

// Fabrique les départs d'aujourd'hui et de demain
function genererTrajets(maintenant = new Date()) {
  const liste = [];
  for (const ligne of LIGNES) {
    for (let jour = 0; jour < 2; jour++) {
      for (const [heure, type] of ligne.horaires) {
        const [hh, mm] = heure.split(':').map(Number);
        const depart = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + jour, hh, mm);
        if (depart < new Date(maintenant.getTime() + 20 * 60000)) continue; // déjà parti ou trop proche
        const arrivee = new Date(depart.getTime() + ligne.duree * 60000);
        const v = VEHICULES[type];
        liste.push({
          de: 'Tunis', vers: ligne.vers,
          jour: jour === 0 ? 'Aujourd’hui' : 'Demain',
          depart: hm(depart), arrivee: hm(arrivee),
          vehicule: v.nom, type, prix: ligne.prix, places: v.places, bagages: v.bagages,
          _depart: depart, _arrivee: arrivee, // champs internes
        });
      }
    }
  }
  return liste;
}

// Quel véhicule convient le mieux ?
function typePrefere(personnes, bagages) {
  if (personnes >= 9 || bagages > 12) return 'bus';
  if (personnes >= 4 || bagages > 6) return 'minibus';
  return 'louage';
}

function conseilVehicule(type) {
  if (type === 'louage') return 'Le louage est idéal pour un petit groupe : rapide et flexible.';
  if (type === 'minibus') return 'Le minibus offre un bon compromis entre confort et place pour les bagages.';
  return 'Le bus a le plus de place pour les bagages et reste le moins cher par personne.';
}

// Cherche les meilleurs trajets pour le besoin du client
function recommander(besoin, maintenant = new Date()) {
  const m = String(besoin.heure).match(/(\d{1,2})h(\d{2})?/);
  const h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;

  // Heure d'arrivée voulue : aujourd'hui, ou demain si l'heure est déjà passée
  const cible = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate(), h, min);
  if (cible <= maintenant) cible.setDate(cible.getDate() + 1);
  const limite = new Date(cible.getTime() - MARGE_MIN * 60000);

  const prefere = typePrefere(besoin.personnes, besoin.bagages);
  const compatibles = genererTrajets(maintenant).filter(t =>
    t.vers === besoin.destination && t.places >= besoin.personnes && t.bagages >= besoin.bagages);

  // À l'heure : on préfère le bon véhicule, puis l'arrivée la plus proche de l'heure voulue
  const aTemps = compatibles
    .filter(t => t._arrivee <= limite)
    .sort((a, b) => (a.type === prefere ? 0 : 1) - (b.type === prefere ? 0 : 1) || b._arrivee - a._arrivee);

  if (aTemps.length) return { aTemps: true, trajets: aTemps.slice(0, 3), prefere };
  return { aTemps: false, trajets: compatibles.slice(0, 2), prefere };
}

// On retire les champs internes avant d'envoyer au navigateur
function publier(t) {
  const { _depart, _arrivee, ...propre } = t;
  return propre;
}

module.exports = { recommander, publier, conseilVehicule, typePrefere };
