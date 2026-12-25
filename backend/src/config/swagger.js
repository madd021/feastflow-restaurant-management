const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Food Court & Canteen Order Management System API',
      version: '1.0.0',
      description:
        'Full-Stack REST API powered by PostgreSQL, Prisma ORM, Socket.IO, and classic Data Structures (Linked List, Queue, Priority Queue, Stack, BST, Graph).',
      contact: {
        name: 'Patel Madhav Vaibhavkumar (ADT26COMM0727)',
      },
    },
    servers: [
      { url: '/api', description: 'API Base Path' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    paths: {
      '/health': { get: { summary: 'Health & Database Connectivity Check', tags: ['System'], responses: { 200: { description: 'Healthy' } } } },
      '/auth/register': { post: { summary: 'Register customer account', tags: ['Auth'], responses: { 201: { description: 'Registered' } } } },
      '/auth/login': { post: { summary: 'Authenticate user & issue JWT', tags: ['Auth'], responses: { 200: { description: 'Authenticated' } } } },
      '/auth/me': { get: { summary: 'Get authenticated profile', tags: ['Auth'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'User profile' } } } },
      '/menu': {
        get: { summary: 'List food menu items with search, filter, sort & pagination', tags: ['Menu'], responses: { 200: { description: 'Menu items' } } },
        post: { summary: 'Create food item (ADMIN)', tags: ['Menu'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
      },
      '/orders': {
        get: { summary: 'List orders (role-filtered)', tags: ['Orders'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Orders list' } } },
        post: { summary: 'Place order with GST calculation in DB transaction', tags: ['Orders'], security: [{ bearerAuth: [] }], responses: { 201: { description: 'Order created' } } },
      },
      '/orders/{id}/status': {
        patch: { summary: 'Update kitchen preparation status', tags: ['Orders'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Status updated' } } },
      },
      '/orders/{id}/cancel': {
        post: { summary: 'Cancel order with reason', tags: ['Orders'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Order cancelled' } } },
      },
      '/payments/{id}/status': {
        patch: { summary: 'Update payment status (CASHIER / ADMIN)', tags: ['Payments'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Payment updated' } } },
      },
      '/analytics/dashboard': {
        get: { summary: 'Admin KPI dashboard metrics from PostgreSQL', tags: ['Analytics'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'KPI metrics' } } },
      },
      '/dsa/overview': {
        get: { summary: 'Live Linked List, Queue, Priority Queue, Stack, BST & Graph data', tags: ['DSA Lab'], security: [{ bearerAuth: [] }], responses: { 200: { description: 'Live DSA structures' } } },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
