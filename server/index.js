const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

// Load wonders from JSON
const wondersData = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'data', 'wonders.json'), 'utf-8')
);

// Game state
const rooms = new Map();

// Helper functions
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function calculateScore(distance) {
  // Exponential scoring: max 1000 points
  // Perfect (< 10km) = 1000 points
  // 100km = ~800 points
  // 500km = ~500 points
  // 1000km = ~250 points
  // 5000km+ = minimal points
  const maxScore = 1000;
  const score = Math.max(0, maxScore * Math.exp(-distance / 500));
  return Math.round(score);
}

function getRandomWonders(count, excludeIds = []) {
  const available = wondersData.wonders.filter(w => !excludeIds.includes(w.id));
  const shuffled = available.sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

function createRoom(roomId, settings) {
  const wonders = getRandomWonders(settings.rounds);
  return {
    id: roomId,
    players: new Map(),
    settings: {
      rounds: settings.rounds || 5,
      timeLimit: settings.timeLimit || 120
    },
    gameState: 'waiting', // waiting, playing, round_end, game_end
    currentRound: 0,
    wonders: wonders,
    roundStartTime: null,
    submissions: new Map(),
    scores: new Map()
  };
}

// Socket.io connection
io.on('connection', (socket) => {
  console.log('Player connected:', socket.id);

  socket.on('create_room', (data) => {
    const roomId = Math.random().toString(36).substring(7).toUpperCase();
    const room = createRoom(roomId, data.settings);

    // Add player to room
    room.players.set(socket.id, {
      id: socket.id,
      name: data.playerName,
      lifelines: {
        showContinent: true,
        fiftyFifty: true
      }
    });

    room.scores.set(socket.id, 0);
    rooms.set(roomId, room);
    socket.join(roomId);

    socket.emit('room_created', {
      roomId: roomId,
      room: getRoomData(room)
    });

    console.log(`Room ${roomId} created by ${data.playerName}`);
  });

  socket.on('join_room', (data) => {
    const room = rooms.get(data.roomId);

    if (!room) {
      socket.emit('error', { message: 'Room not found' });
      return;
    }

    if (room.gameState !== 'waiting') {
      socket.emit('error', { message: 'Game already in progress' });
      return;
    }

    room.players.set(socket.id, {
      id: socket.id,
      name: data.playerName,
      lifelines: {
        showContinent: true,
        fiftyFifty: true
      }
    });

    room.scores.set(socket.id, 0);
    socket.join(data.roomId);

    io.to(data.roomId).emit('player_joined', {
      player: room.players.get(socket.id),
      room: getRoomData(room)
    });

    console.log(`${data.playerName} joined room ${data.roomId}`);
  });

  socket.on('start_game', (data) => {
    const room = rooms.get(data.roomId);

    if (!room) {
      socket.emit('error', { message: 'Room not found' });
      return;
    }

    if (room.players.size < 1) {
      socket.emit('error', { message: 'Need at least 1 player to start' });
      return;
    }

    startRound(room);
    console.log(`Game started in room ${data.roomId}`);
  });

  socket.on('submit_guess', (data) => {
    const room = rooms.get(data.roomId);

    if (!room || room.gameState !== 'playing') {
      return;
    }

    const currentWonder = room.wonders[room.currentRound];
    const distance = calculateDistance(
      data.lat,
      data.lng,
      currentWonder.lat,
      currentWonder.lng
    );

    const locationScore = calculateScore(distance);
    let questionScore = 0;

    // Calculate question score if answered
    if (data.questionAnswer !== undefined) {
      const question = currentWonder.questions[data.questionIndex];
      if (question && data.questionAnswer === question.correct) {
        questionScore = 200; // Bonus points for correct answer
      }
    }

    const totalScore = locationScore + questionScore;

    room.submissions.set(socket.id, {
      playerId: socket.id,
      lat: data.lat,
      lng: data.lng,
      distance: distance,
      locationScore: locationScore,
      questionScore: questionScore,
      totalScore: totalScore,
      questionAnswer: data.questionAnswer
    });

    // Update total score
    const currentScore = room.scores.get(socket.id) || 0;
    room.scores.set(socket.id, currentScore + totalScore);

    // Check if all players have submitted
    if (room.submissions.size === room.players.size) {
      endRound(room);
    } else {
      // Notify others that this player has submitted
      io.to(data.roomId).emit('player_submitted', {
        playerId: socket.id,
        waitingFor: getWaitingPlayers(room)
      });
    }
  });

  socket.on('use_lifeline', (data) => {
    const room = rooms.get(data.roomId);

    if (!room) {
      return;
    }

    const player = room.players.get(socket.id);

    if (!player || !player.lifelines[data.lifeline]) {
      socket.emit('error', { message: 'Lifeline not available' });
      return;
    }

    player.lifelines[data.lifeline] = false;

    const currentWonder = room.wonders[room.currentRound];
    let lifelineData = {};

    if (data.lifeline === 'showContinent') {
      lifelineData = {
        continent: currentWonder.continent
      };
    } else if (data.lifeline === 'fiftyFifty') {
      // Return a hint that reduces the visible map area
      lifelineData = {
        hint: `Ligger i ${currentWonder.country}`,
        zoomArea: {
          lat: currentWonder.lat,
          lng: currentWonder.lng,
          zoom: 5 // Zoom level to show approximate area
        }
      };
    }

    socket.emit('lifeline_used', {
      lifeline: data.lifeline,
      data: lifelineData
    });
  });

  socket.on('next_round', (data) => {
    const room = rooms.get(data.roomId);

    if (!room) {
      return;
    }

    if (room.currentRound >= room.settings.rounds - 1) {
      endGame(room);
    } else {
      startRound(room);
    }
  });

  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);

    // Remove player from all rooms
    rooms.forEach((room, roomId) => {
      if (room.players.has(socket.id)) {
        room.players.delete(socket.id);
        room.scores.delete(socket.id);
        room.submissions.delete(socket.id);

        if (room.players.size === 0) {
          rooms.delete(roomId);
          console.log(`Room ${roomId} deleted (empty)`);
        } else {
          io.to(roomId).emit('player_left', {
            playerId: socket.id,
            room: getRoomData(room)
          });

          // If all remaining players have submitted, end round
          if (room.gameState === 'playing' && room.submissions.size === room.players.size) {
            endRound(room);
          }
        }
      }
    });
  });
});

function startRound(room) {
  room.currentRound = room.gameState === 'waiting' ? 0 : room.currentRound + 1;
  room.gameState = 'playing';
  room.submissions.clear();
  room.roundStartTime = Date.now();

  const currentWonder = room.wonders[room.currentRound];

  // Pick one random question for this round
  const questionIndex = Math.floor(Math.random() * currentWonder.questions.length);

  // Store questionIndex in room so we can show it in results
  room.currentQuestionIndex = questionIndex;

  io.to(room.id).emit('round_start', {
    round: room.currentRound + 1,
    totalRounds: room.settings.rounds,
    wonder: {
      id: currentWonder.id,
      description: currentWonder.description,
      image: currentWonder.image,
      question: currentWonder.questions[questionIndex],
      questionIndex: questionIndex
    },
    timeLimit: room.settings.timeLimit
  });

  // Auto-end round after time limit
  setTimeout(() => {
    if (room.gameState === 'playing' && room.currentRound === room.currentRound) {
      endRound(room);
    }
  }, room.settings.timeLimit * 1000);
}

function endRound(room) {
  room.gameState = 'round_end';

  const currentWonder = room.wonders[room.currentRound];
  const submissions = Array.from(room.submissions.values());

  // Add player names to submissions
  const submissionsWithNames = submissions.map(sub => ({
    ...sub,
    playerName: room.players.get(sub.playerId)?.name || 'Unknown'
  }));

  // Get the question that was asked this round
  const askedQuestion = currentWonder.questions[room.currentQuestionIndex];

  io.to(room.id).emit('round_end', {
    wonder: {
      name: currentWonder.name,
      nameEn: currentWonder.nameEn,
      lat: currentWonder.lat,
      lng: currentWonder.lng,
      continent: currentWonder.continent,
      country: currentWonder.country,
      image: currentWonder.image,
      question: askedQuestion,
      questionIndex: room.currentQuestionIndex
    },
    submissions: submissionsWithNames,
    scores: Array.from(room.scores.entries()).map(([playerId, score]) => ({
      playerId,
      playerName: room.players.get(playerId)?.name || 'Unknown',
      score
    })).sort((a, b) => b.score - a.score)
  });
}

function endGame(room) {
  room.gameState = 'game_end';

  const finalScores = Array.from(room.scores.entries())
    .map(([playerId, score]) => ({
      playerId,
      playerName: room.players.get(playerId)?.name || 'Unknown',
      score
    }))
    .sort((a, b) => b.score - a.score);

  io.to(room.id).emit('game_end', {
    finalScores
  });
}

function getWaitingPlayers(room) {
  const submitted = Array.from(room.submissions.keys());
  return Array.from(room.players.values())
    .filter(p => !submitted.includes(p.id))
    .map(p => p.name);
}

function getRoomData(room) {
  return {
    id: room.id,
    players: Array.from(room.players.values()),
    gameState: room.gameState,
    currentRound: room.currentRound,
    settings: room.settings,
    scores: Array.from(room.scores.entries()).map(([playerId, score]) => ({
      playerId,
      playerName: room.players.get(playerId)?.name || 'Unknown',
      score
    }))
  };
}

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', rooms: rooms.size });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
