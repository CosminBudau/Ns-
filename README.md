# 💩 CaccoMeter

Un'app social per tracciare le visite al bagno e sfidare i tuoi amici!

## Funzionalità

- **💩 Traccia le cacche** — Grande bottone per aggiungere una visita al bagno
- **↩ Annulla** — Annulla l'ultima entry se hai premuto per sbaglio
- **🏆 Classifica** — Oggi / Settimana / Mese / Anno con podio animato
- **📊 Statistiche personali** — Media giornaliera, record, serie, grafico annuale
- **👥 Gruppi** — Crea o unisciti con un codice a 6 caratteri
- **📤 Condividi** — Invita amici con un tap

## Setup

### 1. Installa le dipendenze

```bash
npm install
```

### 2. Configura Firebase

1. Vai su [console.firebase.google.com](https://console.firebase.google.com)
2. Crea un nuovo progetto (o usane uno esistente)
3. Aggiungi un'app **Web** (icona `</>`)
4. Abilita **Autenticazione Anonima**:
   - Authentication → Sign-in method → Anonymous → Abilita
5. Crea un database **Firestore** in modalità test
6. Apri `src/firebase.ts` e sostituisci il blocco `firebaseConfig`:

```typescript
const firebaseConfig = {
  apiKey: "LA_TUA_API_KEY",
  authDomain: "IL_TUO_PROJECT_ID.firebaseapp.com",
  projectId: "IL_TUO_PROJECT_ID",
  storageBucket: "IL_TUO_PROJECT_ID.appspot.com",
  messagingSenderId: "IL_TUO_MESSAGING_SENDER_ID",
  appId: "IL_TUO_APP_ID",
};
```

### 3. Indici Firestore (opzionale ma consigliato)

Nel Firestore console, crea questi indici compositi per query ottimizzate:

| Collezione | Campo 1 | Campo 2 | Campo 3 |
|---|---|---|---|
| `entries` | `groupId` ASC | `date` ASC | — |
| `entries` | `userId` ASC | `date` ASC | — |
| `entries` | `userId` ASC | `date` ASC | `timestamp` DESC |

### 4. Avvia l'app

```bash
npm start
# oppure
npx expo start
```

Scansiona il QR con **Expo Go** su iOS o Android.

## Schema Firestore

```
users/{userId}
  - name: string
  - groupId: string | null
  - createdAt: Timestamp

groups/{groupId}
  - name: string
  - members: string[]
  - memberNames: { [userId]: string }
  - inviteCode: string (6 caratteri)
  - createdAt: Timestamp

entries/{entryId}
  - userId: string
  - groupId: string
  - timestamp: Timestamp
  - date: string (YYYY-MM-DD)
```

## Tech Stack

- **Expo** (SDK 51) — Cross-platform iOS + Android
- **React Native** — UI nativa
- **Firebase** (v10) — Auth anonima + Firestore real-time
- **React Navigation** — Bottom tabs + stack navigation
- **expo-haptics** — Feedback tattile
- **expo-linear-gradient** — Gradienti

## Struttura progetto

```
├── App.tsx                    # Entry point + navigazione
├── src/
│   ├── theme.ts               # Colori e stili globali
│   ├── types.ts               # TypeScript interfaces
│   ├── firebase.ts            # Config Firebase + helpers
│   ├── context/
│   │   └── AppContext.tsx     # State globale dell'app
│   └── screens/
│       ├── OnboardingScreen.tsx   # Prima configurazione
│       ├── HomeScreen.tsx         # Schermata principale
│       ├── LeaderboardScreen.tsx  # Classifica
│       ├── StatsScreen.tsx        # Statistiche personali
│       └── GroupScreen.tsx        # Gestione gruppo
```
