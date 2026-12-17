# Application mobile (Expo Go)

## Lancer

```bash
# L'API doit tourner (cd backend && npm run dev)
cd mobile
npm install
npx expo start
```

- **Android** : ouvrir Expo Go → *Scan QR code*.
- **iOS** : scanner le QR code avec l'appareil photo. Accepter la demande d'accès au **réseau local**, sinon l'app ne peut pas joindre l'API.
- **Émulateur** : touche `a` (Android) ou `i` (simulateur iOS, macOS uniquement) dans le terminal Expo.

Le projet utilise le **SDK Expo 58** : mettez Expo Go à jour si l'app signale une version incompatible.

## Comment l'app trouve l'API

Sur un téléphone, `localhost` désigne le téléphone lui-même, pas l'ordinateur. L'app choisit l'adresse de l'API dans cet ordre (voir `src/api.ts`) :

1. la variable `EXPO_PUBLIC_API_URL` si elle est définie dans `mobile/.env` ;
2. sinon **l'IP de l'ordinateur qui fait tourner Expo** (celle du QR code), port 3000 ;
3. sinon `10.0.2.2:3000` (émulateur Android) ou `localhost:3000` (simulateur iOS).

Dans le cas standard (téléphone et PC sur le même Wi-Fi), il n'y a donc rien à configurer.

## Si l'app n'arrive pas à joindre l'API

Le message d'erreur affiche l'adresse essayée, par exemple `Impossible de joindre l'API (http://192.168.1.10:3000)`.

1. Depuis le **navigateur du téléphone**, ouvrir `http://<cette-adresse>/health`. S'il ne répond pas, le problème vient du réseau, pas de l'app.
2. **Pare-feu Windows** : autoriser Node.js sur les réseaux privés (lors de la première alerte, ou dans *Pare-feu Windows Defender → Autoriser une application*). Vérifier aussi que le Wi-Fi est en profil « Privé ».
3. **Wi-Fi public ou d'entreprise** : l'isolation entre appareils bloque souvent ces connexions. Utiliser un partage de connexion depuis le téléphone.
4. **WSL2** : l'IP détectée est celle de la machine virtuelle. Lancer Expo et l'API depuis Windows, ou définir l'IP Windows à la main :

   ```bash
   cp .env.example .env
   # puis dans mobile/.env :
   EXPO_PUBLIC_API_URL=http://192.168.1.10:3000   # ipconfig → Carte réseau sans fil
   ```

   Redémarrer ensuite avec `npx expo start -c` (le `-c` vide le cache pour prendre en compte la variable).
5. **Mode `--tunnel`** : seul Metro passe par le tunnel, pas l'API. Définir `EXPO_PUBLIC_API_URL` (IP LAN ou URL publique de l'API, ngrok par exemple).

## Écrans

- **Réserver** : jours en défilement horizontal (avec le nombre de créneaux libres), créneaux en grille Matin / Après-midi, tirer vers le bas pour actualiser. Toucher un créneau libre ouvre une feuille de réservation (nom, e-mail). Si le créneau a été pris entre-temps, l'app l'indique et rafraîchit la grille.
- **Mes réservations** : recherche par e-mail, pré-remplie après une réservation.

## Vérifications

```bash
npm run typecheck
npx expo export --platform android   # vérifie que le bundle se construit
```
