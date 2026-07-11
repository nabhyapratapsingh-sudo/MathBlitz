const { generateQuestions } = require('./questions');

const activeRooms = new Map(); 
let matchmakingQueue = { easy: null, medium: null, hard: null };

function generateLobbyCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

function handleRoomLogic(io) {
    io.on('connection', (socket) => {

        // --- PRIVATE FRIEND ROOM LOBBIES ---
        socket.on('createOrJoinFriendLobby', ({ username, mode, targetCode }) => {
            let targetRoom = null;

            if (targetCode) {
                const fullId = `friend_${targetCode.toUpperCase()}`;
                if (activeRooms.has(fullId)) {
                    targetRoom = activeRooms.get(fullId);
                }
            }

            if (!targetRoom && !targetCode) {
                for (let [id, room] of activeRooms.entries()) {
                    if (id.startsWith("friend_") && room.players.length < 2 && !room.started) {
                        targetRoom = room;
                        break;
                    }
                }
            }

            if (!targetRoom) {
                const code = targetCode ? targetCode.toUpperCase() : generateLobbyCode();
                const roomId = `friend_${code}`;
                targetRoom = {
                    id: roomId,
                    displayId: code,
                    players: [],
                    questions: [],
                    started: false,
                    mode: mode
                };
                activeRooms.set(roomId, targetRoom);
            }

            if (targetRoom.players.length >= 2 && !targetRoom.players.some(p => p.id === socket.id)) {
                socket.emit("lobbyError", "Lobby is full!");
                return;
            }

            socket.currentRoomId = targetRoom.id;
            socket.username = username;

            // Check if player is already inside to avoid duplicating nameplates
            const existingPlayerIndex = targetRoom.players.findIndex(p => p.name === username);
            if (existingPlayerIndex === -1) {
                const isHost = targetRoom.players.length === 0;
                targetRoom.players.push({ id: socket.id, name: username, score: 0, isHost });
            } else {
                targetRoom.players[existingPlayerIndex].id = socket.id; // Update socket reference id
            }

            socket.join(targetRoom.id);

            io.to(targetRoom.id).emit("lobbyState", {
                roomId: targetRoom.displayId,
                players: targetRoom.players,
                mode: targetRoom.mode
            });
        });

        socket.on('startFriendMatch', () => {
            const room = activeRooms.get(socket.currentRoomId);
            if (room) {
                room.started = true;
                room.questions = generateQuestions(room.mode, 50);
                io.to(room.id).emit("friendMatchStarted", room);
            }
        });

        // FIXED: Explicit sync pipeline when transitioning directly to game.html
        socket.on('joinFriendRoomOnServer', ({ roomId, username }) => {
            socket.currentRoomId = roomId;
            socket.username = username;
            socket.join(roomId);

            const room = activeRooms.get(roomId);
            if (room) {
                const player = room.players.find(p => p.name === username);
                if (player) {
                    player.id = socket.id; // Re-bind socket reference context
                }
            }
        });

        // --- PUBLIC MATCHMAKING QUEUES ---
        socket.on('joinMatchmaking', ({ username, mode }) => {
            socket.username = username;
            if (matchmakingQueue[mode] && matchmakingQueue[mode].id !== socket.id) {
                const opponentSocket = matchmakingQueue[mode];
                const roomId = `match_${opponentSocket.id}_${socket.id}`;
                
                opponentSocket.leave(mode);
                opponentSocket.join(roomId);
                socket.join(roomId);
                
                socket.currentRoomId = roomId;
                opponentSocket.currentRoomId = roomId;
                
                const roomData = {
                    id: roomId,
                    players: [
                        { id: opponentSocket.id, name: opponentSocket.username, score: 0 },
                        { id: socket.id, name: username, score: 0 }
                    ],
                    questions: generateQuestions(mode, 50)
                };
                
                activeRooms.set(roomId, roomData);
                matchmakingQueue[mode] = null;
                io.to(roomId).emit('matchFound', roomData);
            } else {
                matchmakingQueue[mode] = socket;
            }
        });

        socket.on('updateScore', ({ roomId, currentScore }) => {
            const room = activeRooms.get(roomId);
            if (!room) return;

            const player = room.players.find(p => p.id === socket.id || p.name === socket.username);
            if (player) {
                player.score = currentScore;
                socket.to(roomId).emit('opponentScoreUpdated', { score: currentScore });
            }
        });

        socket.on('disconnect', () => {
            const room = activeRooms.get(socket.currentRoomId);
            if (room) {
                // Give players a 2-second timeout window before killing the room to handle routing refreshes gracefully
                setTimeout(() => {
                    const activeRoomCheck = activeRooms.get(socket.currentRoomId);
                    if (activeRoomCheck && activeRoomCheck.players.every(p => io.sockets.sockets.get(p.id) === undefined)) {
                        activeRooms.delete(socket.currentRoomId);
                    }
                }, 2000);
            }
            for (let mode in matchmakingQueue) {
                if (matchmakingQueue[mode] && matchmakingQueue[mode].id === socket.id) {
                    matchmakingQueue[mode] = null;
                }
            }
        });
    });
}

module.exports = { handleRoomLogic };