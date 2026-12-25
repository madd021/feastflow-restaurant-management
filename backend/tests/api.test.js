process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/db');

describe('Food Court & Canteen Full-Stack Backend API Integration Tests', () => {
  let adminToken;
  let cashierToken;
  let kitchenToken;
  let customerToken;
  let vipToken;
  let customer2Token;
  let customer2Id;
  let createdFoodId;
  let createdOrderId;
  let createdPaymentId;
  let categories;
  let stations;

  beforeAll(async () => {
    await prisma.$connect();

    // Login seeded users
    const [adminRes, cashierRes, kitchenRes, custRes, vipRes] = await Promise.all([
      request(app).post('/api/auth/login').send({
        email: process.env.ADMIN_EMAIL || 'admin@canteen.local',
        password: process.env.ADMIN_PASSWORD || 'Admin@123',
      }),
      request(app).post('/api/auth/login').send({
        email: 'cashier@canteen.local',
        password: process.env.CASHIER_PASSWORD || 'Cashier@123',
      }),
      request(app).post('/api/auth/login').send({
        email: 'kitchen@canteen.local',
        password: process.env.KITCHEN_PASSWORD || 'Kitchen@123',
      }),
      request(app).post('/api/auth/login').send({
        email: 'customer@canteen.local',
        password: process.env.CUSTOMER_PASSWORD || 'Customer@123',
      }),
      request(app).post('/api/auth/login').send({
        email: 'vip@canteen.local',
        password: process.env.CUSTOMER_PASSWORD || 'Customer@123',
      }),
    ]);

    adminToken = adminRes.body.data.token;
    cashierToken = cashierRes.body.data.token;
    kitchenToken = kitchenRes.body.data.token;
    customerToken = custRes.body.data.token;
    vipToken = vipRes.body.data.token;

    // Register a second customer using Email OTP verification & ID Proof category
    const uniqEmail = `cust2_${Date.now()}@canteen.local`;
    const otpRes = await request(app).post('/api/auth/send-otp').send({
      email: uniqEmail,
      name: 'Second Customer',
    });
    expect(otpRes.status).toBe(200);
    const devOtp = otpRes.body.data.devOtp;
    expect(devOtp).toMatch(/^\d{6}$/);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Second Customer',
      email: uniqEmail,
      phone: '9800001122',
      password: 'Password@123',
      otp: devOtp,
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.isEmailVerified).toBe(true);
    expect(regRes.body.data.user.isIdVerified).toBe(true);
    expect(regRes.body.data.user.verifiedIdCode).toMatch(/^GST-\d+$/);
    expect(regRes.body.data.welcomeEmailStatus?.sent).toBe(true);
    customer2Token = regRes.body.data.token;
    customer2Id = regRes.body.data.user.id;

    const [catRes, stnRes] = await Promise.all([
      request(app).get('/api/menu/categories'),
      request(app).get('/api/menu/stations'),
    ]);
    categories = catRes.body.data;
    stations = stnRes.body.data;
  });

  afterAll(async () => {
    // Clean up test-created records while keeping seed intact
    if (createdOrderId) {
      await prisma.order.delete({ where: { id: createdOrderId } }).catch(() => {});
    }
    if (createdFoodId) {
      await prisma.foodItem.delete({ where: { id: createdFoodId } }).catch(() => {});
    }
    if (customer2Id) {
      await prisma.user.delete({ where: { id: customer2Id } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  test('Health endpoint confirms PostgreSQL connection', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('connected');
  });

  test('Auth: Rejects invalid credentials and protects /api/auth/me', async () => {
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@canteen.local',
      password: 'WrongPassword!',
    });
    expect(badLogin.status).toBe(401);

    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${customerToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.role).toBe('CUSTOMER');
    expect(me.body.data.passwordHash).toBeUndefined();
  });

  test('RBAC Authorization: Customers, Kitchen, and Cashiers cannot access restricted Admin routes', async () => {
    const custAdmin = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custAdmin.status).toBe(403);

    const kitchenSettings = await request(app)
      .put('/api/settings')
      .set('Authorization', `Bearer ${kitchenToken}`)
      .send({ gstRate: 12 });
    expect(kitchenSettings.status).toBe(403);

    const cashierSettings = await request(app)
      .put('/api/settings')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ gstRate: 12 });
    expect(cashierSettings.status).toBe(403);
  });

  test('Menu CRUD: Admin creates, validates negative price, updates, and deletes food item', async () => {
    const badPrice = await request(app)
      .post('/api/menu')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Invalid Dish',
        price: -50,
        categoryId: categories[0].id,
        stationId: stations[0].id,
      });
    expect(badPrice.status).toBe(400);

    const custCreate = await request(app)
      .post('/api/menu')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Unauthorized Dish',
        price: 50,
        categoryId: categories[0].id,
        stationId: stations[0].id,
      });
    expect(custCreate.status).toBe(403);

    const createRes = await request(app)
      .post('/api/menu')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Masala Sandwich',
        description: 'Grilled crispy test sandwich',
        price: 100,
        categoryId: categories[0].id,
        stationId: stations[0].id,
      });
    expect(createRes.status).toBe(201);
    createdFoodId = createRes.body.data.id;
    expect(createRes.body.data.price).toBe(100);

    const updateRes = await request(app)
      .put(`/api/menu/${createdFoodId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 110 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.price).toBe(110);
  });

  test('Order Creation, 5% GST Calculation, Idempotency & Historical Snapshot Preservation', async () => {
    // Reject negative quantity
    const badQty = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Test Customer',
        customerPhone: '9876543210',
        orderType: 'VIP',
        paymentMethod: 'CASH_AT_COUNTER',
        items: [{ foodItemId: createdFoodId, quantity: -2 }],
      });
    expect(badQty.status).toBe(400);

    // Reject non-existent food item (DB transaction safety)
    const badFood = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Test Customer',
        customerPhone: '9876543210',
        orderType: 'NORMAL',
        paymentMethod: 'CASH_AT_COUNTER',
        items: [{ foodItemId: '00000000-0000-0000-0000-000000000000', quantity: 1 }],
      });
    expect(badFood.status).toBe(400);

    // Non-VIP customer cannot pick VIP priority
    const nonVipAttempt = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Demo Student',
        customerPhone: '9876543210',
        orderType: 'VIP',
        paymentMethod: 'CASH_AT_COUNTER',
        items: [{ foodItemId: createdFoodId, quantity: 1 }],
      });
    expect(nonVipAttempt.status).toBe(403);

    // Non-numeric phone rejected
    const badPhone = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Demo Student',
        customerPhone: '98765abcde',
        orderType: 'NORMAL',
        paymentMethod: 'CASH_AT_COUNTER',
        items: [{ foodItemId: createdFoodId, quantity: 1 }],
      });
    expect(badPhone.status).toBe(400);

    // Valid order with 2x item @ 110 = 220 subtotal + 5% GST (11.00) = 231.00
    const idemKey = `test-idem-${Date.now()}`;
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Madhav Test Order',
        customerPhone: '9876543210',
        orderType: 'EXPRESS',
        paymentMethod: 'CASH_AT_COUNTER',
        idempotencyKey: idemKey,
        items: [{ foodItemId: createdFoodId, quantity: 2 }],
      });

    expect(orderRes.status).toBe(201);
    createdOrderId = orderRes.body.data.id;
    createdPaymentId = orderRes.body.data.payment.id;
    expect(orderRes.body.data.subtotal).toBe(220);
    expect(orderRes.body.data.gstRate).toBe(5);
    expect(orderRes.body.data.gstAmount).toBe(11);
    expect(orderRes.body.data.totalAmount).toBe(231);
    expect(orderRes.body.data.priority).toBe(2);
    expect(orderRes.body.data.billEmailStatus?.sent).toBe(true);

    // Duplicate idempotencyKey returns existing order without creating a second record
    const dupRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Madhav Test Order',
        customerPhone: '9876543210',
        orderType: 'EXPRESS',
        paymentMethod: 'CASH_AT_COUNTER',
        idempotencyKey: idemKey,
        items: [{ foodItemId: createdFoodId, quantity: 2 }],
      });
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.data.id).toBe(createdOrderId);

    // Now delete menu item and verify historical order item snapshot remains intact!
    const delMenuRes = await request(app)
      .delete(`/api/menu/${createdFoodId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delMenuRes.status).toBe(200);
    createdFoodId = null;

    const fetchOrderAfterMenuDel = await request(app)
      .get(`/api/orders/${createdOrderId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(fetchOrderAfterMenuDel.status).toBe(200);
    expect(fetchOrderAfterMenuDel.body.data.items[0].itemName).toBe('Test Masala Sandwich');
    expect(fetchOrderAfterMenuDel.body.data.items[0].unitPrice).toBe(110);
  });

  test('Customer Isolation: Second customer cannot view first customer order', async () => {
    const res = await request(app)
      .get(`/api/orders/${createdOrderId}`)
      .set('Authorization', `Bearer ${customer2Token}`);
    expect(res.status).toBe(403);
  });

  test('Kitchen Status Transitions, Invalid Jump Rejection & Completion Lock', async () => {
    // Cannot jump PENDING -> COMPLETED directly
    const invalidJump = await request(app)
      .patch(`/api/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${kitchenToken}`)
      .send({ status: 'COMPLETED' });
    expect(invalidJump.status).toBe(400);

    // PENDING -> PREPARING
    const s1 = await request(app)
      .patch(`/api/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${kitchenToken}`)
      .send({ status: 'PREPARING' });
    expect(s1.status).toBe(200);
    expect(s1.body.data.status).toBe('PREPARING');

    // PREPARING -> READY
    const s2 = await request(app)
      .patch(`/api/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${kitchenToken}`)
      .send({ status: 'READY' });
    expect(s2.status).toBe(200);

    // READY -> COMPLETED
    const s3 = await request(app)
      .patch(`/api/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${kitchenToken}`)
      .send({ status: 'COMPLETED' });
    expect(s3.status).toBe(200);

    // Completed order cannot be processed again
    const reprocess = await request(app)
      .patch(`/api/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${kitchenToken}`)
      .send({ status: 'PREPARING' });
    expect(reprocess.status).toBe(400);
  });

  test('Payments: Cashier marks PAID and prevents duplicate PAID settlement', async () => {
    const payRes = await request(app)
      .patch(`/api/payments/${createdPaymentId}/status`)
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ status: 'PAID', method: 'CASH_AT_COUNTER' });
    expect(payRes.status).toBe(200);
    expect(payRes.body.data.status).toBe('PAID');

    const dupPay = await request(app)
      .patch(`/api/payments/${createdPaymentId}/status`)
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ status: 'PAID' });
    expect(dupPay.status).toBe(409);
  });

  test('Analytics, Reports & DSA Lab Endpoints', async () => {
    const [dashRes, dsaRes, graphRes, sortRes] = await Promise.all([
      request(app).get('/api/analytics/dashboard').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/dsa/overview').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/dsa/graph/traverse?start=Billing%20Desk&mode=bfs').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/dsa/search-sort?algo=bubble&order=asc').set('Authorization', `Bearer ${adminToken}`),
    ]);

    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.totalOrders).toBeGreaterThan(0);

    expect(dsaRes.status).toBe(200);
    expect(dsaRes.body.data.bst.inorderKeys.length).toBeGreaterThan(0);

    expect(graphRes.status).toBe(200);
    expect(graphRes.body.data.traversalOrder[0]).toBe('Billing Desk');

    expect(sortRes.status).toBe(200);
    const prices = sortRes.body.data.output.map((i) => i.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test('Full E2E Integration: Customer places order -> Admin/Kitchen see it -> Kitchen updates -> Cashier settles -> Analytics reflects -> Undo blocks paid order', async () => {
    // Fetch existing Burger item (code 101)
    const menuRes = await request(app).get('/api/menu?search=101');
    const burger = menuRes.body.data[0];
    expect(burger).toBeDefined();

    // 1. Customer places order
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'End To End Customer',
        customerPhone: '9988776655',
        orderType: 'EXPRESS',
        paymentMethod: 'CASH_AT_COUNTER',
        items: [{ foodItemId: burger.id, quantity: 1 }],
      });
    expect(orderRes.status).toBe(201);
    const e2eOrderId = orderRes.body.data.id;
    const e2ePaymentId = orderRes.body.data.payment.id;

    try {
      // 2. Order appears in Admin & Kitchen list
      const [adminList, kitchenList] = await Promise.all([
        request(app).get('/api/orders').set('Authorization', `Bearer ${adminToken}`),
        request(app).get('/api/orders').set('Authorization', `Bearer ${kitchenToken}`),
      ]);
      expect(adminList.body.data.some((o) => o.id === e2eOrderId)).toBe(true);
      expect(kitchenList.body.data.some((o) => o.id === e2eOrderId)).toBe(true);

      // 3. Kitchen starts preparation
      const prepRes = await request(app)
        .patch(`/api/orders/${e2eOrderId}/status`)
        .set('Authorization', `Bearer ${kitchenToken}`)
        .send({ status: 'PREPARING' });
      expect(prepRes.status).toBe(200);

      // 4. Customer sees PREPARING status
      const custTrack = await request(app)
        .get(`/api/orders/${e2eOrderId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(custTrack.body.data.status).toBe('PREPARING');

      // 5. Cashier collects payment
      const payRes = await request(app)
        .patch(`/api/payments/${e2ePaymentId}/status`)
        .set('Authorization', `Bearer ${cashierToken}`)
        .send({ status: 'PAID' });
      expect(payRes.status).toBe(200);

      // 6. LIFO Stack Undo MUST block reversing an order with a PAID financial transaction
      const undoRes = await request(app)
        .post('/api/dsa/undo')
        .set('Authorization', `Bearer ${adminToken}`);
      expect([400, 403]).toContain(undoRes.status);

      // 7. Admin analytics reflects the new order
      const analyticsRes = await request(app)
        .get('/api/analytics/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(analyticsRes.status).toBe(200);
      expect(analyticsRes.body.data.totalRevenue).toBeGreaterThan(0);
    } finally {
      await prisma.order.delete({ where: { id: e2eOrderId } }).catch(() => {});
    }
  });

  test('Auth Gate, VIP Assignment, Online Pay Now (UPI/Card) Validation & Email PDF Tax Bill', async () => {
    const menuRes = await request(app).get('/api/menu?search=101');
    const burger = menuRes.body.data[0];
    expect(burger).toBeDefined();

    // 1. Unauthenticated customer cannot place an order (401)
    const unauthOrder = await request(app).post('/api/orders').send({
      customerName: 'Guest Blocked',
      customerPhone: '9123456789',
      orderType: 'NORMAL',
      paymentMethod: 'CASH_AT_COUNTER',
      items: [{ foodItemId: burger.id, quantity: 1 }],
    });
    expect(unauthOrder.status).toBe(401);

    // 2. Pay Now UPI validation rejects malformed UPI ID
    const badUpi = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${vipToken}`)
      .send({
        customerName: 'Prof Aarav Mehta',
        customerPhone: '9876500005',
        orderType: 'VIP',
        paymentMethod: 'UPI',
        paymentDetails: { upiId: 'invalid-upi' },
        items: [{ foodItemId: burger.id, quantity: 1 }],
      });
    expect(badUpi.status).toBe(400);

    // 3. VIP customer places Pay Now UPI order -> marks PAID & emails PDF bill
    const vipOrderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${vipToken}`)
      .send({
        customerName: 'Prof Aarav Mehta',
        customerPhone: '9876500005',
        orderType: 'VIP',
        paymentMethod: 'UPI',
        paymentDetails: { upiId: 'aarav@okicici' },
        items: [{ foodItemId: burger.id, quantity: 2 }],
      });
    expect(vipOrderRes.status).toBe(201);
    const vipOrder = vipOrderRes.body.data;
    expect(vipOrder.orderType).toBe('VIP');
    expect(vipOrder.payment.status).toBe('PAID');
    expect(vipOrder.payment.transactionRef).toMatch(/^TXN-/);
    expect(vipOrder.billEmailStatus?.sent).toBe(true);

    try {
      // 4. Signed-in owner downloads official PDF tax bill; unrelated user gets 403
      const [unauthBill, otherCustBill, ownerBill] = await Promise.all([
        request(app).get(`/api/orders/${vipOrder.id}/bill`),
        request(app).get(`/api/orders/${vipOrder.id}/bill`).set('Authorization', `Bearer ${customerToken}`),
        request(app)
          .get(`/api/orders/${vipOrder.id}/bill`)
          .set('Authorization', `Bearer ${vipToken}`)
          .buffer(true)
          .parse((res, cb) => {
            const chunks = [];
            res.on('data', (c) => chunks.push(c));
            res.on('end', () => cb(null, Buffer.concat(chunks)));
          }),
      ]);
      expect(unauthBill.status).toBe(401);
      expect(otherCustBill.status).toBe(403);
      expect(ownerBill.status).toBe(200);
      expect(ownerBill.headers['content-type']).toContain('application/pdf');
      expect(ownerBill.body.slice(0, 5).toString()).toBe('%PDF-');
    } finally {
      await prisma.order.delete({ where: { id: vipOrder.id } }).catch(() => {});
    }
  });

  test('Admin Report Download Permissions: ADMIN downloads PDF/CSV while non-admins receive 403', async () => {
    // Customer/Cashier/Kitchen must not download Admin reports
    const [custBlock, cashBlock, kitchBlock] = await Promise.all([
      request(app).get('/api/reports/summary?format=pdf').set('Authorization', `Bearer ${customerToken}`),
      request(app).get('/api/reports/sales?format=pdf').set('Authorization', `Bearer ${cashierToken}`),
      request(app).get('/api/reports/orders?format=csv').set('Authorization', `Bearer ${kitchenToken}`),
    ]);
    expect(custBlock.status).toBe(403);
    expect(cashBlock.status).toBe(403);
    expect(kitchBlock.status).toBe(403);

    // Admin downloads Executive PDF, Sales PDF, and Orders CSV cleanly
    const parsePdf = (res, cb) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => cb(null, Buffer.concat(chunks)));
    };

    const [summaryPdf, salesPdf, ordersCsv] = await Promise.all([
      request(app).get('/api/reports/summary?format=pdf').set('Authorization', `Bearer ${adminToken}`).buffer(true).parse(parsePdf),
      request(app).get('/api/reports/sales?format=pdf').set('Authorization', `Bearer ${adminToken}`).buffer(true).parse(parsePdf),
      request(app).get('/api/reports/orders?format=csv').set('Authorization', `Bearer ${adminToken}`),
    ]);

    expect(summaryPdf.status).toBe(200);
    expect(summaryPdf.headers['content-type']).toContain('application/pdf');
    expect(summaryPdf.body.slice(0, 5).toString()).toBe('%PDF-');

    expect(salesPdf.status).toBe(200);
    expect(salesPdf.headers['content-type']).toContain('application/pdf');
    expect(salesPdf.body.slice(0, 5).toString()).toBe('%PDF-');

    expect(ordersCsv.status).toBe(200);
    expect(ordersCsv.headers['content-type']).toContain('text/csv');
    expect(ordersCsv.text).toContain('Order #');
  });

  test('Admin ID Proof Verification: Unverified customer cannot order until Admin verifies & issues ID', async () => {
    const menuRes = await request(app).get('/api/menu?search=101');
    const burger = menuRes.body.data[0];
    expect(burger).toBeDefined();

    // Mark customer2 temporarily unverified to verify the Admin ID verification flow still enforces 403
    await prisma.user.update({
      where: { id: customer2Id },
      data: {
        isIdVerified: false,
        idProofStatus: 'PENDING',
        verifiedIdCode: null,
        customerCategory: 'STUDENT',
        idProofUrl: '/uploads/id-proofs/sample.jpg',
      },
    });

    // 1. Unverified customer2 CANNOT place an order yet
    const unverifiedOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({
        customerName: 'Second Customer',
        customerPhone: '9800001122',
        orderType: 'NORMAL',
        paymentMethod: 'CASH_AT_COUNTER',
        items: [{ foodItemId: burger.id, quantity: 1 }],
      });
    expect(unverifiedOrder.status).toBe(403);
    expect(unverifiedOrder.body.error.code).toBe('ID_NOT_VERIFIED');

    // 2. Non-admin cannot verify customer ID
    const custAttempt = await request(app)
      .patch(`/api/customers/${customer2Id}/verify-id`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ status: 'VERIFIED' });
    expect(custAttempt.status).toBe(403);

    // 3. Admin verifies customer2 ID proof -> issues official STU-XXXX Canteen ID
    const verifyRes = await request(app)
      .patch(`/api/customers/${customer2Id}/verify-id`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'VERIFIED' });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.isIdVerified).toBe(true);
    expect(verifyRes.body.data.idProofStatus).toBe('VERIFIED');
    expect(verifyRes.body.data.verifiedIdCode).toMatch(/^STU-\d{4}$/);

    // 4. Now verified customer2 CAN place orders
    const verifiedOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({
        customerName: 'Second Customer',
        customerPhone: '9800001122',
        orderType: 'NORMAL',
        paymentMethod: 'CASH_AT_COUNTER',
        items: [{ foodItemId: burger.id, quantity: 1 }],
      });
    expect(verifiedOrder.status).toBe(201);
    await prisma.order.delete({ where: { id: verifiedOrder.body.data.id } }).catch(() => {});
  });

  test('Inventory Management API: CRUD, restock/consume transactions, insufficient stock guard, & RBAC', async () => {
    const custDenied = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(custDenied.status).toBe(403);

    const listRes = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data.items)).toBe(true);
    expect(listRes.body.data.summary).toHaveProperty('lowStockCount');

    const sku = `TEST-ING-${Date.now()}`;
    const createRes = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Truffle Oil',
        sku,
        category: 'Condiments',
        unit: 'L',
        currentStock: 10,
        minStock: 5,
        maxStock: 30,
        unitCost: 450,
        supplierName: 'Gourmet Supply',
      });
    expect(createRes.status).toBe(201);
    const invId = createRes.body.data.id;

    // Restock +5 -> 15
    const restockRes = await request(app)
      .post(`/api/inventory/${invId}/adjust`)
      .set('Authorization', `Bearer ${kitchenToken}`)
      .send({ type: 'RESTOCK', quantity: 5, note: 'Afternoon delivery' });
    expect(restockRes.status).toBe(200);
    expect(restockRes.body.data.item.currentStock).toBe(15);

    // Over-consume rejected (20 > 15)
    const overConsume = await request(app)
      .post(`/api/inventory/${invId}/adjust`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'CONSUME', quantity: 20 });
    expect(overConsume.status).toBe(400);
    expect(overConsume.body.error.code).toBe('INSUFFICIENT_STOCK');

    // Clean up created test inventory item
    await prisma.inventoryItem.delete({ where: { id: invId } }).catch(() => {});
  });

  test('Extended Dashboard Analytics: completionRate, hourlyDemand, and date range filter', async () => {
    const res = await request(app)
      .get('/api/analytics/dashboard?range=7d')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(typeof res.body.data.completionRate).toBe('number');
    expect(Array.isArray(res.body.data.hourlyDemand)).toBe(true);
    expect(res.body.data.hourlyDemand.length).toBeGreaterThanOrEqual(15);
    expect(typeof res.body.data.lowStockCount).toBe('number');
  });

  test('Customized Pizza Pricing: server computes real price & keeps distinct custom pizzas separate', async () => {
    const menuRes = await request(app).get('/api/menu?limit=50');
    const pizzaItem = menuRes.body.data.find((i) => i.name.toLowerCase().includes('pizza')) || menuRes.body.data[0];
    expect(pizzaItem).toBeDefined();

    // Pie 1: Crust 120 + Makhani 45 + Mozzarella 40 + Gouda 45 + Paneer tikka 45 = 295
    // Pie 2: Crust 120 + Peri-Peri 40 + Cheddar 35 + Bacon 55 + Jalapenos 25 = 275
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerName: 'Custom Pizza Tester',
        customerPhone: '9876543210',
        orderType: 'NORMAL',
        paymentMethod: 'CASH_AT_COUNTER',
        items: [
          {
            foodItemId: pizzaItem.id,
            quantity: 1,
            customization: {
              type: 'PIZZA',
              sauceId: 'makhani',
              cheeseIds: ['mozzarella', 'gouda'],
              toppingIds: ['paneer-tikka'],
            },
          },
          {
            foodItemId: pizzaItem.id,
            quantity: 2,
            customization: {
              type: 'PIZZA',
              sauceId: 'peri-peri',
              cheeseIds: ['cheddar'],
              toppingIds: ['bacon', 'jalapenos'],
            },
          },
        ],
      });

    expect(orderRes.status).toBe(201);
    const created = orderRes.body.data;
    try {
      expect(created.items).toHaveLength(2);
      const makhaniLine = created.items.find((it) => it.itemName.includes('Makhani sauce'));
      const periLine = created.items.find((it) => it.itemName.includes('Peri-Peri sauce'));
      expect(makhaniLine).toBeDefined();
      expect(makhaniLine.unitPrice).toBe(295);
      expect(makhaniLine.subtotal).toBe(295);
      expect(makhaniLine.itemName).toContain('Gouda');
      expect(makhaniLine.itemName).toContain('Paneer tikka');

      expect(periLine).toBeDefined();
      expect(periLine.unitPrice).toBe(275);
      expect(periLine.quantity).toBe(2);
      expect(periLine.subtotal).toBe(550);
      expect(periLine.itemName).toContain('Bacon');
      expect(periLine.itemName).toContain('Jalapeños');

      expect(created.subtotal).toBe(845);

      // Invalid sauce is rejected server-side
      const badSauce = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          customerName: 'Custom Pizza Tester',
          customerPhone: '9876543210',
          orderType: 'NORMAL',
          paymentMethod: 'CASH_AT_COUNTER',
          items: [
            {
              foodItemId: pizzaItem.id,
              quantity: 1,
              customization: { type: 'PIZZA', sauceId: 'fake-sauce', cheeseIds: [], toppingIds: [] },
            },
          ],
        });
      expect(badSauce.status).toBe(400);

      // Email bill endpoint sends PDF bill directly for the order
      const emailBillRes = await request(app)
        .post(`/api/orders/${created.id}/email-bill`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({});
      expect(emailBillRes.status).toBe(200);
      expect(emailBillRes.body.data.sent).toBe(true);
    } finally {
      await prisma.order.delete({ where: { id: created.id } }).catch(() => {});
    }
  });
});
