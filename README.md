# 🌍 World Wonders - Multiplayer Geography Game

Ett multiplayer-spel där spelare gissar var världens underverk finns och placerar dem på en världskarta. Ju närmare rätt svar, desto mer poäng!

## Funktioner

- **Real-time Multiplayer**: Spela med vänner i samma rum via Socket.io
- **Interaktiv Världskarta**: Klicka på kartan för att placera din gissning
- **15 Världsunderverk**: Från Eiffeltornet till Taj Mahal
- **Bonusfrågor**: Svara rätt för extra poäng
- **Livlinor**: Använd hjälpmedel som "Visa kontinent" eller "Zooma område"
- **Exponentiell Poängsättning**: Närmare gissningar ger betydligt mer poäng
- **Anpassningsbara Rundor**: Välj mellan 5, 10 eller 15 rundor

## Spelregler

1. **Skapa eller Gå med i rum**: En spelare skapar ett rum och delar rumskoden
2. **Gissa Platsen**: Se en bild/beskrivning och placera ditt svar på kartan
3. **Svara på Frågan**: Få bonuspoäng genom att svara rätt på frågan
4. **Poängsättning**:
   - Platspoäng: Max 1000p för perfekt placering (exponentiell minskning med avstånd)
   - Frågepoäng: 200p för rätt svar
5. **Livlinor** (en gång per spel):
   - 🌍 Visa kontinent
   - 🎯 Zooma område (visar ungefärligt område)

## Installation och Körning

### Förutsättningar
- Node.js (v16 eller senare)
- npm

### Steg 1: Starta Backend-servern

```bash
cd server
npm install
npm start
```

Servern körs nu på `http://localhost:3001`

### Steg 2: Starta Frontend (i nytt terminalfönster)

```bash
cd client
npm install
npm run dev
```

Klienten körs nu på `http://localhost:5173`

### Steg 3: Spela!

1. Öppna `http://localhost:5173` i din webbläsare
2. Skapa ett nytt rum eller gå med i ett befintligt
3. Vänta på att andra spelare ska ansluta (eller spela själv)
4. Tryck "Starta spel" och börja gissa!

## Projektstruktur

```
worldwonders/
├── server/
│   ├── data/
│   │   └── wonders.json          # Databas med 15 världsunderverk
│   ├── index.js                  # Express + Socket.io server
│   └── package.json
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Home.jsx          # Startsida (skapa/gå med)
│   │   │   ├── Home.css
│   │   │   ├── GameRoom.jsx      # Huvudsaklig spelkomponent
│   │   │   ├── GameRoom.css
│   │   │   └── WorldMap.jsx      # Leaflet-kartkomponent
│   │   ├── hooks/
│   │   │   └── useSocket.js      # Socket.io hook
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   └── package.json
└── README.md
```

## Teknisk Stack

### Backend
- **Node.js + Express**: Web server
- **Socket.io**: Real-time kommunikation
- **CORS**: Cross-origin support

### Frontend
- **React + Vite**: Modern frontend-ramverk
- **Leaflet**: Open source kartbibliotek
- **Socket.io-client**: Real-time kommunikation

## Hur Poängsystemet Fungerar

### Platspoäng (Exponentiell)
```javascript
maxScore * exp(-distance / 500)
```

- < 10 km = ~1000 poäng (perfekt!)
- 100 km = ~800 poäng
- 500 km = ~500 poäng
- 1000 km = ~250 poäng
- 5000+ km = minimala poäng

### Frågepoäng
- Rätt svar = 200 poäng
- Fel svar = 0 poäng

## Multiplayer-funktionalitet

Spelet använder WebSockets (Socket.io) för real-time kommunikation:

- **Rum-system**: Spelare kan skapa rum med unika koder
- **Synkroniserad gameplay**: Alla spelare ser samma runda samtidigt
- **Vänteläge**: Spelet väntar tills alla har gissat
- **Live resultat**: Se alla spelares gissningar på kartan
- **Leaderboard**: Uppdateras efter varje runda

## Livlinor

### 🌍 Visa Kontinent
Visar vilket kontinent underverket finns på. Användbar för att begränsa sökområdet.

### 🎯 Zooma Område
Zoomar in kartan till ungefärligt område och visar vilket land underverket finns i. Mycket kraftfull livlina!

## Framtida Förbättringar

- [ ] Olika svårighetsgrader (Lätt: Kontinent, Medel: Land, Svår: Exakt plats)
- [ ] Fler underverk (50-100 stycken)
- [ ] Timer för varje runda
- [ ] Achievements och statistik
- [ ] Mobil-optimerad version
- [ ] Teman (Moderna byggnader, Naturliga underverk, etc.)
- [ ] Replay-system för att se tidigare rundor

## Licens

Detta är ett hobbyprojekt, fri att använda och modifiera!

## Upphovsman

Byggt med ❤️ och Claude Code
