const { OrderLinkedList } = require('../src/algorithms/linkedList');
const { OrderQueue } = require('../src/algorithms/queue');
const { OrderPriorityQueue } = require('../src/algorithms/priorityQueue');
const { OrderStack } = require('../src/algorithms/stack');
const { BinarySearchTree } = require('../src/algorithms/binarySearchTree');
const { CanteenGraph } = require('../src/algorithms/graph');
const {
  linearSearchFoodByCode,
  linearSearchFoodByName,
  bubbleSortFoodByPrice,
  insertionSortOrdersByAmount,
} = require('../src/algorithms/searchSort');

describe('MCA Data Structures & Algorithms Verification', () => {
  test('Singly Linked List: append, search, pointer re-link delete, head delete', () => {
    const ll = new OrderLinkedList();
    expect(ll.count()).toBe(0);
    expect(ll.deleteOrder(501).deleted).toBe(false);

    ll.addOrder({ orderNumber: 501, customerName: 'A', totalAmount: 100, status: 'PENDING', priority: 3 });
    ll.addOrder({ orderNumber: 502, customerName: 'B', totalAmount: 200, status: 'PENDING', priority: 2 });
    ll.addOrder({ orderNumber: 503, customerName: 'C', totalAmount: 300, status: 'PENDING', priority: 1 });
    expect(ll.count()).toBe(3);

    expect(ll.searchOrder(502).found.customerName).toBe('B');
    expect(ll.deleteOrder(502).deleted).toBe(true);
    expect(ll.searchOrder(502).found).toBeNull();
    expect(ll.deleteOrder(501).deleted).toBe(true);
    expect(ll.count()).toBe(1);
    expect(ll.toArray()[0].orderNumber).toBe(503);
  });

  test('FIFO Queue: strict First-In First-Out kitchen processing & empty safety', () => {
    const q = new OrderQueue();
    expect(q.dequeue()).toBeNull();
    expect(q.peek()).toBeNull();

    q.enqueue({ orderNumber: 501, customerName: 'First' });
    q.enqueue({ orderNumber: 502, customerName: 'Second' });
    expect(q.peek().orderNumber).toBe(501);
    expect(q.dequeue().orderNumber).toBe(501);
    expect(q.dequeue().orderNumber).toBe(502);
    expect(q.isEmpty()).toBe(true);
  });

  test('Priority Queue: serves VIP (1) before Express (2) and Normal (3) with FIFO tie-breaking', () => {
    const pq = new OrderPriorityQueue();
    pq.enqueue({ orderNumber: 501, customerName: 'Normal' }, 3);
    pq.enqueue({ orderNumber: 502, customerName: 'Express' }, 2);
    pq.enqueue({ orderNumber: 503, customerName: 'VIP-1' }, 1);
    pq.enqueue({ orderNumber: 504, customerName: 'VIP-2' }, 1);

    expect(pq.dequeue().orderNumber).toBe(503);
    expect(pq.dequeue().orderNumber).toBe(504);
    expect(pq.dequeue().orderNumber).toBe(502);
    expect(pq.dequeue().orderNumber).toBe(501);
    expect(pq.dequeue()).toBeNull();
  });

  test('LIFO Stack: push, peek, pop undo actions & empty safety', () => {
    const st = new OrderStack();
    expect(st.pop()).toBeNull();
    st.push({ actionType: 'A1' });
    st.push({ actionType: 'A2' });
    expect(st.peek().actionType).toBe('A2');
    expect(st.pop().actionType).toBe('A2');
    expect(st.pop().actionType).toBe('A1');
    expect(st.isEmpty()).toBe(true);
  });

  test('Binary Search Tree: ordered inorder traversal and searchWithPath', () => {
    const bst = new BinarySearchTree();
    [503, 501, 505, 502, 504].forEach((n) => bst.insert(n, { orderNumber: n }));
    expect(bst.getInorderList()).toEqual([501, 502, 503, 504, 505]);

    const res = bst.searchWithPath(502);
    expect(res.found).toBe(true);
    expect(res.comparisons).toBe(3);
    expect(res.path.map((p) => p.orderNumber)).toEqual([503, 501, 502]);

    const missing = bst.searchWithPath(999);
    expect(missing.found).toBe(false);
  });

  test('Graph: adjacency list, BFS, DFS, and shortest path across counters', () => {
    const g = new CanteenGraph();
    g.addConnection('Billing Desk', 'Beverage Counter');
    g.addConnection('Billing Desk', 'Burger Station');
    g.addConnection('Burger Station', 'Pizza Station');
    g.addConnection('Pizza Station', 'Pickup & Delivery Counter');

    const bfs = g.bfs('Billing Desk');
    expect(bfs.traversalOrder[0]).toBe('Billing Desk');
    expect(bfs.traversalOrder).toHaveLength(5);

    const dfs = g.dfs('Billing Desk');
    expect(dfs.traversalOrder[0]).toBe('Billing Desk');
    expect(dfs.traversalOrder).toHaveLength(5);

    expect(g.shortestPath('Billing Desk', 'Pickup & Delivery Counter')).toEqual([
      'Billing Desk',
      'Burger Station',
      'Pizza Station',
      'Pickup & Delivery Counter',
    ]);
  });

  test('Linear Search, Bubble Sort, and Insertion Sort', () => {
    const foods = [
      { foodCode: 101, name: 'Veg Cheese Burger', price: 80 },
      { foodCode: 102, name: 'Paneer Tikka Pizza', price: 180 },
      { foodCode: 103, name: 'Cold Coffee', price: 65 },
    ];

    expect(linearSearchFoodByCode(foods, 102).found.name).toBe('Paneer Tikka Pizza');
    expect(linearSearchFoodByCode(foods, 999).found).toBeNull();
    expect(linearSearchFoodByName(foods, 'coffee').matches).toHaveLength(1);

    const bubble = bubbleSortFoodByPrice(foods, true);
    expect(bubble.sorted.map((f) => f.price)).toEqual([65, 80, 180]);

    const orders = [
      { orderNumber: 501, totalAmount: 250 },
      { orderNumber: 502, totalAmount: 120 },
      { orderNumber: 503, totalAmount: 190 },
    ];
    const insertion = insertionSortOrdersByAmount(orders, true);
    expect(insertion.sorted.map((o) => o.totalAmount)).toEqual([120, 190, 250]);
  });
});
