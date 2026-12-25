/**
 * Priority Queue Implementation for VIP, Express, and Normal Orders.
 * Preserves original structure/priority_queue.py (OrderPriorityQueue).
 * Priority ranks: 1 = VIP / Urgent, 2 = Express, 3 = Normal.
 * Preserves strict FIFO arrival tie-breaking when priorities are equal.
 * Time Complexity: enqueue O(1), dequeue O(n) scan.
 * Space Complexity: O(n)
 */

const PRIORITY_LABELS = {
  1: 'VIP / Urgent',
  2: 'Express',
  3: 'Normal',
};

class OrderPriorityQueue {
  constructor() {
    this.queue = [];
  }

  enqueue(order, priority = 3) {
    this.queue.push({
      order,
      priority: Number(priority) || 3,
      sequence: this.queue.length,
    });
  }

  dequeue() {
    if (this.queue.length === 0) {
      return null;
    }
    let bestIndex = 0;
    for (let i = 1; i < this.queue.length; i += 1) {
      // Strictly '<' ensures earlier arrivals win ties (FIFO tie-breaking)
      if (this.queue[i].priority < this.queue[bestIndex].priority) {
        bestIndex = i;
      }
    }
    const [removed] = this.queue.splice(bestIndex, 1);
    return removed.order;
  }

  peek() {
    if (this.queue.length === 0) {
      return null;
    }
    let bestItem = this.queue[0];
    for (let i = 1; i < this.queue.length; i += 1) {
      if (this.queue[i].priority < bestItem.priority) {
        bestItem = this.queue[i];
      }
    }
    return bestItem.order;
  }

  isEmpty() {
    return this.queue.length === 0;
  }

  size() {
    return this.queue.length;
  }

  toSortedArray() {
    // Stable sort by priority rank ascending, then arrival sequence
    const sorted = [...this.queue].sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.sequence - b.sequence;
    });

    return sorted.map((item, idx) => ({
      rank: idx + 1,
      priority: item.priority,
      priorityLabel: PRIORITY_LABELS[item.priority] || `Priority ${item.priority}`,
      id: item.order.id,
      orderNumber: item.order.orderNumber,
      customerName: item.order.customerName,
      totalAmount: Number(item.order.totalAmount),
      status: item.order.status,
      createdAt: item.order.createdAt,
    }));
  }
}

module.exports = { OrderPriorityQueue, PRIORITY_LABELS };
