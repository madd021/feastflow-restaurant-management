const prisma = require('../config/db');
const { AppError, asyncHandler, sendSuccess } = require('../utils/errors');
const { logAuditEvent } = require('../utils/audit');

function formatFoodItem(item) {
  return {
    id: item.id,
    foodCode: item.foodCode,
    name: item.name,
    description: item.description,
    price: Number(item.price),
    imageUrl: item.imageUrl,
    isAvailable: item.isAvailable,
    isVegetarian: item.isVegetarian,
    isFeatured: item.isFeatured,
    categoryId: item.categoryId,
    category: item.category ? { id: item.category.id, name: item.category.name } : null,
    stationId: item.stationId,
    station: item.station ? { id: item.station.id, name: item.station.name, code: item.station.code } : null,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

const getMenu = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    station = '',
    available,
    vegetarian,
    featured,
    sort = 'foodCode_asc',
    page = '1',
    limit = '50',
  } = req.query;

  const where = {};

  if (search.trim()) {
    const q = search.trim();
    const numQ = Number(q);
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      ...(!Number.isNaN(numQ) && Number.isInteger(numQ) ? [{ foodCode: numQ }] : []),
    ];
  }

  if (category.trim()) {
    where.category = { name: { equals: category.trim(), mode: 'insensitive' } };
  }

  if (station.trim()) {
    where.station = { name: { equals: station.trim(), mode: 'insensitive' } };
  }

  if (available === 'true') where.isAvailable = true;
  if (available === 'false') where.isAvailable = false;
  if (vegetarian === 'true') where.isVegetarian = true;
  if (vegetarian === 'false') where.isVegetarian = false;
  if (featured === 'true') where.isFeatured = true;

  let orderBy = { foodCode: 'asc' };
  if (sort === 'price_asc') orderBy = { price: 'asc' };
  else if (sort === 'price_desc') orderBy = { price: 'desc' };
  else if (sort === 'name_asc') orderBy = { name: 'asc' };
  else if (sort === 'newest') orderBy = { createdAt: 'desc' };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    prisma.foodItem.findMany({
      where,
      include: { category: true, station: true },
      orderBy,
      skip,
      take: limitNum,
    }),
    prisma.foodItem.count({ where }),
  ]);

  sendSuccess(
    res,
    items.map(formatFoodItem),
    'Menu items fetched.',
    200,
    { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
  );
});

const getMenuItemById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await prisma.foodItem.findUnique({
    where: { id },
    include: { category: true, station: true },
  });
  if (!item) {
    throw new AppError('Food item not found.', 404, 'FOOD_NOT_FOUND');
  }
  sendSuccess(res, formatFoodItem(item), 'Food item details fetched.');
});

const createMenuItem = asyncHandler(async (req, res) => {
  const data = req.body;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : data.imageUrl || '/images/food/default.svg';

  const [category, station, maxCode] = await Promise.all([
    prisma.category.findUnique({ where: { id: data.categoryId } }),
    prisma.preparationStation.findUnique({ where: { id: data.stationId } }),
    prisma.foodItem.aggregate({ _max: { foodCode: true } }),
  ]);

  if (!category) throw new AppError('Selected category does not exist.', 400, 'INVALID_CATEGORY');
  if (!station) throw new AppError('Selected preparation station does not exist.', 400, 'INVALID_STATION');

  const nextCode = (maxCode._max.foodCode || 100) + 1;

  const created = await prisma.foodItem.create({
    data: {
      foodCode: nextCode,
      name: data.name,
      description: data.description || '',
      price: data.price,
      imageUrl,
      isAvailable: data.isAvailable,
      isVegetarian: data.isVegetarian,
      isFeatured: data.isFeatured,
      categoryId: data.categoryId,
      stationId: data.stationId,
    },
    include: { category: true, station: true },
  });

  await logAuditEvent({
    userId: req.user.id,
    action: 'MENU_ITEM_CREATED',
    entityType: 'FoodItem',
    entityId: created.id,
    details: { foodCode: created.foodCode, name: created.name, price: Number(created.price) },
    ipAddress: req.ip,
  });

  sendSuccess(res, formatFoodItem(created), 'Food item added to menu.', 201);
});

const updateMenuItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.foodItem.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Food item not found.', 404, 'FOOD_NOT_FOUND');
  }

  const data = { ...req.body };
  if (req.file) {
    data.imageUrl = `/uploads/${req.file.filename}`;
  }

  const updated = await prisma.foodItem.update({
    where: { id },
    data,
    include: { category: true, station: true },
  });

  await logAuditEvent({
    userId: req.user.id,
    action: 'MENU_ITEM_UPDATED',
    entityType: 'FoodItem',
    entityId: updated.id,
    details: { name: updated.name, price: Number(updated.price), isAvailable: updated.isAvailable },
    ipAddress: req.ip,
  });

  sendSuccess(res, formatFoodItem(updated), 'Food item updated.');
});

const deleteMenuItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.foodItem.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Food item not found.', 404, 'FOOD_NOT_FOUND');
  }

  await prisma.foodItem.delete({ where: { id } });

  await logAuditEvent({
    userId: req.user.id,
    action: 'MENU_ITEM_DELETED',
    entityType: 'FoodItem',
    entityId: id,
    details: { foodCode: existing.foodCode, name: existing.name },
    ipAddress: req.ip,
  });

  sendSuccess(res, { id }, 'Food item removed from menu. Historical order snapshots remain preserved.');
});

const getCategories = asyncHandler(async (req, res) => {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
    include: { _count: { select: { foodItems: true } } },
  });
  sendSuccess(res, categories, 'Categories fetched.');
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await prisma.category.create({ data: req.body });
  sendSuccess(res, category, 'Category created.', 201);
});

const getStations = asyncHandler(async (req, res) => {
  const stations = await prisma.preparationStation.findMany({
    orderBy: { code: 'asc' },
    include: { _count: { select: { foodItems: true } } },
  });
  sendSuccess(res, stations, 'Preparation stations fetched.');
});

module.exports = {
  getMenu,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getCategories,
  createCategory,
  getStations,
};
