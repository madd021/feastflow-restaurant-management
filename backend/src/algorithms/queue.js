/**
 * FIFO Queue Implementation for Regular Kitchen Order Processing.
 * Preserves original structure/queue.py (OrderQueue).
 * Time Complexity: enqueue O(1), dequeue O(n) via array shift, peek O(1).
 * Space Complexity: O(n)
 */

class OrderQueue {
  constructor() {
    this.queue = [];
  }

  enqueue(order) {
    this.queue.push(order);
  }

  dequeue() {
    if (this.queue.length === 0) {
      return null;
    }
    return this.queue.shift();
  }

  peek() {
    if (this.queue.length === 0) {
      return null;
    }
    return this.queue[0];
  }

  isEmpty() {
    return this.queue.length === 0;
  }

  size() {
    return this.queue.length;
  }

  toArray() {
    return this.queue.map((order, idx) => ({
      position: idx + 1,
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      totalAmount: Number(order.totalAmount),
      status: order.status,
      priority: order.priority,
      createdAt: order.createdAt,
    }));
  }
}

module.exports = { OrderQueue };
