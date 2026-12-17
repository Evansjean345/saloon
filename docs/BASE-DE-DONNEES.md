# Base de données (MySQL sous Docker)

## Ce que lance `docker compose up -d`

| Service | Image | Accès depuis la machine | Rôle |
|---|---|---|---|
| `mysql` (conteneur `salon-mysql`) | `mysql:8.4` | `localhost:3307` | La base. Volume `mysql_data` pour conserver les données. Healthcheck intégré. |
| `adminer` (conteneur `salon-adminer`) | `adminer` | http://localhost:8080 | Interface web pour explorer les tables. |

Le port **3307** (et non 3306) évite le conflit avec un MySQL ou XAMPP déjà installé.

### Identifiants par défaut

| | Valeur |
|---|---|
| Serveur (Adminer) | `mysql` |
| Serveur (outil local : DBeaver, Workbench, CLI) | `127.0.0.1`, port `3307` |
| Utilisateur / mot de passe | `salon` / `salon_secret` |
| Base | `salon` (dev) et `salon_test` (tests automatisés) |
| Root | `root` / `root_secret` |

Pour les changer : `cp .env.example .env` à la racine, modifier, puis recréer le volume (voir plus bas). Penser à reporter les valeurs dans `backend/.env`.

## Initialisation automatique

Au **premier** démarrage (volume vide), MySQL exécute les fichiers de `db/init/` par ordre alphabétique :

1. `00-test-database.sh` : crée `salon_test` et donne les droits à l'utilisateur applicatif.
2. `01-schema.sql` : crée les tables.
3. `02-seed.sql` : crée les créneaux de 30 min des 14 prochains jours (lundi–samedi, 09:00 → 17:30, dimanche fermé) et 2 réservations de démonstration.

> Ces scripts ne sont **pas** rejoués aux démarrages suivants. Pour repartir de zéro : `docker compose down -v && docker compose up -d`.

## Schéma

```mermaid
erDiagram
    slots ||--o| bookings : "0 ou 1 réservation"
    slots {
        INT id PK
        DATETIME starts_at UK "heure du salon (UTC+0)"
        SMALLINT duration_minutes
        TIMESTAMP created_at
    }
    bookings {
        INT id PK
        INT slot_id FK, UK "UNIQUE : un seul client par créneau"
        VARCHAR customer_name
        VARCHAR customer_email "indexé, en minuscules"
        TIMESTAMP created_at
    }
```

- `UNIQUE(slots.starts_at)` : pas deux créneaux au même horaire, et le seed peut être rejoué sans doublon.
- `UNIQUE(bookings.slot_id)` : garantie anti double-réservation, appliquée par MySQL même sous accès concurrents.
- `INDEX(bookings.customer_email)` : recherche rapide pour `GET /bookings?email=`.
- La disponibilité n'est pas une colonne : un créneau est libre s'il n'a pas de ligne dans `bookings`.

## Commandes utiles

```bash
docker compose ps                         # état (attendre "healthy")
docker compose logs -f mysql              # logs MySQL
docker compose exec mysql mysql -usalon -psalon_secret salon   # console SQL
docker compose stop                       # arrêter (données conservées)
docker compose down -v                    # tout supprimer, y compris les données

# Depuis backend/ (utilise backend/.env)
npm run db:seed     # ajoute les créneaux des 14 prochains jours, sans rien effacer
npm run db:reset    # recrée les tables + données de démo (efface tout)
```

`db:seed` est utile si la base a été créée il y a plusieurs jours : les créneaux passés n'apparaissent plus dans l'API.

## Dépannage

| Symptôme | Solution |
|---|---|
| `port is already allocated` sur 3307 ou 8080 | Changer `MYSQL_PORT` / `ADMINER_PORT` dans `.env` (racine) et `DB_PORT` dans `backend/.env`. |
| L'API renvoie `ECONNREFUSED` | Le conteneur n'est pas encore `healthy` ; attendre puis réessayer. |
| `Access denied for user 'salon'` après un changement de mot de passe | Les identifiants sont figés à la création du volume : `docker compose down -v && docker compose up -d`. |
| `$'\r': command not found` dans les logs MySQL (Windows) | Le script `.sh` a été converti en fins de ligne CRLF. Le `.gitattributes` l'évite lors d'un clone ; sinon, le reconvertir en LF dans l'éditeur. |
| Aucun créneau affiché | Ils sont tous passés : `npm run db:seed` dans `backend/`. |
