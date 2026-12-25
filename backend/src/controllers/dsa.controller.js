const prisma = require('../config/db');
const { AppError, asyncHandler, sendSuccess } = require('../utils/errors');
const {
  buildLiveDataStructures,
  getDsaOverview,
  linearSearchFoodByCode,
  linearSearchFoodByName,
  linearSearchOrderByNumber,
  bubbleSortFoodByPrice,
  insertionSortOrdersByAmount,
} = require('../services/dsaService');
const { emitOrderUpdated } = require('../sockets/socketHandler');

const overview = asyncHandler(async (req, res) => {
  const data = await getDsaOverview();
  sendSuccess(res, data, 'Live Data Structures & Algorithms state built from PostgreSQL.');
});

const bstSearch = asyncHandler(async (req, res) => {
  const orderNumber = parseInt(req.params.orderNumber, 10);
  if (Number.isNaN(orderNumber)) {
    throw new AppError('Order number must be an integer.', 400, 'INVALID_ORDER_NUMBER');
  }

  const { bst, allOrders } = await buildLiveDataStructures();
  const bstResult = bst.searchWithPath(orderNumber);
  const linearResult = linearSearchOrderByNumber(allOrders, orderNumber);

  sendSuccess(res, {
    queryOrderNumber: orderNumber,
    bst: {
      found: bstResult.found,
      comparisons: bstResult.comparisons,
      path: bstResult.path,
      order: bstResult.orderData
        ? {
            id: bstResult.orderData.id,
            orderNumber: bstResult.orderData.orderNumber,
            customerName: bstResult.orderData.customerName,
            totalAmount: Number(bstResult.orderData.totalAmount),
            status: bstResult.orderData.status,
            priority: bstResult.orderData.priority,
          }
        : null,
      complexity: 'O(log n) average, O(n) worst-case',
    },
    linearComparison: {
      found: Boolean(linearResult.found),
      comparisons: linearResult.comparisons,
      complexity: 'O(n) sequential scan',
    },
    totalIndexedOrders: allOrders.length,
  }, 'BST search comparison completed.');
});

const graphTraverse = asyncHandler(async (req, res) => {
  const start = req.query.start || 'Billing Desk';
  const mode = (req.query.mode || 'bfs').toLowerCase();

  const { graph } = await buildLiveDataStructures();
  const result = mode === 'dfs' ? graph.dfs(start) : graph.bfs(start);

  if (!result) {
    throw new AppError(`Counter/station '${start}' not found in canteen network.`, 404, 'STATION_NOT_FOUND');
  }

  sendSuccess(res, {
    algorithm: mode === 'dfs' ? 'Depth-First Search (DFS)' : 'Breadth-First Search (BFS)',
    complexity: 'Time: O(V + E), Space: O(V)',
    ...result,
    adjacencyList: graph.getAdjacencyList(),
  }, `${mode.toUpperCase()} traversal completed.`);
});

const graphShortestPath = asyncHandler(async (req, res) => {
  const { from = 'Billing Desk', to = 'Pickup & Delivery Counter' } = req.query;
  const { graph } = await buildLiveDataStructures();
  const path = graph.shortestPath(from, to);

  if (!path) {
    throw new AppError('No path found or invalid station names provided.', 404, 'PATH_NOT_FOUND');
  }

  sendSuccess(res, { from, to, hops: path.length - 1, path }, 'Shortest transit path computed via BFS.');
});

const runSearchSortDemo = asyncHandler(async (req, res) => {
  const { algo = 'bubble', q = '', order = 'asc' } = req.query;
  const ascending = order !== 'desc';

  if (algo === 'linear') {
    const items = await prisma.foodItem.findMany({
      include: { category: true, station: true },
      orderBy: { foodCode: 'asc' },
    });
    const formatted = items.map((i) => ({
      id: i.id,
      foodCode: i.foodCode,
      name: i.name,
      category: i.category.name,
      station: i.station.name,
      price: Number(i.price),
    }));

    const num = Number(q);
    if (q && !Number.isNaN(num) && Number.isInteger(num)) {
      const resCode = linearSearchFoodByCode(formatted, num);
      return sendSuccess(res, {
        algorithm: 'Linear Search (by Food Code)',
        input: { query: num, datasetSize: formatted.length },
        output: resCode.found ? [resCode.found] : [],
        comparisons: resCode.comparisons,
        timeComplexity: 'O(1) best, O(n) worst',
        spaceComplexity: 'O(1)',
      });
    }

    const resName = linearSearchFoodByName(formatted, q);
    return sendSuccess(res, {
      algorithm: 'Linear Search (by Name Keyword)',
      input: { query: q || '(all)', datasetSize: formatted.length },
      output: resName.matches,
      comparisons: resName.comparisons,
      timeComplexity: 'O(1) best, O(n) worst',
      spaceComplexity: 'O(1)',
    });
  }

  if (algo === 'insertion') {
    const orders = await prisma.order.findMany({ orderBy: { createdAt: 'asc' } });
    const formatted = orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      totalAmount: Number(o.totalAmount),
      status: o.status,
      orderType: o.orderType,
    }));
    const sorted = insertionSortOrdersByAmount(formatted, ascending);
    return sendSuccess(res, {
      algorithm: `Insertion Sort (Orders by Amount ${ascending ? 'Ascending' : 'Descending'})`,
      input: { datasetSize: formatted.length, direction: ascending ? 'asc' : 'desc' },
      output: sorted.sorted,
      metrics: sorted.metrics,
      timeComplexity: 'O(n) best, O(n²) average/worst',
      spaceComplexity: 'O(n) copy, O(1) auxiliary',
    });
  }

  // Default: bubble sort food items by price
  const items = await prisma.foodItem.findMany({
    include: { category: true, station: true },
    orderBy: { foodCode: 'asc' },
  });
  const formatted = items.map((i) => ({
    id: i.id,
    foodCode: i.foodCode,
    name: i.name,
    category: i.category.name,
    station: i.station.name,
    price: Number(i.price),
  }));
  const sorted = bubbleSortFoodByPrice(formatted, ascending);
  return sendSuccess(res, {
    algorithm: `Bubble Sort (Food Prices ${ascending ? 'Low -> High' : 'High -> Low'})`,
    input: { datasetSize: formatted.length, direction: ascending ? 'asc' : 'desc' },
    output: sorted.sorted,
    metrics: sorted.metrics,
    timeComplexity: 'O(n) best (with swapped flag), O(n²) average/worst',
    spaceComplexity: 'O(n) copy, O(1) auxiliary',
  });
});

/**
 * Safe LIFO Stack Undo endpoint (ADMIN only).
 * Enforces Phase 10 rule: Never reverse financial/paid transactions or completed/cancelled orders.
 */
const undoLastAction = asyncHandler(async (req, res) => {
  const { actionStack } = await buildLiveDataStructures();
  const topAction = actionStack.peek();

  if (!topAction) {
    throw new AppError('Undo Stack is empty. No recent reversible actions found.', 400, 'STACK_EMPTY');
  }

  const order = await prisma.order.findUnique({
    where: { id: topAction.orderId },
    include: { payment: true },
  });

  if (!order) {
    actionStack.pop();
    throw new AppError('Target order no longer exists.', 404, 'ORDER_NOT_FOUND');
  }

  // Financial & final-state safety guard
  if (order.payment?.status === 'PAID') {
    throw new AppError(
      `Undo blocked: Order #${order.orderNumber} has a PAID financial transaction. Financial records cannot be undone via stack pop.`,
      403,
      'FINANCIAL_UNDO_BLOCKED'
    );
  }

  if (order.status === 'COMPLETED' || order.status === 'CANCELLED') {
    throw new AppError(
      `Undo blocked: Order #${order.orderNumber} is already ${order.status}.`,
      403,
      'IRREVERSIBLE_ORDER_STATE'
    );
  }

  if (topAction.actionType !== 'STATUS_CHANGE' || !topAction.fromStatus) {
    throw new AppError(
      `Latest stack action (${topAction.actionType}) is an order creation record and cannot be silently popped without explicit cancellation.`,
      400,
      'UNDO_NOT_SUPPORTED_FOR_ACTION'
    );
  }

  const popped = actionStack.pop();

  const revertedOrder = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        status: popped.fromStatus,
        statusHistory: {
          create: {
            fromStatus: order.status,
            toStatus: popped.fromStatus,
            changedById: req.user.id,
            note: `LIFO Stack Undo executed by Admin (${req.user.email})`,
          },
        },
      },
      include: { items: true, payment: true, statusHistory: true },
    });

    await tx.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'STACK_UNDO_EXECUTED',
        entityType: 'Order',
        entityId: order.id,
        details: {
          orderNumber: order.orderNumber,
          revertedFrom: order.status,
          revertedTo: popped.fromStatus,
        },
        ipAddress: req.ip,
      },
    });

    return updated;
  });

  emitOrderUpdated({
    ...revertedOrder,
    subtotal: Number(revertedOrder.subtotal),
    gstRate: Number(revertedOrder.gstRate),
    gstAmount: Number(revertedOrder.gstAmount),
    totalAmount: Number(revertedOrder.totalAmount),
  });

  sendSuccess(res, {
    undoneAction: popped,
    revertedOrderNumber: revertedOrder.orderNumber,
    newStatus: revertedOrder.status,
  }, `LIFO Stack Undo applied: Order #${revertedOrder.orderNumber} reverted to ${revertedOrder.status}.`);
});

module.exports = {
  overview,
  bstSearch,
  graphTraverse,
  graphShortestPath,
  runSearchSortDemo,
  undoLastAction,
};
