const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load configurations
dotenv.config();

const app = express();
const server = http.createServer(app);

// Setup Socket.IO with CORS
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'DELETE'],
    credentials: true
  }
});

// Configure Middlewares
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Inject socket.io instance into req
app.use((req, res, next) => {
  req.io = io;
  next;
  return next();
});

// Port configuration
const PORT = process.env.PORT || 5000;

// Setup MongoDB connection
const dbUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/queue-cure';
global.useMockDb = false;

console.log('Connecting to database...');
mongoose.connect(dbUri, {
  serverSelectionTimeoutMS: 3000 // wait 3 seconds before timing out
})
.then(() => {
  console.log('✅ Connected to MongoDB successfully.');
})
.catch((err) => {
  console.warn('❌ MongoDB connection failed:', err.message);
  console.warn('⚠️ Falling back to persistent JSON-file mock database. Easy configuration for offline hackathon testing!');
  global.useMockDb = true;
});

// Import routers
const queueRouter = require('./routes/queue');
const settingsRouter = require('./routes/settings');

// Mount routes
app.use('/api/queue', queueRouter);
app.use('/api/settings', settingsRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    mode: global.useMockDb ? 'Mock Database (JSON-file)' : 'Production MongoDB',
    timestamp: new Date()
  });
});

// Socket.IO event mapping
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Start Server
server.listen(PORT, () => {
  console.log(`🚀 Queue Cure server running on http://localhost:${PORT}`);
});
