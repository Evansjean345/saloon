# API — Référence

URL de base en développement : `http://localhost:3000`
Format : JSON (UTF-8). Les réponses réussies sont enveloppées dans `data`, les erreurs dans `error`.

## Format des erreurs

```json
{
  "error": {
    "code": "SLOT_ALREADY_BOOKED",
    "message": "Ce créneau est déjà réservé. Merci d'en choisir un autre.",
    "fields": { "email": "L'adresse e-mail est invalide." }
  }
}
```

- `code` : identifiant stable, à utiliser dans le code client.
- `message` : phrase en français, affichable telle quelle à l'utilisateur.
- `fields` : présent uniquement pour les erreurs de validation, un message par champ.

| Statut | `code` | Quand |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Champ manquant ou invalide (détail dans `fields`) |
| 400 | `INVALID_JSON` | Corps de requête qui n'est pas du JSON valide |
| 404 | `SLOT_NOT_FOUND` | `slotId` ne correspond à aucun créneau |
| 404 | `NOT_FOUND` | Route inexistante |
| 409 | `SLOT_ALREADY_BOOKED` | Le créneau a déjà une réservation |
| 422 | `SLOT_IN_PAST` | Le créneau est déjà passé |
| 500 | `INTERNAL_ERROR` | Erreur inattendue (détail dans les logs serveur uniquement) |

---

## `GET /slots`

Liste les créneaux **à venir**, triés chronologiquement.

| Paramètre | Obligatoire | Description |
|---|---|---|
| `date` | non | `AAAA-MM-JJ` : ne renvoie que les créneaux de ce jour |

```bash
curl http://localhost:3000/slots
curl "http://localhost:3000/slots?date=2026-12-18"
```

**200**

```json
{
  "data": [
    { "id": 1, "date": "2026-12-18", "time": "09:00", "durationMinutes": 30, "available": true },
    { "id": 3, "date": "2026-12-18", "time": "10:00", "durationMinutes": 30, "available": false }
  ]
}
```

Les heures sont celles du salon (Abidjan, UTC+0). **400** si `date` est mal formée ou n'existe pas (ex. `2026-02-30`).

---

## `POST /bookings`

Réserve un créneau.

| Champ | Type | Règle |
|---|---|---|
| `name` | string | 2 à 100 caractères (espaces superflus retirés) |
| `email` | string | adresse valide, enregistrée en minuscules |
| `slotId` | integer | identifiant d'un créneau existant et à venir |

```bash
curl -X POST http://localhost:3000/bookings \
  -H "Content-Type: application/json" \
  -d '{"name":"Awa Koné","email":"awa@example.com","slotId":1}'
```

**201**

```json
{
  "data": {
    "id": 3,
    "name": "Awa Koné",
    "email": "awa@example.com",
    "createdAt": "2026-12-17T03:25:20Z",
    "slot": { "id": 1, "date": "2026-12-18", "time": "09:00", "durationMinutes": 30 },
    "upcoming": true
  }
}
```

**409** si le créneau est déjà pris :

```json
{ "error": { "code": "SLOT_ALREADY_BOOKED", "message": "Ce créneau est déjà réservé. Merci d'en choisir un autre." } }
```

**400** avec toutes les erreurs d'un coup :

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Certains champs sont invalides.",
    "fields": {
      "name": "Le nom doit contenir entre 2 et 100 caractères.",
      "email": "L'adresse e-mail est invalide.",
      "slotId": "L'identifiant du créneau (slotId) doit être un entier positif."
    }
  }
}
```

**404** `SLOT_NOT_FOUND` · **422** `SLOT_IN_PAST`

> **Concurrence.** La disponibilité n'est pas vérifiée par une lecture préalable : l'insertion s'appuie sur la contrainte `UNIQUE(slot_id)` de MySQL. Si plusieurs clients réservent le même créneau au même instant, un seul obtient `201`, tous les autres `409`.

---

## `GET /bookings?email=…`

Réservations d'un client, passées et à venir, triées par date de créneau. La recherche ne tient pas compte de la casse.

```bash
curl "http://localhost:3000/bookings?email=awa@example.com"
```

**200** : `{ "data": [ /* même format que la réponse de POST /bookings */ ] }`, ou `{ "data": [] }` si aucune réservation.
**400** si `email` est absent ou invalide.

---

## `GET /health`

`{ "status": "ok" }` si l'API répond et que la base est joignable, sinon `500`.
