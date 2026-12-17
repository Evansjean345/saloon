# Atelier Nala — Réservation de créneaux

Application de réservation pour un petit salon : les clients voient les créneaux disponibles et en réservent un, depuis le web ou depuis leur téléphone.

| Couche | Technologie | Dossier |
|---|---|---|
| Base de données | MySQL 8.4 + Adminer, via Docker Compose | [`db/`](db), [`docker-compose.yml`](docker-compose.yml) |
| API | Node.js, Express 5, TypeScript, mysql2 | [`backend/`](backend) |
| Web | React 19, Vite, TypeScript | [`web/`](web) |
| Mobile | React Native, Expo (SDK 58, compatible Expo Go), TypeScript | [`mobile/`](mobile) |

![Page web](docs/captures/web-creneaux.png)

## Prérequis

- **Docker Desktop** (ou Docker Engine + Compose v2)
- **Node.js 20.11 ou plus** (22 LTS conseillé) et npm
- **Expo Go** sur le téléphone (App Store / Play Store), à jour pour le SDK 58
- Le téléphone et l'ordinateur sur **le même réseau Wi-Fi**

## Démarrage rapide

> Les commandes `cp` fonctionnent dans Git Bash, WSL, macOS, Linux et PowerShell. Dans l'invite `cmd` de Windows, utilisez `copy`.

**1. Base de données** (depuis la racine du projet)

```bash
docker compose up -d
docker compose ps          # attendre que salon-mysql soit "healthy" (~20 s au premier lancement)
```

MySQL écoute sur `localhost:3307`, Adminer sur http://localhost:8080. Le schéma et ~200 créneaux de démo (14 prochains jours) sont créés automatiquement. Détails : [docs/BASE-DE-DONNEES.md](docs/BASE-DE-DONNEES.md).

**2. API** (terminal n°2)

```bash
cd backend
cp .env.example .env
npm install
npm run dev                # http://localhost:3000
```

Vérification : http://localhost:3000/health doit répondre `{"status":"ok"}`.

**3. Web** (terminal n°3)

```bash
cd web
cp .env.example .env
npm install
npm run dev                # http://localhost:5173
```

**4. Mobile** (terminal n°4)

```bash
cd mobile
npm install
npx expo start
```

Scannez le QR code avec Expo Go (Android) ou l'appareil photo (iOS). L'app trouve l'API toute seule via l'IP de l'ordinateur. En cas de souci réseau : [docs/MOBILE.md](docs/MOBILE.md).

## Tests

L'API est couverte par des tests d'intégration sur une vraie base MySQL (base `salon_test`, créée par Docker, distincte des données de dev) :

```bash
cd backend
npm test
```

12 tests : liste des créneaux, réservation, refus d'un créneau déjà pris (409), **10 réservations simultanées sur le même créneau → une seule acceptée**, validation (400), créneau inconnu (404) ou passé (422), JSON mal formé, recherche par e-mail.

Autres vérifications : `npm run typecheck` (backend, mobile), `npm run build` et `npm run lint` (web).

## API en bref

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/slots` | Créneaux à venir : `id`, `date`, `time`, `durationMinutes`, `available` (filtre optionnel `?date=AAAA-MM-JJ`) |
| `POST` | `/bookings` | Réserve un créneau : `{ name, email, slotId }` → `201`, ou `409` si déjà pris |
| `GET` | `/bookings?email=…` | Réservations d'un client |
| `GET` | `/health` | État de l'API et de la base |

Formats, exemples et codes d'erreur : [docs/API.md](docs/API.md). Requêtes prêtes à l'emploi : [`backend/requests.http`](backend/requests.http).

## Structure

```
.
├── docker-compose.yml        MySQL 8.4 + Adminer
├── db/init/                  Scripts SQL exécutés au 1er démarrage du conteneur
│   ├── 00-test-database.sh   crée la base de tests
│   ├── 01-schema.sql         tables slots / bookings
│   └── 02-seed.sql           créneaux des 14 prochains jours + 2 réservations de démo
├── backend/
│   ├── src/
│   │   ├── app.ts            assemblage Express (CORS, JSON, routes, erreurs)
│   │   ├── routes/           slots.ts, bookings.ts
│   │   ├── validation.ts     validation des entrées
│   │   ├── errors.ts         format d'erreur unique
│   │   └── db.ts, config.ts
│   ├── scripts/db.ts         npm run db:reset / db:seed
│   └── test/api.test.ts
├── web/src/
│   ├── App.tsx               page unique : créneaux, formulaire, mes réservations
│   ├── components/
│   └── api.ts, format.ts
├── mobile/
│   ├── App.tsx               en-tête + onglets
│   └── src/components/       SlotsScreen, BookingSheet, MyBookingsScreen
└── docs/
```

## Choix techniques

- **Pas de double réservation, même en cas d'accès simultanés.** La table `bookings` porte une contrainte `UNIQUE(slot_id)`. L'API insère directement et traduit l'erreur `ER_DUP_ENTRY` de MySQL en `409 SLOT_ALREADY_BOOKED`. Un « je vérifie puis j'insère » laisserait passer deux clients qui valident au même instant ; ici c'est la base qui tranche, de façon atomique (testé avec 10 requêtes parallèles).
- **Disponibilité calculée, pas stockée.** Un créneau est libre s'il n'a pas de réservation (`LEFT JOIN`). Aucun booléen à maintenir, donc aucun risque d'incohérence.
- **Erreurs explicites et homogènes.** Toujours `{ "error": { "code", "message", "fields?" } }` avec le bon statut HTTP (400, 404, 409, 422, 500). Les messages sont en français et affichables tels quels ; `code` sert au traitement côté client.
- **Fuseau horaire.** Les heures sont celles du salon (Abidjan, UTC+0). MySQL et chaque connexion sont forcés en UTC, et les dates circulent en texte (`2026-12-18`, `09:30`), ce qui évite les décalages de fuseau côté navigateur et téléphone.
- **SQL direct avec `mysql2` plutôt qu'un ORM.** Deux tables et quatre requêtes : un ORM ajouterait plus de code qu'il n'en retire. Toutes les requêtes sont paramétrées (pas d'injection SQL).
- **Un seul jeu de scripts SQL** pour l'init Docker, `npm run db:reset` et les tests : pas de divergence possible.
- **Dépendances minimales.** Express, mysql2, cors côté API ; React seul côté web (fetch natif, pas de librairie d'état) ; Expo sans navigation (deux onglets suffisent).
- **UI.** Contrastes WCAG AA, zones tactiles ≥ 44 px, focus clavier visible, libellés pour lecteurs d'écran, états chargement / vide / erreur, `prefers-reduced-motion` respecté. Le créneau réservé entre-temps par quelqu'un d'autre est signalé et la grille se rafraîchit.

## Pistes d'amélioration

- Annulation d'une réservation (`DELETE /bookings/:id` avec un jeton envoyé par e-mail) et e-mail de confirmation.
- Authentification ou lien magique : aujourd'hui, connaître un e-mail suffit pour lister ses réservations.
- Limitation de débit (`express-rate-limit`) sur `POST /bookings`.
- Paquet partagé (`api.ts`, `format.ts` et les types sont dupliqués entre web et mobile).
- Gestion des créneaux par le salon (back-office) et CI (tests + build à chaque push).

![Parcours mobile](docs/captures/mobile-parcours.png)
