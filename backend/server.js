const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');
const routes = require('./src/routes');
const { errorHandler, notFound } = require('./src/middleware/error');
const registerSocket = require('./src/sockets');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const server = http.createServer(app);
const frontendApp = express();
const frontendServer = http.createServer(frontendApp);
const apiPort = Number(process.env.PORT || 5066);
const frontendPort = Number(process.env.FRONTEND_PORT || 3066);
const allowedOrigins = (process.env.CORS_ORIGIN || `http://localhost:${frontendPort}`)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const io = new Server(server, {
  cors: { origin: allowedOrigins.length ? allowedOrigins : '*', methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }
});

app.set('io', io);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : '*', credentials: true }));
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 600 }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

registerSocket(io);

const frontendRoot = path.join(__dirname, '..', 'frontend');
frontendApp.use(express.static(frontendRoot));
frontendApp.get('*', (req, res) => res.sendFile(path.join(frontendRoot, 'index.html')));

server.listen(apiPort, () => console.log(`SkillSwap API running on http://localhost:${apiPort}/api`));
frontendServer.listen(frontendPort, () => console.log(`SkillSwap frontend running on http://localhost:${frontendPort}`));
