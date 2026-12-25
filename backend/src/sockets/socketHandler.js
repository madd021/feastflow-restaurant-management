const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('../config/env');

let ioInstance = null;

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: config.frontendUrl === '*' ? true : [config.frontendUrl, 'http://localhost:5173', 'http://localhost:4173'],
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  // Authenticate socket connection if token provided
  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, config.jwtSecret);
        socket.user = decoded;
      } catch {
        // Allow anonymous read-only tracking by order room if needed
      }
    }
    next();
  });

  ioInstance.on('connection', (socket) => {
    if (socket.user) {
      socket.join(`user:${socket.user.userId}`);
      if (socket.user.role) {
        socket.join(`role:${socket.user.role}`);
      }
    }

    socket.on('join:order', (orderId) => {
      if (orderId) {
        socket.join(`order:${orderId}`);
      }
    });

    socket.on('leave:order', (orderId) => {
      if (orderId) {
        socket.leave(`order:${orderId}`);
      }
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitOrderCreated(order) {
  if (!ioInstance) return;
  ioInstance.to('role:ADMIN').to('role:KITCHEN_STAFF').to('role:CASHIER').emit('order:created', order);
  if (order.customerId) {
    ioInstance.to(`user:${order.customerId}`).emit('order:created', order);
  }
}

function emitOrderUpdated(order) {
  if (!ioInstance) return;
  ioInstance
    .to('role:ADMIN')
    .to('role:KITCHEN_STAFF')
    .to('role:CASHIER')
    .to(`order:${order.id}`)
    .emit('order:updated', order);

  if (order.customerId) {
    ioInstance.to(`user:${order.customerId}`).emit('order:updated', order);
  }
}

function emitPaymentUpdated(paymentPayload) {
  if (!ioInstance) return;
  ioInstance
    .to('role:ADMIN')
    .to('role:CASHIER')
    .to(`order:${paymentPayload.orderId}`)
    .emit('payment:updated', paymentPayload);

  if (paymentPayload.customerId) {
    ioInstance.to(`user:${paymentPayload.customerId}`).emit('payment:updated', paymentPayload);
  }
}

function emitLowStockAlert(item) {
  if (!ioInstance || !item) return;
  ioInstance.to('role:ADMIN').to('role:KITCHEN_STAFF').emit('inventory:low_stock', item);
}

module.exports = {
  initSocket,
  getIO,
  emitOrderCreated,
  emitOrderUpdated,
  emitPaymentUpdated,
  emitLowStockAlert,
};
