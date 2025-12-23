import { useState } from 'react';
import { useSocket } from './hooks/useSocket';
import { Home } from './components/Home';
import { GameRoom } from './components/GameRoom';
import './App.css';

function App() {
  const { socket, connected } = useSocket();
  const [currentRoom, setCurrentRoom] = useState(null);
  const [playerName, setPlayerName] = useState('');

  const handleRoomJoined = (roomId, name) => {
    setCurrentRoom(roomId);
    setPlayerName(name);
  };

  const handleLeaveRoom = () => {
    setCurrentRoom(null);
    setPlayerName('');
    // Refresh page to reset state
    window.location.reload();
  };

  if (!connected) {
    return (
      <div className="loading">
        <h2>Ansluter till server...</h2>
        <p>Se till att servern körs på port 3001</p>
      </div>
    );
  }

  if (!currentRoom) {
    return <Home socket={socket} onRoomJoined={handleRoomJoined} />;
  }

  return (
    <GameRoom
      socket={socket}
      roomId={currentRoom}
      playerName={playerName}
      onLeave={handleLeaveRoom}
    />
  );
}

export default App;
