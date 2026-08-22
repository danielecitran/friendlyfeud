# Friendly Feud

Multiplayer-Buzzerspiel im Stil von „Family Feud“: Zwei Teams treten in Echtzeit gegeneinander an, buzzern um Antwortrecht und kämpfen um Punkte. Der Raum-Host (oder ein Auto-Host-Modus) steuert den Ablauf; alle Spieler sehen denselben Spielstand live über WebSockets.

## Contributors

- **Daniele Citran**
- **Kevin Rechsteiner**
- **Lasse Nothelfer**

## Tech Stack

| Bereich | Technologie |
|---------|-------------|
| Frontend | [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript, Tailwind CSS, Motion |
| Backend | Custom Node.js-Server (`server.js`) mit WebSocket-Hub |
| Echtzeit | `ws` — Spielzustand wird als Snapshots an alle Clients gebroadcastet |
| Laufzeit | Node.js **22.x** |

## Voraussetzungen

- **Node.js 22.x** ([nodejs.org](https://nodejs.org/) oder via [nvm](https://github.com/nvm-sh/nvm))
- **npm** (wird mit Node mitgeliefert)

Version prüfen:

```bash
node -v   # sollte v22.x anzeigen
npm -v
```

Mit nvm (empfohlen, falls mehrere Node-Versionen installiert sind):

```bash
nvm install 22
nvm use 22
```

## Projekt lokal aufsetzen

### 1. Repository klonen

```bash
git clone https://github.com/danielecitran/friendlyfeud.git
cd friendlyfeud
```

### 2. Abhängigkeiten installieren

```bash
npm install
```

Es werden keine `.env`-Dateien benötigt — das Projekt läuft ohne externe API-Keys oder Datenbank out of the box. Spielräume und Zustand liegen im Speicher des Servers (In-Memory).

### 3. Entwicklungsserver starten

```bash
NODE_ENV=development npm run dev
```

Der Server startet einen **Custom Server**, der Next.js (Frontend + HMR) und den Spiel-WebSocket (`/ws`) auf **einem Port** vereint.

| Einstellung | Standard |
|-------------|----------|
| URL | [http://localhost:8080](http://localhost:8080) |
| Port | `8080` (überschreibbar via `PORT`) |
| WebSocket | `ws://localhost:8080/ws` |

> **Hinweis:** `NODE_ENV=development` ist für lokale Entwicklung wichtig — damit Next.js Hot Reload und Dev-Modus aktiv sind. Ohne diese Variable startet der Server im Produktionsmodus.

Port ändern (optional):

```bash
PORT=3000 NODE_ENV=development npm run dev
```

### 4. Im Browser öffnen

[http://localhost:8080](http://localhost:8080)

## Produktions-Build (lokal testen)

```bash
npm run build
NODE_ENV=production npm start
```

Alternativ (Standard-Produktionsmodus ohne explizites `NODE_ENV`):

```bash
npm run build
npm start
```

Die App ist danach ebenfalls unter [http://localhost:8080](http://localhost:8080) erreichbar.

## Spielen — Kurzanleitung

1. **Raum erstellen** — Name und Team wählen, „Neuen Raum erstellen“, dann „Raum betreten“.
2. **Link teilen** — Andere Spieler öffnen die Startseite, geben den **Raumcode** ein und treten einem Team bei (max. **3 Spieler pro Team**).
3. **Spiel starten** — Sobald beide Teams besetzt sind, startet der Host das Spiel (im Auto-Host-Modus nach kurzem Countdown automatisch).
4. **Buzzern** — Bei jeder Frage buzzert das schnellere Team; die Antwort wird vom Gegnerteam bewertet.
5. **Shop** — Zwischen den Runden können Teams mit verdientem Geld Items kaufen (Freeze, Extra-Zeit, Hinweis, …).
6. **Rematch** — Nach Spielende kann der Host „Nochmal spielen“ wählen.

**Tipp:** Browser blockieren Audio ohne Nutzerinteraktion. Einmal irgendwo klicken (z. B. Buzzer oder „Spiel starten“), damit Sounds zuverlässig abspielen.

## Nützliche Befehle

| Befehl | Beschreibung |
|--------|--------------|
| `npm run dev` | Entwicklungsserver (mit `NODE_ENV=development` empfohlen) |
| `npm run build` | Next.js-Produktionsbuild |
| `npm start` | Produktionsserver starten (nach `build`) |
| `npm run lint` | ESLint ausführen |

## Projektstruktur

```
friendlyfeud/
├── app/                  # Next.js Frontend (Seiten, Komponenten, Hooks)
│   ├── page.tsx          # Startseite — Raum erstellen / beitreten
│   ├── room/[code]/      # Spielraum (Arena, Buzzer, HUD)
│   └── lib/              # Client-Logik (WebSocket, Sounds, UI-Helfer)
├── server/               # Spiel-Backend (In-Memory)
│   ├── hub.js            # Räume, WebSocket, State Machine
│   ├── engine.js         # Punkte & Abstimmungslogik
│   ├── questions.js      # Fragenkatalog
│   └── shop.js           # Shop-Items
├── public/game/          # Spiel-Assets (Sounds, Schiedsrichter-Video, Buzzer-Grafiken)
├── server.js             # HTTP-Server + WebSocket + Next.js
└── package.json
```

## API (intern)

| Endpoint | Methode | Beschreibung |
|----------|---------|--------------|
| `/api/rooms` | `POST` | Neuen Raum anlegen |
| `/api/rooms?code=XXXX` | `GET` | Prüfen, ob ein Raum existiert |
| `/ws` | WebSocket | Spielbeitritt, Buzzer, Antworten, State-Updates |

## Deployment

Das Projekt ist für einen **Single-Process-Deploy** ausgelegt (`Procfile`: `web: node server.js`). Der Port wird über die Umgebungsvariable `PORT` gesetzt (Standard: `8080`).

```bash
npm run build
npm start
```

## Lizenz

Privates Projekt — siehe Repository-Inhaber.
