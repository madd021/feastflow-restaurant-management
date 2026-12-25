/**
 * Singly Linked List Implementation for Active Canteen Orders.
 * Preserves original structure/linked_list.py (OrderLinkedList) concepts.
 * Time Complexity: Append O(n), Search O(n), Delete O(n) find + O(1) pointer re-link.
 * Space Complexity: O(n)
 */

class OrderNode {
  constructor(order) {
    this.order = order;
    this.next = null;
  }
}

class OrderLinkedList {
  constructor() {
    this.head = null;
  }

  addOrder(order) {
    const newNode = new OrderNode(order);
    if (this.head === null) {
      this.head = newNode;
      return;
    }
    let current = this.head;
    while (current.next !== null) {
      current = current.next;
    }
    current.next = newNode;
  }

  searchOrder(orderNumber) {
    let current = this.head;
    let steps = 0;
    while (current !== null) {
      steps += 1;
      if (current.order.orderNumber === orderNumber || current.order.id === orderNumber) {
        return { found: current.order, steps };
      }
      current = current.next;
    }
    return { found: null, steps };
  }

  deleteOrder(orderNumber) {
    if (this.head === null) {
      return { deleted: false, message: 'Linked list is empty.' };
    }
    if (this.head.order.orderNumber === orderNumber || this.head.order.id === orderNumber) {
      this.head = this.head.next;
      return { deleted: true, message: `Order #${orderNumber} removed from head.` };
    }
    let current = this.head;
    while (current.next !== null) {
      if (current.next.order.orderNumber === orderNumber || current.next.order.id === orderNumber) {
        current.next = current.next.next;
        return { deleted: true, message: `Order #${orderNumber} unlinked cleanly.` };
      }
      current = current.next;
    }
    return { deleted: false, message: `Order #${orderNumber} not found.` };
  }

  updateStatus(orderNumber, newStatus) {
    const { found } = this.searchOrder(orderNumber);
    if (found) {
      found.status = newStatus;
      return true;
    }
    return false;
  }

  toArray() {
    const nodes = [];
    let current = this.head;
    let index = 0;
    while (current !== null) {
      nodes.push({
        index,
        orderNumber: current.order.orderNumber,
        id: current.order.id,
        customerName: current.order.customerName,
        totalAmount: Number(current.order.totalAmount),
        status: current.order.status,
        priority: current.order.priority,
        nextOrderNumber: current.next ? current.next.order.orderNumber : null,
      });
      current = current.next;
      index += 1;
    }
    return nodes;
  }

  count() {
    let cnt = 0;
    let current = this.head;
    while (current !== null) {
      cnt += 1;
      current = current.next;
    }
    return cnt;
  }
}

module.exports = { OrderNode, OrderLinkedList };
