const prisma = require('../config/db');
const { AppError, asyncHandler, sendSuccess } = require('../utils/errors');
const { emitLowStockAlert } = require('../sockets/socketHandler');

function computeInventoryStatus(item) {
  const curr = Number(item.currentStock);
  const min = Number(item.minStock);
  const max = Math.max(Number(item.maxStock) || 100, 1);
  const pct = Math.min(100, Math.round((curr / max) * 100));

  let stockStatus = 'OPTIMAL';
  if (curr <= 0) stockStatus = 'OUT_OF_STOCK';
  else if (curr <= min) stockStatus = 'LOW_STOCK';

  let daysToExpiry = null;
  let expiryStatus = 'OK';
  if (item.expiryDate) {
    const diffMs = new Date(item.expiryDate).getTime() - Date.now();
    daysToExpiry = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
    if (daysToExpiry <= 0) expiryStatus = 'EXPIRED';
    else if (daysToExpiry <= 5) expiryStatus = 'EXPIRING_SOON';
  }

  return {
    ...item,
    currentStock: curr,
    minStock: min,
    maxStock: max,
    unitCost: Number(item.unitCost),
    stockValue: Number((curr * Number(item.unitCost)).toFixed(2)),
    fillPercentage: pct,
    stockStatus,
    daysToExpiry,
    expiryStatus,
  };
}

const getInventory = asyncHandler(async (req, res) => {
  const { category, search, status } = req.query;
  const where = { isActive: true };

  if (req.user?.organizationId) {
    where.OR = [{ organizationId: req.user.organizationId }, { organizationId: null }];
  }

  if (category && category !== 'ALL') {
    where.category = category;
  }

  if (search) {
    where.AND = [
      {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { sku: { contains: search, mode: 'insensitive' } },
          { supplierName: { contains: search, mode: 'insensitive' } },
        ],
      },
    ];
  }

  const [items, recentMovements] = await Promise.all([
    prisma.inventoryItem.findMany({
      where,
      orderBy: [{ currentStock: 'asc' }, { name: 'asc' }],
    }),
    prisma.inventoryMovement.findMany({
      take: 25,
      orderBy: { createdAt: 'desc' },
      include: {
        inventoryItem: { select: { name: true, sku: true, unit: true } },
        performedBy: { select: { name: true, role: { select: { name: true } } } },
      },
    }),
  ]);

  let formatted = items.map(computeInventoryStatus);
  if (status === 'LOW_STOCK') {
    formatted = formatted.filter((i) => i.stockStatus === 'LOW_STOCK' || i.stockStatus === 'OUT_OF_STOCK');
  } else if (status === 'EXPIRING_SOON') {
    formatted = formatted.filter((i) => i.expiryStatus === 'EXPIRING_SOON' || i.expiryStatus === 'EXPIRED');
  }

  const summary = {
    totalSkus: formatted.length,
    lowStockCount: items.map(computeInventoryStatus).filter((i) => i.stockStatus === 'LOW_STOCK' || i.stockStatus === 'OUT_OF_STOCK').length,
    expiringSoonCount: items.map(computeInventoryStatus).filter((i) => i.expiryStatus === 'EXPIRING_SOON' || i.expiryStatus === 'EXPIRED').length,
    totalInventoryValue: Number(
      items.reduce((acc, i) => acc + Number(i.currentStock) * Number(i.unitCost), 0).toFixed(2)
    ),
  };

  sendSuccess(
    res,
    {
      items: formatted,
      summary,
      recentMovements: recentMovements.map((m) => ({
        ...m,
        quantityChange: Number(m.quantityChange),
        previousStock: Number(m.previousStock),
        newStock: Number(m.newStock),
      })),
    },
    'Inventory items and movements fetched.'
  );
});

const getInventoryAnalytics = asyncHandler(async (req, res) => {
  const items = await prisma.inventoryItem.findMany({
    where: { isActive: true },
    orderBy: { category: 'asc' },
  });

  const byCategory = new Map();
  for (const item of items) {
    const curr = byCategory.get(item.category) || {
      category: item.category,
      itemCount: 0,
      totalValue: 0,
      lowStockCount: 0,
    };
    const stock = Number(item.currentStock);
    const min = Number(item.minStock);
    curr.itemCount += 1;
    curr.totalValue = Number((curr.totalValue + stock * Number(item.unitCost)).toFixed(2));
    if (stock <= min) curr.lowStockCount += 1;
    byCategory.set(item.category, curr);
  }

  const consumptionByType = await prisma.inventoryMovement.groupBy({
    by: ['type'],
    _count: { id: true },
  });

  sendSuccess(
    res,
    {
      categories: Array.from(byCategory.values()),
      movementSummary: consumptionByType.map((c) => ({
        type: c.type,
        count: c._count.id,
      })),
    },
    'Inventory analytics computed.'
  );
});

const createInventoryItem = asyncHandler(async (req, res) => {
  const data = req.body;
  const existingSku = await prisma.inventoryItem.findUnique({ where: { sku: data.sku } });
  if (existingSku) {
    throw new AppError(`Inventory item with SKU ${data.sku} already exists.`, 409, 'DUPLICATE_SKU');
  }

  const created = await prisma.$transaction(async (tx) => {
    const item = await tx.inventoryItem.create({
      data: {
        organizationId: req.user?.organizationId || null,
        name: data.name,
        sku: data.sku,
        category: data.category,
        unit: data.unit,
        currentStock: data.currentStock,
        minStock: data.minStock,
        maxStock: data.maxStock,
        unitCost: data.unitCost,
        supplierName: data.supplierName || null,
        expiryDate: data.expiryDate ? new Date(data.expiryDate) : null,
      },
    });

    if (Number(data.currentStock) > 0) {
      await tx.inventoryMovement.create({
        data: {
          inventoryItemId: item.id,
          type: 'RESTOCK',
          quantityChange: data.currentStock,
          previousStock: 0,
          newStock: data.currentStock,
          note: 'Initial stock created',
          performedById: req.user.id,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'INVENTORY_CREATE',
        entityType: 'InventoryItem',
        entityId: item.id,
        details: { sku: item.sku, name: item.name, currentStock: Number(item.currentStock) },
        ipAddress: req.ip,
      },
    });

    return item;
  });

  const formatted = computeInventoryStatus(created);
  if (formatted.stockStatus === 'LOW_STOCK' || formatted.stockStatus === 'OUT_OF_STOCK') {
    emitLowStockAlert(formatted);
  }

  sendSuccess(res, formatted, 'Inventory item created.', 201);
});

const updateInventoryItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.inventoryItem.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Inventory item not found.', 404, 'INVENTORY_NOT_FOUND');
  }

  const data = { ...req.body };
  if (data.expiryDate !== undefined) {
    data.expiryDate = data.expiryDate ? new Date(data.expiryDate) : null;
  }

  const updated = await prisma.inventoryItem.update({
    where: { id },
    data,
  });

  sendSuccess(res, computeInventoryStatus(updated), 'Inventory item updated.');
});

const adjustInventoryStock = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { type, quantity, note } = req.body;

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.inventoryItem.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Inventory item not found.', 404, 'INVENTORY_NOT_FOUND');
    }

    const prev = Number(existing.currentStock);
    let delta = Number(quantity);

    if (type === 'RESTOCK') {
      delta = Math.abs(delta);
    } else if (type === 'CONSUME' || type === 'WASTAGE') {
      delta = -Math.abs(delta);
    }

    const nextStock = Number((prev + delta).toFixed(2));
    if (nextStock < 0) {
      throw new AppError(
        `Insufficient stock for ${existing.name}. Available: ${prev} ${existing.unit}.`,
        400,
        'INSUFFICIENT_STOCK'
      );
    }

    const saved = await tx.inventoryItem.update({
      where: { id },
      data: { currentStock: nextStock },
    });

    const movement = await tx.inventoryMovement.create({
      data: {
        inventoryItemId: id,
        type,
        quantityChange: delta,
        previousStock: prev,
        newStock: nextStock,
        note: note || `${type} recorded via Inventory Desk`,
        performedById: req.user.id,
      },
      include: {
        inventoryItem: { select: { name: true, sku: true, unit: true } },
        performedBy: { select: { name: true } },
      },
    });

    await tx.auditLog.create({
      data: {
        userId: req.user.id,
        action: `INVENTORY_${type}`,
        entityType: 'InventoryItem',
        entityId: id,
        details: { sku: saved.sku, delta, previousStock: prev, newStock: nextStock, note },
        ipAddress: req.ip,
      },
    });

    return { saved, movement };
  });

  const formatted = computeInventoryStatus(updated.saved);
  if (formatted.stockStatus === 'LOW_STOCK' || formatted.stockStatus === 'OUT_OF_STOCK') {
    emitLowStockAlert(formatted);
  }

  sendSuccess(
    res,
    {
      item: formatted,
      movement: {
        ...updated.movement,
        quantityChange: Number(updated.movement.quantityChange),
        previousStock: Number(updated.movement.previousStock),
        newStock: Number(updated.movement.newStock),
      },
    },
    'Stock movement recorded.'
  );
});

module.exports = {
  getInventory,
  getInventoryAnalytics,
  createInventoryItem,
  updateInventoryItem,
  adjustInventoryStock,
};
