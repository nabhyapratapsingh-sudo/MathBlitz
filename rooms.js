// server/rooms.js

function handleRoomLogic(io) {
    const rooms = {}; // Tracks active lobbies: { roomId: { players: {}, gameState: {} } }

    io.on('connection', (socket) => {
        console.log(`🔌 Player connected: ${socket.id}`);

        // 1. HANDLER FOR JOINING / CREATING A ROOM
        socket.on('joinRoom', ({ roomId, nickname }) => {
            socket.join(roomId);

            if (!rooms[roomId]) {
                rooms[roomId] = {
                    players: {},
                    gameOver: false 
                };
            }

            rooms[roomId].players[socket.id] = {
                id: socket.id,
                nickname: nickname,
                score: 0
            };

            io.to(roomId).emit('roomUpdate', rooms[roomId].players);
        });

        // 2. HANDLER FOR GAME START
        socket.on('startGame', (roomId) => {
            if (rooms[roomId]) {
                rooms[roomId].gameOver = false;
                io.to(roomId).emit('gameStarted');
            }
        });

        // 3. SERVER-SIDE SCORE & WIN CHECK ENGINE
        socket.on('submitAnswer', ({ roomId, isCorrect }) => {
            const room = rooms[roomId];
            
            if (!room || room.gameOver) return;

            const player = room.players[socket.id];
            if (!player) return;

            if (isCorrect) {
                player.score += 10; // Gives 10 points per correct answer
            }

            // Sync scores to everyone in the room instantly
            io.to(roomId).emit('scoreUpdate', room.players);

            // Win Condition Check
            if (player.score >= 100) {
                room.gameOver = true; // Block further scoring processing

                io.to(roomId).emit('matchOver', {
                    winnerId: player.id,
                    winnerName: player.nickname,
                    finalScores: room.players
                });
            }
        });

        // 4. CLEANUP ON DISCONNECT
        socket.on('disconnect', () => {
            console.log(`❌ Player disconnected: ${socket.id}`);
            Object.keys(rooms).forEach((roomId) => {
                if (rooms[roomId].players[socket.id]) {
                    delete rooms[roomId].players[socket.id];
                    io.to(roomId).emit('roomUpdate', rooms[roomId].players);
                    io.to(roomId).emit('opponentLeft');
                    
                    if (Object.keys(rooms[roomId].players).length === 0) {
                        delete rooms[roomId];
                    }
                }
            });
        });
    });
}

module.exports = { handleRoomLogic };