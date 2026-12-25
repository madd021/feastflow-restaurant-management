const prisma = require('../config/db');
const { OrderLinkedList } = require('../algorithms/linkedList');
const { OrderQueue } = require('../algorithms/queue');
const { OrderPriorityQueue } = require('../algorithms/priorityQueue');
const { OrderStack } = require('../algorithms/stack');
const { BinarySearchTree } = require('../algorithms/binarySearchTree');
const { CanteenGraph } = require('../algorithms/graph');
const {
  linearSearchFoodByCode,
  linearSearchFoodByName,
  linearSearchOrderByNumber,
  bubbleSortFoodByPrice,
  insertionSortOrdersByAmount,
} = require('../algorithms/searchSort');

/**
 * In-memory Undo Stack backed by PostgreSQL AuditLog verification.
 * Stores recent reversible non-financial actions (such as status step transitions)
 * so Admin can demonstrate LIFO Stack behavior safely with full audit logging.
 */
const actionStack = new OrderStack(30);

function pushReversibleAction(action) {
  actionStack.push(action);
}

async function buildLiveDataStructures() {
  const [activeOrders, allOrders, stations, connections] = await Promise.all([
    prisma.order.findMany({
      where: { status: { in: ['PENDING', 'PREPARING', 'READY'] } },
      orderBy: { createdAt: 'asc' },
      include: { items: true, payment: true },
    }),
    prisma.order.findMany({
      orderBy: { orderNumber: 'asc' },
      include: { items: true, payment: true },
    }),
    prisma.preparationStation.findMany({ orderBy: { code: 'asc' } }),
    prisma.stationConnection.findMany({
      include: { fromStation: true, toStation: true },
    }),
  ]);

  // 1. Singly Linked List for Active Orders
  const linkedList = new OrderLinkedList();
  for (const ord of activeOrders) {
    linkedList.addOrder(ord);
  }

  // 2. FIFO Queue for Regular Kitchen Processing (PENDING & PREPARING)
  const fifoQueue = new OrderQueue();
  for (const ord of activeOrders) {
    if (ord.status === 'PENDING' || ord.status === 'PREPARING') {
      fifoQueue.enqueue(ord);
    }
  }

  // 3. Priority Queue for VIP / Express / Normal Order Processing
  const priorityQueue = new OrderPriorityQueue();
  for (const ord of activeOrders) {
    if (ord.status === 'PENDING' || ord.status === 'PREPARING') {
      priorityQueue.enqueue(ord, ord.priority);
    }
  }

  // 4. Binary Search Tree for Order Number Indexing
  const bst = new BinarySearchTree();
  // Balanced insertion preserves O(log n) tree height for interactive visualization
  bst.insertBalanced(allOrders);

  // 5. Graph for Preparation Station & Counter Network
  const graph = new CanteenGraph();
  for (const stn of stations) {
    graph.addCounter(stn.name);
  }
  for (const edge of connections) {
    graph.addConnection(edge.fromStation.name, edge.toStation.name);
  }

  // 6. Seed stack display with latest reversible audit actions if stack is cold after restart
  if (actionStack.isEmpty()) {
    const recentHistories = await prisma.orderStatusHistory.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: { order: { include: { payment: true } } },
    });
    for (const h of [...recentHistories].reverse()) {
      if (h.fromStatus && h.order && h.order.status !== 'COMPLETED' && h.order.status !== 'CANCELLED') {
        actionStack.push({
          actionType: 'STATUS_CHANGE',
          orderId: h.orderId,
          orderNumber: h.order.orderNumber,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          isFinancial: h.order.payment?.status === 'PAID',
          description: `Order #${h.order.orderNumber} changed ${h.fromStatus} -> ${h.toStatus}`,
        });
      }
    }
  }

  return {
    linkedList,
    fifoQueue,
    priorityQueue,
    bst,
    graph,
    actionStack,
    activeOrders,
    allOrders,
    stations,
  };
}

async function getDsaOverview() {
  const {
    linkedList,
    fifoQueue,
    priorityQueue,
    bst,
    graph,
    actionStack: stack,
    allOrders,
  } = await buildLiveDataStructures();

  const foodItems = await prisma.foodItem.findMany({
    include: { category: true, station: true },
    orderBy: { foodCode: 'asc' },
  });

  const bubblePriceAsc = bubbleSortFoodByPrice(foodItems, true);
  const insertionOrdersDesc = insertionSortOrdersByAmount(allOrders, false);

  return {
    linkedList: {
      name: 'Singly Linked List (OrderLinkedList)',
      purpose: 'Maintains a dynamic chain of active food court orders with O(1) pointer re-linking on cancellation.',
      timeComplexity: { append: 'O(n)', search: 'O(n)', delete: 'O(n) locate + O(1) unlink' },
      spaceComplexity: 'O(n)',
      count: linkedList.count(),
      nodes: linkedList.toArray(),
    },
    fifoQueue: {
      name: 'FIFO Kitchen Queue (OrderQueue)',
      purpose: 'Processes incoming kitchen orders strictly in First-In, First-Out arrival sequence.',
      timeComplexity: { enqueue: 'O(1)', dequeue: 'O(n)', peek: 'O(1)' },
      spaceComplexity: 'O(n)',
      size: fifoQueue.size(),
      nextOrder: fifoQueue.peek() ? { orderNumber: fifoQueue.peek().orderNumber, customerName: fifoQueue.peek().customerName } : null,
      items: fifoQueue.toArray(),
    },
    priorityQueue: {
      name: 'Priority Queue (OrderPriorityQueue)',
      purpose: 'Prioritizes VIP (1) and Express (2) orders over Normal (3) with FIFO tie-breaking for equal ranks.',
      timeComplexity: { enqueue: 'O(1)', dequeue: 'O(n)', peek: 'O(n)' },
      spaceComplexity: 'O(n)',
      size: priorityQueue.size(),
      items: priorityQueue.toSortedArray(),
    },
    stack: {
      name: 'LIFO Action Stack (OrderStack)',
      purpose: 'Records recent reversible operational actions for safe LIFO undo with financial guards & audit logs.',
      timeComplexity: { push: 'O(1)', pop: 'O(1)', peek: 'O(1)' },
      spaceComplexity: 'O(n)',
      size: stack.size(),
      items: stack.toArray(),
    },
    bst: {
      name: 'Binary Search Tree (BinarySearchTree)',
      purpose: 'Indexes order numbers hierarchically for O(log n) lookup and sorted inorder traversal.',
      timeComplexity: { search: 'O(log n) avg / O(n) worst', insert: 'O(log n) avg', inorder: 'O(n)' },
      spaceComplexity: 'O(n)',
      height: bst.getHeight(),
      inorderKeys: bst.getInorderList(),
      tree: bst.toTreeJSON(),
    },
    graph: {
      name: 'Food Counter Network Graph (CanteenGraph)',
      purpose: 'Models interconnected preparation counters and billing/pickup desks using an adjacency list.',
      timeComplexity: { bfs: 'O(V + E)', dfs: 'O(V + E)' },
      spaceComplexity: 'O(V + E)',
      adjacencyList: graph.getAdjacencyList(),
      defaultBfs: graph.bfs('Billing Desk'),
      defaultDfs: graph.dfs('Billing Desk'),
    },
    algorithmsSummary: {
      bubbleSortSample: {
        algorithm: 'Bubble Sort (Food Prices Ascending)',
        metrics: bubblePriceAsc.metrics,
        topItems: bubblePriceAsc.sorted.slice(0, 5).map((f) => ({ foodCode: f.foodCode, name: f.name, price: f.price })),
      },
      insertionSortSample: {
        algorithm: 'Insertion Sort (Orders by Total Amount Descending)',
        metrics: insertionOrdersDesc.metrics,
        topOrders: insertionOrdersDesc.sorted.slice(0, 5).map((o) => ({ orderNumber: o.orderNumber, customerName: o.customerName, totalAmount: o.totalAmount })),
      },
    },
  };
}

module.exports = {
  pushReversibleAction,
  buildLiveDataStructures,
  getDsaOverview,
  linearSearchFoodByCode,
  linearSearchFoodByName,
  linearSearchOrderByNumber,
  bubbleSortFoodByPrice,
  insertionSortOrdersByAmount,
};
