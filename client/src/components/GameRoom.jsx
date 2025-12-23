import { useState, useEffect } from 'react';
import { WorldMap } from './WorldMap';
import './GameRoom.css';

export function GameRoom({ socket, roomId, playerName, onLeave }) {
  const [gameState, setGameState] = useState('waiting');
  const [players, setPlayers] = useState([]);
  const [currentRound, setCurrentRound] = useState(0);
  const [totalRounds, setTotalRounds] = useState(5);
  const [wonder, setWonder] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [timeLeft, setTimeLeft] = useState(120);
  const [submissions, setSubmissions] = useState([]);
  const [scores, setScores] = useState([]);
  const [waitingFor, setWaitingFor] = useState([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [lifelines, setLifelines] = useState({
    showContinent: true,
    fiftyFifty: true
  });
  const [continentHint, setContinentHint] = useState(null);
  const [zoomArea, setZoomArea] = useState(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('room_created', (data) => {
      setPlayers(data.room.players);
      setTotalRounds(data.room.settings.rounds);
    });

    socket.on('player_joined', (data) => {
      setPlayers(data.room.players);
    });

    socket.on('player_left', (data) => {
      setPlayers(data.room.players);
    });

    socket.on('round_start', (data) => {
      setGameState('playing');
      setCurrentRound(data.round);
      setTotalRounds(data.totalRounds);
      setWonder(data.wonder);
      setTimeLeft(data.timeLimit);
      setSelectedLocation(null);
      setSelectedAnswer(null);
      setHasSubmitted(false);
      setWaitingFor([]);
      setContinentHint(null);
      setZoomArea(null);
    });

    socket.on('player_submitted', (data) => {
      setWaitingFor(data.waitingFor);
    });

    socket.on('round_end', (data) => {
      setGameState('round_end');
      setWonder(prev => ({ ...prev, ...data.wonder }));
      setSubmissions(data.submissions);
      setScores(data.scores);
    });

    socket.on('game_end', (data) => {
      setGameState('game_end');
      setScores(data.finalScores);
    });

    socket.on('lifeline_used', (data) => {
      if (data.lifeline === 'showContinent') {
        setContinentHint(data.data.continent);
      } else if (data.lifeline === 'fiftyFifty') {
        setZoomArea(data.data.zoomArea);
        alert(data.data.hint);
      }
    });

    socket.on('error', (data) => {
      alert(data.message);
    });

    return () => {
      socket.off('room_created');
      socket.off('player_joined');
      socket.off('player_left');
      socket.off('round_start');
      socket.off('player_submitted');
      socket.off('round_end');
      socket.off('game_end');
      socket.off('lifeline_used');
      socket.off('error');
    };
  }, [socket]);

  // Timer countdown
  useEffect(() => {
    if (gameState !== 'playing' || hasSubmitted) return;

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState, hasSubmitted]);

  const handleStartGame = () => {
    socket.emit('start_game', { roomId });
  };

  const handleLocationSelect = (lat, lng) => {
    if (hasSubmitted) return;
    setSelectedLocation({ lat, lng });
  };

  const handleSubmit = () => {
    if (!selectedLocation) {
      alert('Välj en plats på kartan först!');
      return;
    }

    socket.emit('submit_guess', {
      roomId,
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
      questionAnswer: selectedAnswer,
      questionIndex: wonder.questionIndex
    });

    setHasSubmitted(true);
  };

  const handleNextRound = () => {
    socket.emit('next_round', { roomId });
  };

  const handleUseLifeline = (lifeline) => {
    if (!lifelines[lifeline]) {
      alert('Du har redan använt denna livlina!');
      return;
    }

    socket.emit('use_lifeline', { roomId, lifeline });
    setLifelines(prev => ({ ...prev, [lifeline]: false }));
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Waiting lobby
  if (gameState === 'waiting') {
    return (
      <div className="game-room">
        <div className="lobby">
          <h1>World Wonders</h1>
          <div className="room-code">
            <p>Rumskod:</p>
            <h2>{roomId}</h2>
          </div>

          <div className="players-list">
            <h3>Spelare ({players.length})</h3>
            {players.map(player => (
              <div key={player.id} className="player-item">
                {player.name}
              </div>
            ))}
          </div>

          <button onClick={handleStartGame} className="btn-primary">
            Starta spel
          </button>
          <button onClick={onLeave} className="btn-secondary">
            Lämna rum
          </button>
        </div>
      </div>
    );
  }

  // Playing
  if (gameState === 'playing') {
    return (
      <div className="game-room">
        <div className="game-header">
          <div className="round-info">
            Runda {currentRound} / {totalRounds}
          </div>
          <div className="timer" style={{ color: timeLeft < 30 ? '#ff4444' : '#333' }}>
            {formatTime(timeLeft)}
          </div>
          <div className="room-code-small">
            Rum: {roomId}
          </div>
        </div>

        <div className="game-content">
          <div className="wonder-info">
            <img src={wonder.image} alt="Wonder" className="wonder-image" />
            <p className="wonder-description">{wonder.description}</p>
            {continentHint && (
              <p className="continent-hint">Kontinent: {continentHint}</p>
            )}

            <div className="question-section">
              <h4>{wonder.question.question}</h4>
              <div className="answers">
                {wonder.question.answers.map((answer, index) => (
                  <button
                    key={index}
                    className={`answer-btn ${selectedAnswer === index ? 'selected' : ''}`}
                    onClick={() => setSelectedAnswer(index)}
                    disabled={hasSubmitted}
                  >
                    {answer}
                  </button>
                ))}
              </div>
            </div>

            <div className="lifelines">
              <button
                onClick={() => handleUseLifeline('showContinent')}
                disabled={!lifelines.showContinent || hasSubmitted}
                className="lifeline-btn"
              >
                🌍 Visa kontinent
              </button>
              <button
                onClick={() => handleUseLifeline('fiftyFifty')}
                disabled={!lifelines.fiftyFifty || hasSubmitted}
                className="lifeline-btn"
              >
                🎯 Zooma område
              </button>
            </div>

            {selectedLocation && !hasSubmitted && (
              <button onClick={handleSubmit} className="btn-primary submit-btn">
                Skicka gissning
              </button>
            )}

            {hasSubmitted && (
              <div className="waiting-message">
                <p>Väntar på andra spelare...</p>
                {waitingFor.length > 0 && (
                  <p className="waiting-list">{waitingFor.join(', ')}</p>
                )}
              </div>
            )}
          </div>

          <div className="map-container">
            <WorldMap
              onLocationSelect={handleLocationSelect}
              selectedLocation={selectedLocation}
              showResults={false}
              zoomArea={zoomArea}
            />
          </div>
        </div>
      </div>
    );
  }

  // Round end
  if (gameState === 'round_end') {
    return (
      <div className="game-room">
        <div className="results">
          <h2>Runda {currentRound} resultat</h2>
          <h3>{wonder.name} ({wonder.nameEn})</h3>
          <p>{wonder.country}, {wonder.continent}</p>

          <div className="game-content">
            <div className="scores-panel">
              <h4>Poängställning</h4>
              {scores.map((score, index) => (
                <div key={score.playerId} className="score-item">
                  <span className="rank">#{index + 1}</span>
                  <span className="player-name">{score.playerName}</span>
                  <span className="score">{score.score}</span>
                </div>
              ))}

              <h4 style={{ marginTop: '20px' }}>Denna runda</h4>
              {submissions.map((sub) => (
                <div key={sub.playerId} className="submission-item">
                  <div>{sub.playerName}</div>
                  <div className="submission-details">
                    <span>📍 {Math.round(sub.distance)} km</span>
                    <span>🎯 {sub.locationScore}p</span>
                    <span>❓ {sub.questionScore}p</span>
                    <span><b>{sub.totalScore}p</b></span>
                  </div>
                </div>
              ))}

              <div className="question-answer">
                <h4>Rätt svar på frågan:</h4>
                {wonder.question && (
                  <div>
                    <p><b>{wonder.question.question}</b></p>
                    <p style={{ color: '#22c55e' }}>✓ {wonder.question.answers[wonder.question.correct]}</p>
                  </div>
                )}
              </div>

              <button onClick={handleNextRound} className="btn-primary">
                {currentRound >= totalRounds ? 'Se slutresultat' : 'Nästa runda'}
              </button>
            </div>

            <div className="map-container">
              <WorldMap
                showResults={true}
                correctLocation={wonder}
                submissions={submissions}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Game end
  if (gameState === 'game_end') {
    return (
      <div className="game-room">
        <div className="final-results">
          <h1>Spelet är slut!</h1>
          <h2>Slutresultat</h2>

          <div className="final-scores">
            {scores.map((score, index) => (
              <div
                key={score.playerId}
                className={`final-score-item ${index === 0 ? 'winner' : ''}`}
              >
                <span className="rank">
                  {index === 0 ? '🏆' : `#${index + 1}`}
                </span>
                <span className="player-name">{score.playerName}</span>
                <span className="score">{score.score}</span>
              </div>
            ))}
          </div>

          <button onClick={onLeave} className="btn-primary">
            Tillbaka till start
          </button>
        </div>
      </div>
    );
  }

  return null;
}
