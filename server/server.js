const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { handleRoomLogic } = require('./rooms');

const app = express();
const server = http.createServer(app);

// Configure CORS to accept local development origins alongside cloud traffic
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// CRUCIAL FOR DEPLOYMENT: Serves your frontend assets automatically
app.use(express.static(path.join(__dirname, '../client')));

// Explicitly serve index.html or menu.html at the root route domain url
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/menu.html'));
});

// Run our lobby and matchmaking synchronization engine
handleRoomLogic(io);

// Render sets process.env.PORT automatically. Fallback to 3000 locally.
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 MathBlitz engine running actively on port ${PORT}`);
});