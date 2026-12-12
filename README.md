# VoyaTunis — transport-api

API et interface web de gestion de transport et de réservation de bus
(Node.js + Express + PostgreSQL, QR Code de réservation), avec l'assistant
**Chifouri** intégré. Projet mené en Agile Scrum.

## Sommaire

1. [Architecture](#architecture)
2. [Prérequis](#prérequis)
3. [Installation](#installation)
4. [Configuration (.env)](#configuration-env)
5. [Lancement rapide (`lancer.ps1`)](#lancement-rapide-lancerps1)
6. [Tester sur la 4G (tunnel)](#tester-sur-la-4g-tunnel)
7. [Pages web](#pages-web)
8. [Endpoints de l'API](#endpoints-de-lapi)
9. [Structure du projet](#structure-du-projet)
10. [Dépannage](#dépannage)
11. [Sécurité](#sécurité)

## Architecture

```
Téléphone (4G) ──► https://xxxx.trycloudflare.com ──► tunnel cloudflared
                                                          │
Navigateur (Wi-Fi) ──► http://192.168.1.6:3000 ───────────┤
                                                          ▼
                                       Node / Express (app.js, port 3000)
                                       ├─ public/  (pages HTML servies en statique)
                                       └─ /api/*   (JWT, rôles client / chauffeur / admin)
                                                          │
                                                          ▼
                                   PostgreSQL (VM, 192.168.56.10:5432)
```

Les pages utilisent `location.origin + '/api'` : elles fonctionnent donc sans
modification derrière n'importe quelle adresse (IP locale ou tunnel).

## Prérequis

| Outil | Rôle |
|---|---|
| Node.js 18+ | Exécuter l'API |
| PostgreSQL (VM VirtualBox, base `transport_db`) | Données |
| PowerShell 5.1+ (Windows) | Script `lancer.ps1` |
| cloudflared | Tunnel pour tester en 4G (installé automatiquement par `lancer.ps1` via winget si absent) |

## Installation

```powershell
cd C:\transport-api
npm install
```

## Configuration (.env)

Créer un fichier `.env` à la racine (il est ignoré par git) :

```
DB_HOST=192.168.56.10
DB_USER=transport_user
DB_PASSWORD=<mot_de_passe>
DB_NAME=transport_db
JWT_SECRET=<longue_chaine_aleatoire>
```

Tables utilisées : `utilisateurs`, `trajets`, `vehicules`, `reservations`.

## Lancement rapide (`lancer.ps1`)

Depuis le dossier du projet :

```powershell
.\lancer.ps1
```

ou double-clic sur `lancer.bat` (contourne la politique d'exécution PowerShell).

Le script, dans l'ordre :

1. vérifie Node.js et installe les dépendances si `node_modules` manque ;
2. vérifie que la base PostgreSQL répond (et tente de démarrer la VM VirtualBox sinon) ;
3. démarre l'API sur le port 3000 et attend `/api/health` ;
4. démarre le tunnel cloudflared et affiche l'URL publique `https://….trycloudflare.com` ;
5. affiche aussi l'adresse Wi-Fi locale ;
6. à la fermeture (Ctrl+C), arrête l'API et le tunnel.

Options :

```powershell
.\lancer.ps1 -SansTunnel          # local uniquement
.\lancer.ps1 -Port 3000           # changer le port
.\lancer.ps1 -VmName "Ubuntu-DB"  # nom de la VM VirtualBox de la base
```

## Tester sur la 4G (tunnel)

1. Lancer `.\lancer.ps1`.
2. Repérer la ligne `URL 4G : https://xxxx.trycloudflare.com`.
3. Sur le téléphone, **couper le Wi-Fi** (pour être vraiment en 4G) et ouvrir cette URL.
4. L'URL change à chaque lancement ; elle est valable tant que le script tourne.

Le tunnel est temporaire et public : ne le laisser ouvert que le temps du test.

## Pages web

| Page | Usage |
|---|---|
| `/` (`index.html`) | Espace client : inscription, connexion, trajets, réservations |
| `/chauffeur.html` | Espace chauffeur : liste des réservations, vérification de QR |
| `/chifouri.html` | Assistant Chifouri (chat) |

## Endpoints de l'API

| Méthode | Route | Rôle requis | Description |
|---|---|---|---|
| GET | `/api/health` | — | État de l'API et de la base |
| POST | `/api/auth/register` | — | Création d'un compte client |
| POST | `/api/auth/login` | — | Connexion, renvoie un JWT (2 h) et le rôle |
| GET | `/api/trajets` | — | Liste des trajets |
| GET | `/api/trajets/:id/places` | — | Places disponibles d'un trajet |
| POST | `/api/reservations` | client | Réserver |
| GET | `/api/reservations` | client | Mes réservations |
| DELETE | `/api/reservations/:id` | client | Annuler |
| GET | `/api/reservations/:id/qr` | client | QR Code de la réservation |
| GET | `/api/chauffeur/trajets/:id/reservations` | chauffeur, admin | Passagers d'un trajet |
| POST | `/api/chauffeur/verifier` | chauffeur, admin | Valider un QR |
| GET | `/api/chifouri/hello` | — | Message d'accueil de Chifouri |
| POST | `/api/chifouri/chat` | — | Discuter avec Chifouri |

Les routes protégées attendent l'en-tête `Authorization: Bearer <token>`.

## Structure du projet

```
app.js                 Point d'entrée Express
db.js                  Pool PostgreSQL
middleware/auth.js     verifierToken + role(...)
routes/                auth, trajets, reservations, chauffeur, chifouri
chifouri/              Moteur de l'assistant (moteur.js, trajets.js)
public/                Pages HTML, image et script de Chifouri
lancer.ps1 / .bat      Lancement complet (API + tunnel)
test-*.js, hash.js,
maj-chauffeur.js       Scripts utilitaires de test / maintenance
```

## Dépannage

| Symptôme | Piste |
|---|---|
| `/api/health` répond `base: erreur` | VM de la base éteinte ou IP `192.168.56.10` injoignable ; vérifier `.env` |
| `lancer.ps1` bloqué par la politique d'exécution | Utiliser `lancer.bat` ou `powershell -ExecutionPolicy Bypass -File .\lancer.ps1` |
| Le téléphone en Wi-Fi n'atteint pas `192.168.1.6:3000` | Autoriser le port 3000 dans le pare-feu Windows |
| Le tunnel n'affiche pas d'URL | Vérifier la connexion Internet du PC ; relancer le script |
| Erreur au `npm install` sur `bcrypt` | Utiliser une version LTS de Node.js |

## Sécurité

- Ne jamais publier `.env` ni `.env.bak` (secrets de base et JWT).
- Pendant un test 4G, l'application est joignable par toute personne ayant l'URL.
- Utiliser un `JWT_SECRET` long et aléatoire, et changer les mots de passe de test
  (ex. le compte chauffeur de démonstration) avant toute démonstration publique.
