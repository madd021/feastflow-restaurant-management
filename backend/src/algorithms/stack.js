/**
 * LIFO Stack Implementation for Reversible Order Actions (Undo History).
 * Preserves original structure/stack.py (OrderStack).
 * Time Complexity: push O(1), pop O(1), peek O(1).
 * Space Complexity: O(n)
 */

class OrderStack {
  constructor(maxSize = 50) {
    this.stack = [];
    this.maxSize = maxSize;
  }

  push(action) {
    if (this.stack.length >= this.maxSize) {
      this.stack.shift();
    }
    this.stack.push({
      ...action,
      pushedAt: new Date().toISOString(),
    });
  }

  pop() {
    if (this.stack.length === 0) {
      return null;
    }
    return this.stack.pop();
  }

  peek() {
    if (this.stack.length === 0) {
      return null;
    }
    return this.stack[this.stack.length - 1];
  }

  isEmpty() {
    return this.stack.length === 0;
  }

  size() {
    return this.stack.length;
  }

  toArray() {
    // Top to bottom (LIFO display order)
    return [...this.stack].reverse().map((item, idx) => ({
      stackPosition: idx === 0 ? 'TOP' : idx + 1,
      ...item,
    }));
  }
}

module.exports = { OrderStack };
