// server/rooms.js

function handleRoomLogic(io) {
    const rooms = {}; // Tracks active lobbies

    io.on('connection', (socket) => {
        console.log(`🔌 Player connected: ${socket.id}`);

        // 1. HANDLER FOR JOINING / CREATING A ROOM
        socket.on('joinRoom', ({ roomId, nickname }) => {
            socket.join(roomId);

            if (!rooms[roomId]) {
                rooms[roomId] = {
                    players: {},
                    gameOver: false,
                    gameStarted: false,
                    timer: 60, // Match duration in seconds
                    timerInterval: null
                };
            }

            rooms[roomId].players[socket.id] = {
                id: socket.id,
                nickname: nickname,
                score: 0
            };

            io.to(roomId).emit('roomUpdate', rooms[roomId].players);
        });

        // 2. HANDLER FOR SYNCED GAME START
        socket.on('startGame', (roomId) => {
            const room = rooms[roomId];
            if (room && !room.gameStarted) {
                room.gameStarted = true;
                room.gameOver = false;
                room.timer = 60; // Reset timer to 60 seconds

                // Tell both devices to start playing at the exact same millisecond
                io.to(roomId).emit('gameStarted');

                // Start the master countdown loop on the server
                room.timerInterval = setInterval(() => {
                    if (!room) return;

                    room.timer--;
                    
                    // Broadcast the remaining time to both players
                    io.to(roomId).emit('timerUpdate', room.timer);

                    // When time runs out, stop the match
                    if (room.timer <= 0) {
                        clearInterval(room.timerInterval);
                        room.gameOver = true;

                        // Figure out who won based on final scores
                        const playersArray = Object.values(room.players);
                        let winnerId = 'tie';
                        let winnerName = 'Nobody';

                        if (playersArray.length === 2) {
                            if (playersArray[0].score > playersArray[1].score) {
                                winnerId = playersArray[0].id;
                                winnerName = playersArray[0].nickname;
                            } else if (playersArray[1].score > playersArray[0].score) {
                                winnerId = playersArray[1].id;
                                winnerName = playersArray[1].nickname;
                            }
                        } else if (playersArray.length === 1) {
                            // Single player mode / Train alone
                            winnerId = playersArray[0].id;
                            winnerName = playersArray[0].nickname;
                        }

                        io.to(roomId).emit('matchOver', {
                            winnerId: winnerId,
                            winnerName: winnerName,
                            finalScores: room.players
                        });
                    }
                }, 1000);
            }
        });

        // 3. SERVER-SIDE SCORE ENGINE (NO 100-POINT LIMIT)
        socket.on('submitAnswer', ({ roomId, isCorrect }) => {
            const room = rooms[roomId];
            
            if (!room || room.gameOver || !room.gameStarted) return;

            const player = room.players[socket.id];
            if (!player) return;

            if (isCorrect) {
                player.score += 10; // Add points continuously
            }

            // Sync score to everyone instantly
            io.to(roomId).emit('scoreUpdate', room.players);
        });

        // 4. CLEANUP ON DISCONNECT
        socket.on('disconnect', () => {
            console.log(`❌ Player disconnected: ${socket.id}`);
            Object.keys(rooms).forEach((roomId) => {
                const room = rooms[roomId];
                if (room && room.players[socket.id]) {
                    delete room.players[socket.id];
                    io.to(roomId).emit('roomUpdate', room.players);
                    io.to(roomId).emit('opponentLeft');
                    
                    if (Object.keys(room.players).length === 0) {
                        if (room.timerInterval) clearInterval(room.timerInterval);
                        delete rooms[roomId];
                    }
                }
            });
        });
    });
}

module.exports = { handleRoomLogic };