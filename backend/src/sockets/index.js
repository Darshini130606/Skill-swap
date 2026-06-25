const jwt = require('jsonwebtoken');
const pool = require('../config/db');

module.exports = function registerSocket(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      socket.user = jwt.verify(token, process.env.JWT_SECRET || 'change-me');
      next();
    } catch (error) {
      next(new Error('Socket authentication failed'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);
    socket.broadcast.emit('presence:online', { userId });

    socket.on('chat:join', ({ exchangeId }) => socket.join(`exchange:${exchangeId}`));
    socket.on('chat:typing', ({ exchangeId, isTyping }) => socket.to(`exchange:${exchangeId}`).emit('chat:typing', { exchangeId, userId, isTyping }));
    socket.on('chat:message', async ({ exchangeId, receiverId, body }) => {
      const [result] = await pool.execute('INSERT INTO ss_messages (exchange_id,sender_id,receiver_id,body) VALUES (?,?,?,?)', [exchangeId, userId, receiverId, body]);
      const message = { id: result.insertId, exchange_id: exchangeId, sender_id: userId, receiver_id: receiverId, body, created_at: new Date() };
      io.to(`exchange:${exchangeId}`).to(`user:${receiverId}`).emit('chat:message', message);
      io.to(`user:${receiverId}`).emit('notification:new', { type: 'new_message', title: 'New message', body: 'You received a new message.' });
    });
    socket.on('chat:read', async ({ exchangeId }) => {
      await pool.execute('UPDATE ss_messages SET read_at=NOW() WHERE exchange_id=? AND receiver_id=? AND read_at IS NULL', [exchangeId, userId]);
      socket.to(`exchange:${exchangeId}`).emit('chat:read', { exchangeId, readerId: userId });
    });
    socket.on('disconnect', () => socket.broadcast.emit('presence:offline', { userId }));
  });
};
