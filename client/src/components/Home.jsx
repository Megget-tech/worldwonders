import { useState } from 'react';
import './Home.css';

export function Home({ socket, onRoomJoined }) {
  const [playerName, setPlayerName] = useState('');
  const [roomId, setRoomId] = useState('');
  const [rounds, setRounds] = useState(5);
  const [mode, setMode] = useState('menu'); // menu, create, join

  const handleCreateRoom = (e) => {
    e.preventDefault();
    if (!playerName.trim()) {
      alert('Ange ditt namn!');
      return;
    }

    socket.emit('create_room', {
      playerName,
      settings: {
        rounds: parseInt(rounds),
        timeLimit: 120
      }
    });

    socket.once('room_created', (data) => {
      onRoomJoined(data.roomId, playerName);
    });
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    if (!playerName.trim()) {
      alert('Ange ditt namn!');
      return;
    }
    if (!roomId.trim()) {
      alert('Ange rumskod!');
      return;
    }

    socket.emit('join_room', {
      playerName,
      roomId: roomId.toUpperCase()
    });

    socket.once('player_joined', () => {
      onRoomJoined(roomId.toUpperCase(), playerName);
    });

    socket.once('error', (data) => {
      alert(data.message);
    });
  };

  if (mode === 'menu') {
    return (
      <div className="home">
        <div className="home-container">
          <h1>🌍 World Wonders</h1>
          <p className="tagline">Gissa världens underverk och placera dem på kartan!</p>

          <div className="menu-buttons">
            <button
              className="btn-large btn-create"
              onClick={() => setMode('create')}
            >
              Skapa nytt rum
            </button>
            <button
              className="btn-large btn-join"
              onClick={() => setMode('join')}
            >
              Gå med i rum
            </button>
          </div>

          <div className="game-info">
            <h3>Hur spelar man?</h3>
            <ul>
              <li>🖼️ Se en bild eller beskrivning av ett underverk</li>
              <li>🗺️ Placera din gissning på världskartan</li>
              <li>❓ Svara på bonusfrågor för extra poäng</li>
              <li>🎯 Närmare = mer poäng!</li>
              <li>💡 Använd livlinor om du behöver hjälp</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'create') {
    return (
      <div className="home">
        <div className="home-container">
          <h2>Skapa nytt rum</h2>

          <form onSubmit={handleCreateRoom} className="form">
            <div className="form-group">
              <label>Ditt namn</label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Skriv ditt namn"
                maxLength={20}
                required
              />
            </div>

            <div className="form-group">
              <label>Antal rundor</label>
              <select value={rounds} onChange={(e) => setRounds(e.target.value)}>
                <option value="5">5 rundor</option>
                <option value="10">10 rundor</option>
                <option value="15">15 rundor</option>
              </select>
            </div>

            <div className="form-buttons">
              <button type="submit" className="btn-primary">
                Skapa rum
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setMode('menu')}
              >
                Tillbaka
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (mode === 'join') {
    return (
      <div className="home">
        <div className="home-container">
          <h2>Gå med i rum</h2>

          <form onSubmit={handleJoinRoom} className="form">
            <div className="form-group">
              <label>Ditt namn</label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Skriv ditt namn"
                maxLength={20}
                required
              />
            </div>

            <div className="form-group">
              <label>Rumskod</label>
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                placeholder="Skriv rumskoden"
                maxLength={10}
                required
              />
            </div>

            <div className="form-buttons">
              <button type="submit" className="btn-primary">
                Gå med
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setMode('menu')}
              >
                Tillbaka
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return null;
}
