/**
 * Prisma Database Seed Script.
 * Seeds:
 * - Roles (ADMIN, CASHIER, KITCHEN_STAFF, CUSTOMER)
 * - Initial Staff & Demo Customer Users (from env vars, hashed with bcrypt)
 * - Categories & Preparation Stations (+ Station Graph Connections)
 * - Original 8 Menu Items from data/sample_data.py (foodCodes 101-108)
 * - Default System Settings (5% GST, INR currency)
 * - Initial Demonstration Orders (with historical price snapshots & payments)
 */

const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

async function seed() {
  console.log('Starting PostgreSQL database seed...');

  // 1. Seed Roles
  const roleDefinitions = [
    { name: 'ADMIN', description: 'Canteen Administrator with full access to analytics, staff, menu, settings & reports' },
    { name: 'CASHIER', description: 'Counter Cashier handling POS orders, billing, payments & receipts' },
    { name: 'KITCHEN_STAFF', description: 'Kitchen Staff managing preparation queues, VIP priority orders & station filtering' },
    { name: 'CUSTOMER', description: 'Registered Customer browsing menu, placing orders & tracking order status' },
  ];

  const rolesMap = {};
  for (const r of roleDefinitions) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r,
    });
    rolesMap[r.name] = role;
  }

  // 1b. Seed Organizations
  const orgDefinitions = [
    {
      name: 'Campus Main Food Court',
      code: 'MAIN_CAMPUS',
      domain: 'main.campus.edu',
      contactEmail: 'canteen@campus.edu',
      contactPhone: '9876543210',
      address: 'Student Activity Center, Ground Floor, Block A',
      isActive: true,
    },
    {
      name: 'Engineering Block Canteen',
      code: 'ENG_BLOCK',
      domain: 'eng.campus.edu',
      contactEmail: 'engcanteen@campus.edu',
      contactPhone: '9876543211',
      address: 'Engineering Innovation Wing, Floor 1',
      isActive: true,
    },
  ];

  const orgsMap = {};
  for (const o of orgDefinitions) {
    const org = await prisma.organization.upsert({
      where: { code: o.code },
      update: { name: o.name, domain: o.domain },
      create: o,
    });
    orgsMap[o.code] = org;
  }

  // 2. Seed Users (Read credentials from env vars; fallback only for non-prod dev)
  const isProd = process.env.NODE_ENV === 'production';
  const adminPassword = process.env.ADMIN_PASSWORD || (!isProd ? 'Admin@123' : null);
  const cashierPassword = process.env.CASHIER_PASSWORD || (!isProd ? 'Cashier@123' : null);
  const kitchenPassword = process.env.KITCHEN_PASSWORD || (!isProd ? 'Kitchen@123' : null);
  const customerPassword = process.env.CUSTOMER_PASSWORD || (!isProd ? 'Customer@123' : null);

  if (!adminPassword) {
    throw new Error('ADMIN_PASSWORD must be provided via environment variables.');
  }

  const usersToSeed = [
    {
      name: process.env.ADMIN_NAME || 'Madhav Patel',
      email: process.env.ADMIN_EMAIL || 'admin@canteen.local',
      phone: process.env.ADMIN_PHONE || '9876543210',
      password: adminPassword,
      roleName: 'ADMIN',
      organizationId: orgsMap.MAIN_CAMPUS.id,
      isEmailVerified: true,
      isVip: true,
    },
    {
      name: 'Riya Deshmukh',
      email: 'cashier@canteen.local',
      phone: '9876500002',
      password: cashierPassword || adminPassword,
      roleName: 'CASHIER',
      organizationId: orgsMap.MAIN_CAMPUS.id,
      isEmailVerified: true,
      isVip: false,
    },
    {
      name: 'Chef Vikram Nair',
      email: 'kitchen@canteen.local',
      phone: '9876500003',
      password: kitchenPassword || adminPassword,
      roleName: 'KITCHEN_STAFF',
      organizationId: orgsMap.MAIN_CAMPUS.id,
      isEmailVerified: true,
      isVip: false,
    },
    {
      name: 'Demo Student Diner',
      email: 'customer@canteen.local',
      phone: '9876500004',
      password: customerPassword || adminPassword,
      roleName: 'CUSTOMER',
      organizationId: orgsMap.MAIN_CAMPUS.id,
      customerCategory: 'STUDENT',
      idProofUrl: '/images/food/hero-feast.jpg',
      idProofStatus: 'VERIFIED',
      isIdVerified: true,
      verifiedIdCode: 'STU-0001',
      isEmailVerified: true,
      isVip: false,
    },
    {
      name: 'Prof. Aarav Mehta (VIP)',
      email: 'vip@canteen.local',
      phone: '9876500005',
      password: customerPassword || adminPassword,
      roleName: 'CUSTOMER',
      organizationId: orgsMap.MAIN_CAMPUS.id,
      customerCategory: 'PROFESSOR',
      idProofUrl: '/images/food/hero-feast.jpg',
      idProofStatus: 'VERIFIED',
      isIdVerified: true,
      verifiedIdCode: 'PRO-0002',
      isEmailVerified: true,
      isVip: true,
    },
  ];

  const seededUsers = {};
  for (const u of usersToSeed) {
    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    if (!existing) {
      const passwordHash = await bcrypt.hash(u.password, 10);
      seededUsers[u.email] = await prisma.user.create({
        data: {
          name: u.name,
          email: u.email,
          phone: u.phone,
          passwordHash,
          roleId: rolesMap[u.roleName].id,
          organizationId: u.organizationId,
          customerCategory: u.customerCategory || null,
          idProofUrl: u.idProofUrl || null,
          idProofStatus: u.idProofStatus || (u.roleName !== 'CUSTOMER' ? 'VERIFIED' : 'PENDING'),
          isIdVerified: u.roleName !== 'CUSTOMER' ? true : Boolean(u.isIdVerified),
          verifiedIdCode: u.verifiedIdCode || null,
          idVerifiedAt: u.isIdVerified ? new Date() : null,
          isEmailVerified: Boolean(u.isEmailVerified),
          isVip: Boolean(u.isVip),
          isActive: true,
        },
      });
    } else {
      seededUsers[u.email] = await prisma.user.update({
        where: { id: existing.id },
        data: {
          roleId: rolesMap[u.roleName].id,
          organizationId: existing.organizationId ?? u.organizationId,
          customerCategory: existing.customerCategory ?? u.customerCategory ?? null,
          idProofUrl: existing.idProofUrl ?? u.idProofUrl ?? null,
          idProofStatus: existing.idProofStatus === 'VERIFIED' ? 'VERIFIED' : (u.idProofStatus || existing.idProofStatus),
          isIdVerified: u.roleName !== 'CUSTOMER' ? true : existing.isIdVerified || Boolean(u.isIdVerified),
          verifiedIdCode: existing.verifiedIdCode ?? u.verifiedIdCode ?? null,
          isEmailVerified: existing.isEmailVerified || Boolean(u.isEmailVerified),
          isVip: u.roleName === 'ADMIN' || existing.isVip || Boolean(u.isVip),
        },
      });
    }
  }

  // 3. Seed System Settings (5% GST as in original gui.py)
  await prisma.systemSetting.upsert({
    where: { key: 'DEFAULT' },
    update: {},
    create: {
      key: 'DEFAULT',
      canteenName: 'Campus Food Court & Canteen',
      gstRate: 5.00,
      currency: 'INR',
      contactPhone: '+91 98765 43210',
      contactEmail: 'canteen@campus.edu',
      address: 'Student Activity Center, Ground Floor, Block A',
      specialOfferText: 'Flat 5% GST Billing • Express & VIP Priority Counter Active!',
      isAcceptingOrders: true,
    },
  });

  // 4. Seed Categories (from original sample_data.py)
  const categoriesData = [
    { name: 'Fast Food', description: 'Burgers, artisanal pizzas, and quick grilled bites', displayOrder: 1 },
    { name: 'Beverages', description: 'Cold coffee, fresh smoothies, and chilled refreshers', displayOrder: 2 },
    { name: 'South Indian', description: 'Crispy dosas, chutneys, and traditional tiffins', displayOrder: 3 },
    { name: 'Chinese', description: 'Wok-tossed noodles and Indo-Chinese specialties', displayOrder: 4 },
    { name: 'Snacks', description: 'Crispy fries, finger foods, and evening snacks', displayOrder: 5 },
    { name: 'Meals', description: 'Hearty rice bowls, biryanis, and full thalis', displayOrder: 6 },
  ];

  const categoryMap = {};
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { name: cat.name },
      update: { description: cat.description, displayOrder: cat.displayOrder },
      create: cat,
    });
    categoryMap[cat.name] = record;
  }

  // 5. Seed Preparation Stations & Graph Edges (matching original main.py & gui.py)
  const stationsData = [
    { name: 'Billing Desk', code: 'STN-01', description: 'Central order intake, billing POS, and token generation' },
    { name: 'Beverage Counter', code: 'STN-02', description: 'Cold coffee, smoothies, shakes, and chilled drinks' },
    { name: 'Snack Counter', code: 'STN-03', description: 'Peri peri fries, quick bites, and fryers' },
    { name: 'Burger Station', code: 'STN-04', description: 'Grilled patties, toasted buns, and cheese burgers' },
    { name: 'Pizza Station', code: 'STN-05', description: 'Stone-baked pizzas and paneer tikka flatbreads' },
    { name: 'Dosa Counter', code: 'STN-06', description: 'Hot tawa Mysore masala dosas and sambar' },
    { name: 'Chinese Wok', code: 'STN-07', description: 'High-flame Hakka noodles and stir-fry station' },
    { name: 'Meals Counter', code: 'STN-08', description: 'Veg biryani, curry platters, and main meals' },
    { name: 'Pickup & Delivery Counter', code: 'STN-09', description: 'Final tray consolidation and customer pickup desk' },
  ];

  const stationMap = {};
  for (const stn of stationsData) {
    const record = await prisma.preparationStation.upsert({
      where: { name: stn.name },
      update: { description: stn.description },
      create: stn,
    });
    stationMap[stn.name] = record;
  }

  // Graph Connections (Exact matches from main.py / gui.py)
  const edges = [
    ['Billing Desk', 'Beverage Counter'],
    ['Billing Desk', 'Snack Counter'],
    ['Billing Desk', 'Burger Station'],
    ['Burger Station', 'Pizza Station'],
    ['Snack Counter', 'Dosa Counter'],
    ['Pizza Station', 'Chinese Wok'],
    ['Dosa Counter', 'Meals Counter'],
    ['Chinese Wok', 'Pickup & Delivery Counter'],
    ['Meals Counter', 'Pickup & Delivery Counter'],
  ];

  for (const [fromName, toName] of edges) {
    const fromId = stationMap[fromName].id;
    const toId = stationMap[toName].id;
    await prisma.stationConnection.upsert({
      where: {
        fromStationId_toStationId: { fromStationId: fromId, toStationId: toId },
      },
      update: {},
      create: { fromStationId: fromId, toStationId: toId, distance: 1 },
    });
  }

  // 6. Seed Original 8 Menu Items from data/sample_data.py
  const foodItemsData = [
    {
      foodCode: 101,
      name: 'Veg Cheese Burger',
      category: 'Fast Food',
      station: 'Burger Station',
      price: 80.00,
      description: 'Crispy herb-spiced vegetable patty topped with melted cheddar cheese, lettuce, and house burger sauce in a toasted sesame bun.',
      imageUrl: '/images/food/burger.jpg',
      isVegetarian: true,
      isFeatured: true,
      isAvailable: true,
    },
    {
      foodCode: 102,
      name: 'Paneer Tikka Pizza',
      category: 'Fast Food',
      station: 'Pizza Station',
      price: 180.00,
      description: 'Hand-stretched crust layered with smoky tandoori paneer cubes, bell peppers, red onions, and rich mozzarella cheese.',
      imageUrl: '/images/food/pizza.jpg',
      isVegetarian: true,
      isFeatured: true,
      isAvailable: true,
    },
    {
      foodCode: 103,
      name: 'Cold Coffee with Ice Cream',
      category: 'Beverages',
      station: 'Beverage Counter',
      price: 65.00,
      description: 'Rich espresso-blended chilled milk coffee crowned with a creamy scoop of vanilla ice cream and chocolate drizzle.',
      imageUrl: '/images/food/coffee.jpg',
      isVegetarian: true,
      isFeatured: true,
      isAvailable: true,
    },
    {
      foodCode: 104,
      name: 'Mysore Masala Dosa',
      category: 'South Indian',
      station: 'Dosa Counter',
      price: 95.00,
      description: 'Golden crisp fermented crepe smeared with fiery Mysore red garlic chutney, stuffed with spiced potato masala, served with sambar & coconut chutney.',
      imageUrl: '/images/food/dosa.jpg',
      isVegetarian: true,
      isFeatured: true,
      isAvailable: true,
    },
    {
      foodCode: 105,
      name: 'Veg Hakka Noodles',
      category: 'Chinese',
      station: 'Chinese Wok',
      price: 120.00,
      description: 'Wok-tossed noodles stir-fried with julienned cabbage, carrots, capsicum, spring onions, and authentic soy-garlic seasoning.',
      imageUrl: '/images/food/noodles.jpg',
      isVegetarian: true,
      isFeatured: false,
      isAvailable: true,
    },
    {
      foodCode: 106,
      name: 'Peri Peri French Fries',
      category: 'Snacks',
      station: 'Snack Counter',
      price: 70.00,
      description: 'Double-fried golden potato fries dusted in tangy African peri-peri spice blend, served hot with creamy dip.',
      imageUrl: '/images/food/fries.jpg',
      isVegetarian: true,
      isFeatured: false,
      isAvailable: true,
    },
    {
      foodCode: 107,
      name: 'Mango Smoothie',
      category: 'Beverages',
      station: 'Beverage Counter',
      price: 85.00,
      description: 'Velvety Alphonso mango pulp blended with chilled yogurt and a hint of cardamom for an instant tropical refresher.',
      imageUrl: '/images/food/smoothie.jpg',
      isVegetarian: true,
      isFeatured: false,
      isAvailable: true,
    },
    {
      foodCode: 108,
      name: 'Special Veg Biryani',
      category: 'Meals',
      station: 'Meals Counter',
      price: 150.00,
      description: 'Fragrant long-grain basmati rice slow-cooked with saffron, garden vegetables, mint, and aromatic dum spices, paired with cooling raita.',
      imageUrl: '/images/food/biryani.jpg',
      isVegetarian: true,
      isFeatured: true,
      isAvailable: true,
    },
    {
      foodCode: 109,
      name: 'Crispy Chicken Zinger Burger',
      category: 'Fast Food',
      station: 'Burger Station',
      price: 130.00,
      description: 'Crunchy buttermilk-fried chicken fillet layered with sharp cheddar, iceberg lettuce, and smoky chipotle mayo inside a brioche bun.',
      imageUrl: '/images/food/chicken-burger.jpg',
      isVegetarian: false,
      isFeatured: true,
      isAvailable: true,
    },
    {
      foodCode: 110,
      name: 'Farm Fresh Margherita Pizza',
      category: 'Fast Food',
      station: 'Pizza Station',
      price: 160.00,
      description: 'Wood-fired Neapolitan crust topped with tangy San Marzano tomato sauce, bubbling buffalo mozzarella, and fresh sweet basil.',
      imageUrl: '/images/food/margherita.jpg',
      isVegetarian: true,
      isFeatured: false,
      isAvailable: true,
    },
    {
      foodCode: 111,
      name: 'Loaded Cheese Pav Bhaji',
      category: 'Snacks',
      station: 'Snack Counter',
      price: 110.00,
      description: 'Velvety slow-simmered spiced vegetable bhaji crowned with Amul butter and cheddar alongside two crisp toasted pav buns.',
      imageUrl: '/images/food/pav-bhaji.jpg',
      isVegetarian: true,
      isFeatured: true,
      isAvailable: true,
    },
    {
      foodCode: 112,
      name: 'Chilli Paneer Dry',
      category: 'Chinese',
      station: 'Chinese Wok',
      price: 145.00,
      description: 'Golden crisp malai paneer cubes wok-tossed with bell peppers, spring onions, charred garlic, and fiery soy chilli glaze.',
      imageUrl: '/images/food/chilli-paneer.jpg',
      isVegetarian: true,
      isFeatured: true,
      isAvailable: true,
    },
    {
      foodCode: 113,
      name: 'Butter Idli Sambar Platter',
      category: 'South Indian',
      station: 'Dosa Counter',
      price: 60.00,
      description: 'Three pillowy steamed rice cakes finished with clarified butter, served alongside steaming drumstick sambar and coconut chutney.',
      imageUrl: '/images/food/idli-sambar.jpg',
      isVegetarian: true,
      isFeatured: false,
      isAvailable: true,
    },
    {
      foodCode: 114,
      name: 'Veg Manchurian Gravy',
      category: 'Chinese',
      station: 'Chinese Wok',
      price: 135.00,
      description: 'Crisp vegetable kofta balls simmered in a rich Indo-Chinese roasted garlic, soy, and ginger sauce garnished with scallions.',
      imageUrl: '/images/food/manchurian.jpg',
      isVegetarian: true,
      isFeatured: false,
      isAvailable: true,
    },
    {
      foodCode: 115,
      name: 'Belgian Dark Chocolate Shake',
      category: 'Beverages',
      station: 'Beverage Counter',
      price: 95.00,
      description: 'Thick stone-churned cocoa & Belgian dark chocolate shake crowned with whipped cream and chocolate curls.',
      imageUrl: '/images/food/chocolate-shake.jpg',
      isVegetarian: true,
      isFeatured: false,
      isAvailable: true,
    },
    {
      foodCode: 116,
      name: 'Hyderabadi Chicken Dum Biryani',
      category: 'Meals',
      station: 'Meals Counter',
      price: 190.00,
      description: 'Saffron-infused royal basmati rice slow-cooked on dum with tender marinated chicken, caramelized onions, mint, and cooling burani raita.',
      imageUrl: '/images/food/chicken-biryani.jpg',
      isVegetarian: false,
      isFeatured: true,
      isAvailable: true,
    },
  ];

  const foodMap = {};
  for (const item of foodItemsData) {
    const record = await prisma.foodItem.upsert({
      where: { foodCode: item.foodCode },
      update: {
        name: item.name,
        description: item.description,
        price: item.price,
        imageUrl: item.imageUrl,
        isVegetarian: item.isVegetarian,
        isFeatured: item.isFeatured,
        isAvailable: item.isAvailable,
        categoryId: categoryMap[item.category].id,
        stationId: stationMap[item.station].id,
      },
      create: {
        foodCode: item.foodCode,
        name: item.name,
        description: item.description,
        price: item.price,
        imageUrl: item.imageUrl,
        isVegetarian: item.isVegetarian,
        isFeatured: item.isFeatured,
        isAvailable: item.isAvailable,
        categoryId: categoryMap[item.category].id,
        stationId: stationMap[item.station].id,
      },
    });
    foodMap[item.foodCode] = record;
  }

  // 7. Seed Initial Demo Orders (only if orders table is empty)
  const existingOrdersCount = await prisma.order.count();
  if (existingOrdersCount === 0) {
    const demoCustomer = seededUsers['customer@canteen.local'];
    const cashierUser = seededUsers['cashier@canteen.local'];
    const kitchenUser = seededUsers['kitchen@canteen.local'];

    const demoOrders = [
      {
        customerId: demoCustomer.id,
        createdById: demoCustomer.id,
        customerName: 'Demo Student Diner',
        customerPhone: '9876500004',
        orderType: 'NORMAL',
        priority: 3,
        status: 'COMPLETED',
        paymentMethod: 'CASH_AT_COUNTER',
        paymentStatus: 'PAID',
        items: [
          { foodCode: 101, qty: 2 },
          { foodCode: 103, qty: 1 },
        ],
        hoursAgo: 3,
      },
      {
        customerId: demoCustomer.id,
        createdById: cashierUser.id,
        customerName: 'Campus Guest - Table 4',
        customerPhone: '9823400011',
        orderType: 'EXPRESS',
        priority: 2,
        status: 'PREPARING',
        paymentMethod: 'CASH_AT_COUNTER',
        paymentStatus: 'PAID',
        items: [{ foodCode: 104, qty: 2 }],
        hoursAgo: 0.4,
      },
      {
        customerId: demoCustomer.id,
        createdById: demoCustomer.id,
        customerName: 'Demo Student Diner',
        customerPhone: '9876500004',
        orderType: 'VIP',
        priority: 1,
        status: 'PENDING',
        paymentMethod: 'PAY_AT_PICKUP',
        paymentStatus: 'PENDING',
        items: [
          { foodCode: 102, qty: 1 },
          { foodCode: 106, qty: 1 },
        ],
        hoursAgo: 0.15,
      },
      {
        customerId: null,
        createdById: cashierUser.id,
        customerName: 'Faculty Lounge Order',
        customerPhone: '9898900022',
        orderType: 'NORMAL',
        priority: 3,
        status: 'READY',
        paymentMethod: 'PAY_AT_PICKUP',
        paymentStatus: 'PENDING',
        items: [
          { foodCode: 105, qty: 1 },
          { foodCode: 107, qty: 1 },
        ],
        hoursAgo: 0.25,
      },
    ];

    for (const d of demoOrders) {
      let subtotal = 0;
      const itemRecords = d.items.map((it) => {
        const food = foodMap[it.foodCode];
        const unitPrice = Number(food.price);
        const itemSub = Number((unitPrice * it.qty).toFixed(2));
        subtotal += itemSub;
        return {
          foodItemId: food.id,
          itemName: food.name,
          itemCategory: Object.keys(categoryMap).find((k) => categoryMap[k].id === food.categoryId) || 'General',
          stationName: Object.keys(stationMap).find((k) => stationMap[k].id === food.stationId) || 'Main Kitchen',
          unitPrice,
          quantity: it.qty,
          subtotal: itemSub,
        };
      });

      const gstRate = 5.00;
      const gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
      const totalAmount = Number((subtotal + gstAmount).toFixed(2));
      const createdAt = new Date(Date.now() - d.hoursAgo * 3600 * 1000);

      const history = [{ toStatus: 'PENDING', fromStatus: null, changedById: d.createdById, note: 'Order placed', createdAt }];
      if (d.status === 'PREPARING' || d.status === 'READY' || d.status === 'COMPLETED') {
        history.push({ toStatus: 'PREPARING', fromStatus: 'PENDING', changedById: kitchenUser.id, note: 'Started kitchen preparation', createdAt: new Date(createdAt.getTime() + 120000) });
      }
      if (d.status === 'READY' || d.status === 'COMPLETED') {
        history.push({ toStatus: 'READY', fromStatus: 'PREPARING', changedById: kitchenUser.id, note: 'Order ready at pickup counter', createdAt: new Date(createdAt.getTime() + 300000) });
      }
      if (d.status === 'COMPLETED') {
        history.push({ toStatus: 'COMPLETED', fromStatus: 'READY', changedById: kitchenUser.id, note: 'Picked up by customer', createdAt: new Date(createdAt.getTime() + 420000) });
      }

      await prisma.order.create({
        data: {
          customerId: d.customerId,
          createdById: d.createdById,
          customerName: d.customerName,
          customerPhone: d.customerPhone,
          orderType: d.orderType,
          priority: d.priority,
          status: d.status,
          subtotal,
          gstRate,
          gstAmount,
          totalAmount,
          createdAt,
          items: { create: itemRecords },
          payment: {
            create: {
              method: d.paymentMethod,
              status: d.paymentStatus,
              amount: totalAmount,
              paidAt: d.paymentStatus === 'PAID' ? createdAt : null,
              updatedById: d.paymentStatus === 'PAID' ? cashierUser.id : null,
            },
          },
          statusHistory: { create: history },
        },
      });
    }

    // Set order_number sequence to start nicely after seeded orders (e.g. next is 505 if desired, or keep clean serial starting from 501)
    await prisma.$executeRawUnsafe(`
      DO $$
      DECLARE max_num INT;
      BEGIN
        SELECT COALESCE(MAX(order_number), 500) INTO max_num FROM orders;
        IF max_num < 500 THEN
          UPDATE orders SET order_number = order_number + 500;
          PERFORM setval(pg_get_serial_sequence('orders', 'order_number'), 500 + max_num);
        END IF;
      END $$;
    `);
  }

  // 8. Seed Inventory Items & Initial Stock Movements (if empty)
  const existingInvCount = await prisma.inventoryItem.count();
  if (existingInvCount === 0) {
    const adminUser = seededUsers[process.env.ADMIN_EMAIL || 'admin@canteen.local'];
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const seedInventory = [
      {
        sku: 'ING-BUN-01',
        name: 'Brioche Burger Buns',
        category: 'Bakery',
        unit: 'pcs',
        currentStock: 140,
        minStock: 40,
        maxStock: 250,
        unitCost: 8.5,
        supplierName: 'Golden Crust Bakery',
        expiryDate: new Date(now + 4 * dayMs), // Near expiry alert
      },
      {
        sku: 'ING-PNR-02',
        name: 'Fresh Malai Paneer Block',
        category: 'Dairy',
        unit: 'kg',
        currentStock: 6.5, // Low stock warning
        minStock: 10,
        maxStock: 40,
        unitCost: 340,
        supplierName: 'Amul Campus Dairy',
        expiryDate: new Date(now + 3 * dayMs), // Near expiry alert
      },
      {
        sku: 'ING-PIZ-03',
        name: 'Wood-Fired Pizza Dough Base',
        category: 'Bakery',
        unit: 'pcs',
        currentStock: 85,
        minStock: 30,
        maxStock: 160,
        unitCost: 22,
        supplierName: 'Artisan Dough Co.',
        expiryDate: new Date(now + 12 * dayMs),
      },
      {
        sku: 'ING-COF-04',
        name: 'Single-Origin Espresso Beans',
        category: 'Beverages',
        unit: 'kg',
        currentStock: 3.2, // Low stock warning
        minStock: 5,
        maxStock: 25,
        unitCost: 920,
        supplierName: 'Chikmagalur Roasters',
        expiryDate: new Date(now + 60 * dayMs),
      },
      {
        sku: 'ING-DOS-05',
        name: 'Fermented Dosa Batter',
        category: 'South Indian',
        unit: 'L',
        currentStock: 28,
        minStock: 12,
        maxStock: 60,
        unitCost: 75,
        supplierName: 'FreshMill Kitchens',
        expiryDate: new Date(now + 2 * dayMs), // Near expiry alert
      },
      {
        sku: 'ING-NDL-06',
        name: 'Hakka Noodles Packs',
        category: 'Dry Goods',
        unit: 'kg',
        currentStock: 34,
        minStock: 10,
        maxStock: 80,
        unitCost: 110,
        supplierName: 'Dragon Pantry Supply',
        expiryDate: new Date(now + 90 * dayMs),
      },
      {
        sku: 'ING-FRY-07',
        name: 'Frozen Crisp Potato Fries',
        category: 'Frozen',
        unit: 'kg',
        currentStock: 42,
        minStock: 15,
        maxStock: 100,
        unitCost: 145,
        supplierName: 'FrostBite Foods',
        expiryDate: new Date(now + 45 * dayMs),
      },
      {
        sku: 'ING-RIC-08',
        name: 'Aged Royal Basmati Rice',
        category: 'Dry Goods',
        unit: 'kg',
        currentStock: 58,
        minStock: 20,
        maxStock: 120,
        unitCost: 125,
        supplierName: 'Heritage Grains Ltd',
        expiryDate: new Date(now + 120 * dayMs),
      },
    ];

    for (const inv of seedInventory) {
      await prisma.inventoryItem.create({
        data: {
          ...inv,
          organizationId: orgsMap.MAIN_CAMPUS.id,
          movements: {
            create: {
              type: 'RESTOCK',
              quantityChange: inv.currentStock,
              previousStock: 0,
              newStock: inv.currentStock,
              note: 'Initial kitchen opening stock',
              performedById: adminUser?.id || null,
            },
          },
        },
      });
    }
  }

  console.log('Seed completed successfully!');
}

seed()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
