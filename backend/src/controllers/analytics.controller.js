const PDFDocument = require('pdfkit');
const prisma = require('../config/db');
const { asyncHandler, sendSuccess } = require('../utils/errors');

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const { range = 'all' } = req.query;
  const todayStart = startOfToday();
  const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);

  let rangeStart = null;
  if (range === 'today') rangeStart = todayStart;
  else if (range === '7d') rangeStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  else if (range === '30d') rangeStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const rangeFilter = rangeStart ? { createdAt: { gte: rangeStart } } : {};

  const [
    nonCancelledAgg,
    todayAgg,
    yesterdayAgg,
    totalOrders,
    pendingOrders,
    preparingOrders,
    readyOrders,
    completedOrders,
    cancelledOrders,
    totalCustomers,
    topItemsRaw,
    recentOrdersForHours,
    inventoryAll,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { status: { not: 'CANCELLED' }, ...rangeFilter },
      _sum: { totalAmount: true },
      _avg: { totalAmount: true },
      _count: { id: true },
    }),
    prisma.order.aggregate({
      where: { status: { not: 'CANCELLED' }, createdAt: { gte: todayStart } },
      _sum: { totalAmount: true },
      _count: { id: true },
    }),
    prisma.order.aggregate({
      where: {
        status: { not: 'CANCELLED' },
        createdAt: { gte: yesterdayStart, lt: todayStart },
      },
      _sum: { totalAmount: true },
      _count: { id: true },
    }),
    prisma.order.count({ where: rangeFilter }),
    prisma.order.count({ where: { status: 'PENDING', ...rangeFilter } }),
    prisma.order.count({ where: { status: 'PREPARING', ...rangeFilter } }),
    prisma.order.count({ where: { status: 'READY', ...rangeFilter } }),
    prisma.order.count({ where: { status: 'COMPLETED', ...rangeFilter } }),
    prisma.order.count({ where: { status: 'CANCELLED', ...rangeFilter } }),
    prisma.user.count({ where: { role: { name: 'CUSTOMER' } } }),
    prisma.orderItem.groupBy({
      by: ['itemName'],
      where: { order: { status: { not: 'CANCELLED' }, ...rangeFilter } },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    }),
    prisma.order.findMany({
      where: { status: { not: 'CANCELLED' }, ...rangeFilter },
      select: { createdAt: true, totalAmount: true },
    }),
    prisma.inventoryItem.findMany({
      where: { isActive: true },
      select: { currentStock: true, minStock: true },
    }),
  ]);

  const activeTotal = Math.max(totalOrders - cancelledOrders, 0);
  const completionRate = activeTotal > 0 ? Number(((completedOrders / activeTotal) * 100).toFixed(1)) : 0;

  const todayRev = Number(todayAgg._sum.totalAmount || 0);
  const prevRev = Number(yesterdayAgg._sum.totalAmount || 0);
  const revenueDeltaPct = prevRev > 0
    ? Number((((todayRev - prevRev) / prevRev) * 100).toFixed(1))
    : todayRev > 0 ? 100 : 0;

  // Build hourly demand profile across active operating hours (08:00 - 22:00 + any off-hour hits)
  const hourBuckets = new Map();
  for (let h = 8; h <= 22; h++) {
    const label = `${String(h).padStart(2, '0')}:00`;
    hourBuckets.set(h, { hour: h, label, orders: 0, revenue: 0 });
  }
  for (const o of recentOrdersForHours) {
    const h = new Date(o.createdAt).getHours();
    const label = `${String(h).padStart(2, '0')}:00`;
    const bucket = hourBuckets.get(h) || { hour: h, label, orders: 0, revenue: 0 };
    bucket.orders += 1;
    bucket.revenue = Number((bucket.revenue + Number(o.totalAmount || 0)).toFixed(2));
    hourBuckets.set(h, bucket);
  }
  const hourlyDemand = Array.from(hourBuckets.values()).sort((a, b) => a.hour - b.hour);

  const lowStockCount = inventoryAll.filter((i) => Number(i.currentStock) <= Number(i.minStock)).length;

  sendSuccess(res, {
    totalRevenue: Number(nonCancelledAgg._sum.totalAmount || 0),
    todayRevenue: todayRev,
    yesterdayRevenue: prevRev,
    revenueDeltaPct,
    todayOrders: todayAgg._count.id || 0,
    totalOrders,
    pendingOrders,
    preparingOrders,
    readyOrders,
    completedOrders,
    cancelledOrders,
    completionRate,
    lowStockCount,
    totalCustomers,
    averageOrderValue: Number(Number(nonCancelledAgg._avg.totalAmount || 0).toFixed(2)),
    popularItems: topItemsRaw.map((item) => ({
      name: item.itemName,
      quantitySold: item._sum.quantity || 0,
      revenue: Number(item._sum.subtotal || 0),
    })),
    hourlyDemand,
  }, 'Dashboard analytics computed from PostgreSQL.');
});

const getSalesAnalytics = asyncHandler(async (req, res) => {
  const { period = 'daily' } = req.query;

  const orders = await prisma.order.findMany({
    where: { status: { not: 'CANCELLED' } },
    select: { createdAt: true, totalAmount: true, subtotal: true, gstAmount: true },
    orderBy: { createdAt: 'asc' },
  });

  const buckets = new Map();

  for (const o of orders) {
    const dt = new Date(o.createdAt);
    let label;
    if (period === 'monthly') {
      label = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    } else if (period === 'weekly') {
      const startOfWeek = new Date(dt);
      startOfWeek.setDate(dt.getDate() - dt.getDay());
      label = startOfWeek.toISOString().slice(0, 10);
    } else {
      label = dt.toISOString().slice(0, 10);
    }

    const curr = buckets.get(label) || { label, revenue: 0, orders: 0, gst: 0 };
    curr.revenue = Number((curr.revenue + Number(o.totalAmount)).toFixed(2));
    curr.gst = Number((curr.gst + Number(o.gstAmount)).toFixed(2));
    curr.orders += 1;
    buckets.set(label, curr);
  }

  sendSuccess(res, Array.from(buckets.values()), `Sales analytics (${period}) fetched.`);
});

const getProductAnalytics = asyncHandler(async (req, res) => {
  const grouped = await prisma.orderItem.groupBy({
    by: ['itemName', 'itemCategory', 'stationName'],
    where: { order: { status: { not: 'CANCELLED' } } },
    _sum: { quantity: true, subtotal: true },
    orderBy: { _sum: { subtotal: 'desc' } },
  });

  const formatted = grouped.map((g) => ({
    itemName: g.itemName,
    category: g.itemCategory,
    station: g.stationName,
    quantitySold: g._sum.quantity || 0,
    revenue: Number(g._sum.subtotal || 0),
  }));

  sendSuccess(res, formatted, 'Product performance analytics fetched.');
});

const getCategoryAndStatusAnalytics = asyncHandler(async (req, res) => {
  const [catGrouped, statusGrouped] = await Promise.all([
    prisma.orderItem.groupBy({
      by: ['itemCategory'],
      where: { order: { status: { not: 'CANCELLED' } } },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { subtotal: 'desc' } },
    }),
    prisma.order.groupBy({
      by: ['status'],
      _count: { id: true },
    }),
  ]);

  sendSuccess(res, {
    categories: catGrouped.map((c) => ({
      category: c.itemCategory,
      quantitySold: c._sum.quantity || 0,
      revenue: Number(c._sum.subtotal || 0),
    })),
    statusDistribution: statusGrouped.map((s) => ({
      status: s.status,
      count: s._count.id,
    })),
  }, 'Category sales & status distribution fetched.');
});

function toCsv(headers, rows) {
  const escape = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
}

function sendPdfReport(res, title, headers, rows, filename) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  doc.pipe(res);

  const drawHeader = () => {
    doc.font('Helvetica-Bold').fontSize(15).fillColor('#0f172a').text('Campus Food Court & Canteen Management System', { align: 'center' });
    doc.moveDown(0.25);
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#ea580c').text(title, { align: 'center' });
    doc.font('Helvetica').fontSize(8.5).fillColor('#64748b').text(
      `Admin Confidential Report  •  Generated: ${new Date().toLocaleString('en-IN')}  •  Records: ${rows.length}`,
      { align: 'center' }
    );
    doc.moveDown(0.9);
  };

  const colWidth = (doc.page.width - 80) / headers.length;
  const drawTableHeader = (startY) => {
    doc.rect(40, startY, doc.page.width - 80, 22).fill('#0f172a');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8.5);
    headers.forEach((h, i) => {
      doc.text(h, 45 + i * colWidth, startY + 7, { width: colWidth - 8, height: 12, lineBreak: false, ellipsis: true });
    });
    return startY + 25;
  };

  drawHeader();
  let y = drawTableHeader(doc.y);

  doc.fillColor('#0f172a').font('Helvetica').fontSize(8.2);
  if (rows.length === 0) {
    doc.fillColor('#64748b').fontSize(10).text('No matching records found for the selected filters.', 40, y + 12, {
      width: doc.page.width - 80,
      align: 'center',
    });
  } else {
    rows.forEach((row, idx) => {
      if (y > doc.page.height - 58) {
        doc.addPage();
        y = drawTableHeader(42);
      }
      if (idx % 2 === 1) {
        doc.rect(40, y - 2, doc.page.width - 80, 18).fill('#f8fafc');
        doc.fillColor('#0f172a');
      } else {
        doc.fillColor('#0f172a');
      }
      row.forEach((cell, i) => {
        doc.text(String(cell ?? ''), 45 + i * colWidth, y + 2, {
          width: colWidth - 8,
          height: 13,
          lineBreak: false,
          ellipsis: true,
        });
      });
      y += 18;
    });
  }

  doc.end();
}

const getSalesReport = asyncHandler(async (req, res) => {
  const { format = 'json', period = 'daily', dateFrom, dateTo } = req.query;
  const where = { status: { not: 'CANCELLED' } };
  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt.gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { payment: true },
  });

  const headers = ['Order #', 'Date', 'Customer', 'Type', 'Subtotal (INR)', 'GST (INR)', 'Total (INR)', 'Payment'];
  const rows = orders.map((o) => [
    `#${o.orderNumber}`,
    new Date(o.createdAt).toLocaleDateString('en-IN'),
    o.customerName,
    o.orderType,
    Number(o.subtotal).toFixed(2),
    Number(o.gstAmount).toFixed(2),
    Number(o.totalAmount).toFixed(2),
    o.payment?.status || 'PENDING',
  ]);

  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="canteen_sales_report_${period}.csv"`);
    return res.send(toCsv(headers, rows));
  }
  if (format === 'pdf') {
    return sendPdfReport(res, `Sales Report (${period.toUpperCase()})`, headers, rows, `canteen_sales_report_${period}.pdf`);
  }

  sendSuccess(res, {
    summary: {
      totalOrders: orders.length,
      totalSubtotal: Number(orders.reduce((s, o) => s + Number(o.subtotal), 0).toFixed(2)),
      totalGst: Number(orders.reduce((s, o) => s + Number(o.gstAmount), 0).toFixed(2)),
      totalRevenue: Number(orders.reduce((s, o) => s + Number(o.totalAmount), 0).toFixed(2)),
    },
    records: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      orderType: o.orderType,
      subtotal: Number(o.subtotal),
      gstAmount: Number(o.gstAmount),
      totalAmount: Number(o.totalAmount),
      status: o.status,
      paymentStatus: o.payment?.status || 'PENDING',
      createdAt: o.createdAt,
    })),
  }, 'Sales report generated.');
});

const getOrdersReport = asyncHandler(async (req, res) => {
  const { format = 'json', status } = req.query;
  const where = status ? { status: status.toUpperCase() } : {};
  const orders = await prisma.order.findMany({
    where,
    orderBy: { orderNumber: 'desc' },
    include: { items: true, payment: true },
  });

  const headers = ['Order #', 'Customer', 'Phone', 'Items', 'Total (INR)', 'Status', 'Priority', 'Created At'];
  const rows = orders.map((o) => [
    `#${o.orderNumber}`,
    o.customerName,
    o.customerPhone,
    o.items.map((i) => `${i.itemName} x${i.quantity}`).join('; '),
    Number(o.totalAmount).toFixed(2),
    o.status,
    o.orderType,
    new Date(o.createdAt).toLocaleString('en-IN'),
  ]);

  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="canteen_orders_report.csv"');
    return res.send(toCsv(headers, rows));
  }
  if (format === 'pdf') {
    return sendPdfReport(res, 'Order History Report', headers, rows, 'canteen_orders_report.pdf');
  }

  sendSuccess(res, orders, 'Orders report generated.');
});

const getProductsReport = asyncHandler(async (req, res) => {
  const { format = 'json' } = req.query;
  const grouped = await prisma.orderItem.groupBy({
    by: ['itemName', 'itemCategory', 'stationName'],
    where: { order: { status: { not: 'CANCELLED' } } },
    _sum: { quantity: true, subtotal: true },
    orderBy: { _sum: { quantity: 'desc' } },
  });

  const headers = ['Dish Name', 'Category', 'Prep Station', 'Units Sold', 'Total Revenue (INR)'];
  const rows = grouped.map((g) => [
    g.itemName,
    g.itemCategory,
    g.stationName,
    g._sum.quantity || 0,
    Number(g._sum.subtotal || 0).toFixed(2),
  ]);

  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="canteen_products_report.csv"');
    return res.send(toCsv(headers, rows));
  }
  if (format === 'pdf') {
    return sendPdfReport(res, 'Product Performance Report', headers, rows, 'canteen_products_report.pdf');
  }

  sendSuccess(
    res,
    grouped.map((g) => ({
      itemName: g.itemName,
      category: g.itemCategory,
      station: g.stationName,
      quantitySold: g._sum.quantity || 0,
      revenue: Number(g._sum.subtotal || 0),
    })),
    'Product performance report generated.'
  );
});

const getExecutiveSummaryReport = asyncHandler(async (req, res) => {
  const { format = 'json' } = req.query;
  const todayStart = startOfToday();

  const [ordersAgg, todayAgg, totalOrders, cancelledOrders, paidPayments, pendingPayments, customersCount, topItems] =
    await Promise.all([
      prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { subtotal: true, gstAmount: true, totalAmount: true },
        _avg: { totalAmount: true },
        _count: { id: true },
      }),
      prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' }, createdAt: { gte: todayStart } },
        _sum: { totalAmount: true },
        _count: { id: true },
      }),
      prisma.order.count(),
      prisma.order.count({ where: { status: 'CANCELLED' } }),
      prisma.payment.aggregate({ where: { status: 'PAID' }, _sum: { amount: true }, _count: { id: true } }),
      prisma.payment.aggregate({ where: { status: 'PENDING' }, _sum: { amount: true }, _count: { id: true } }),
      prisma.user.count({ where: { role: { name: 'CUSTOMER' } } }),
      prisma.orderItem.groupBy({
        by: ['itemName'],
        where: { order: { status: { not: 'CANCELLED' } } },
        _sum: { quantity: true, subtotal: true },
        orderBy: { _sum: { subtotal: 'desc' } },
        take: 5,
      }),
    ]);

  const metrics = [
    ['Total Non-Cancelled Orders', ordersAgg._count.id || 0],
    ['Total Placed Orders (All Statuses)', totalOrders],
    ['Cancelled Orders', cancelledOrders],
    ['Net Sales Subtotal (INR)', Number(ordersAgg._sum.subtotal || 0).toFixed(2)],
    ['Total GST Collected (INR)', Number(ordersAgg._sum.gstAmount || 0).toFixed(2)],
    ['Gross Revenue (INR)', Number(ordersAgg._sum.totalAmount || 0).toFixed(2)],
    ['Average Order Value (INR)', Number(ordersAgg._avg.totalAmount || 0).toFixed(2)],
    ['Today Orders', todayAgg._count.id || 0],
    ['Today Revenue (INR)', Number(todayAgg._sum.totalAmount || 0).toFixed(2)],
    ['Settled Payments (PAID)', `${paidPayments._count.id || 0} (Rs. ${Number(paidPayments._sum.amount || 0).toFixed(2)})`],
    ['Pending Payments', `${pendingPayments._count.id || 0} (Rs. ${Number(pendingPayments._sum.amount || 0).toFixed(2)})`],
    ['Registered Customers', customersCount],
    ...topItems.map((t, i) => [
      `Top Dish #${i + 1}: ${t.itemName}`,
      `${t._sum.quantity || 0} sold (Rs. ${Number(t._sum.subtotal || 0).toFixed(2)})`,
    ]),
  ];

  const headers = ['Executive Metric', 'Value'];

  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="canteen_executive_summary.csv"');
    return res.send(toCsv(headers, metrics));
  }
  if (format === 'pdf') {
    return sendPdfReport(res, 'Admin Executive Summary Report', headers, metrics, 'canteen_executive_summary.pdf');
  }

  sendSuccess(
    res,
    {
      metrics: metrics.map(([label, value]) => ({ label, value })),
      grossRevenue: Number(ordersAgg._sum.totalAmount || 0),
      totalGst: Number(ordersAgg._sum.gstAmount || 0),
      totalOrders,
    },
    'Executive summary report generated.'
  );
});

module.exports = {
  getDashboardAnalytics,
  getSalesAnalytics,
  getProductAnalytics,
  getCategoryAndStatusAnalytics,
  getExecutiveSummaryReport,
  getSalesReport,
  getOrdersReport,
  getProductsReport,
};
