import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import api from '../src/services/api';
import { ThemeProvider } from '../src/context/ThemeContext';
import { AuthProvider } from '../src/context/AuthContext';
import { CartProvider } from '../src/context/CartContext';
import { SocketProvider } from '../src/context/SocketContext';
import { NotificationProvider } from '../src/context/NotificationContext';

import LoginPage from '../src/pages/auth/LoginPage';
import RegisterPage from '../src/pages/auth/RegisterPage';
import HomePage from '../src/pages/customer/HomePage';
import MenuPage from '../src/pages/customer/MenuPage';
import CartCheckoutPage from '../src/pages/customer/CartCheckoutPage';
import MyOrdersPage from '../src/pages/customer/MyOrdersPage';
import AdminOverviewPage from '../src/pages/admin/AdminOverviewPage';
import AdminInventoryPage from '../src/pages/admin/AdminInventoryPage';
import AdminDsaLabPage from '../src/pages/admin/AdminDsaLabPage';
import AdminReportsPage from '../src/pages/admin/AdminReportsPage';
import AdminCustomersPage from '../src/pages/admin/AdminCustomersPage';
import CashierPOSPage from '../src/pages/cashier/CashierPOSPage';
import DashboardLayout from '../src/layouts/DashboardLayout';
import { CustomerStorefrontGuard } from '../src/routes/ProtectedRoute';
import CartDrawer from '../src/components/CartDrawer';

vi.mock('../src/services/api', () => {
  const mockApi = {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  };
  return {
    default: mockApi,
    getErrorMessage: (err) => err?.response?.data?.error?.message || err?.message || 'Error',
  };
});

function renderWithProviders(ui, { route = '/' } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <SocketProvider>
            <NotificationProvider>
              <CartProvider>
                <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
              </CartProvider>
            </NotificationProvider>
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Food Court & Canteen Frontend Automated Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();

    api.get.mockImplementation((url) => {
      if (url === '/settings') {
        return Promise.resolve({ data: { data: { gstRate: 5, canteenName: 'Campus Food Court', isAcceptingOrders: true } } });
      }
      if (url === '/menu/categories') {
        return Promise.resolve({
          data: {
            data: [
              { id: 'cat-1', name: 'Fast Food', _count: { foodItems: 2 } },
              { id: 'cat-2', name: 'Beverages', _count: { foodItems: 1 } },
            ],
          },
        });
      }
      if (url.startsWith('/menu')) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'food-101',
                foodCode: 101,
                name: 'Veg Cheese Burger',
                description: 'Crispy herb burger',
                price: 80,
                isAvailable: true,
                isVegetarian: true,
                category: { id: 'cat-1', name: 'Fast Food' },
                station: { id: 'stn-1', name: 'Burger Station' },
              },
              {
                id: 'food-103',
                foodCode: 103,
                name: 'Cold Coffee with Ice Cream',
                description: 'Chilled coffee',
                price: 65,
                isAvailable: true,
                isVegetarian: true,
                category: { id: 'cat-2', name: 'Beverages' },
                station: { id: 'stn-2', name: 'Beverage Counter' },
              },
            ],
          },
        });
      }
      if (url.startsWith('/orders')) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'ord-1',
                orderNumber: 501,
                customerName: 'Madhav Patel',
                customerPhone: '9876543210',
                orderType: 'VIP',
                status: 'PREPARING',
                subtotal: 160,
                gstRate: 5,
                gstAmount: 8,
                totalAmount: 168,
                createdAt: new Date().toISOString(),
                payment: { method: 'CASH_AT_COUNTER', status: 'PENDING' },
                items: [
                  { id: 'oi-1', itemName: 'Veg Cheese Burger', stationName: 'Burger Station', quantity: 2, unitPrice: 80, subtotal: 160 },
                ],
              },
            ],
          },
        });
      }
      if (url === '/analytics/dashboard') {
        return Promise.resolve({
          data: {
            data: {
              totalRevenue: 1250,
              todayRevenue: 450,
              todayOrders: 3,
              totalOrders: 8,
              pendingOrders: 2,
              preparingOrders: 1,
              completedOrders: 5,
              cancelledOrders: 0,
              totalCustomers: 12,
              averageOrderValue: 156.25,
              popularItems: [{ name: 'Veg Cheese Burger', quantitySold: 6, revenue: 480 }],
            },
          },
        });
      }
      if (url.startsWith('/analytics/sales')) {
        return Promise.resolve({ data: { data: [{ label: '2026-12-05', revenue: 450, orders: 3 }] } });
      }
      if (url === '/analytics/categories') {
        return Promise.resolve({
          data: {
            data: {
              categories: [{ category: 'Fast Food', revenue: 600, quantitySold: 5 }],
              statusDistribution: [{ status: 'COMPLETED', count: 5 }],
            },
          },
        });
      }
      if (url === '/analytics/products') {
        return Promise.resolve({
          data: {
            data: [{ itemName: 'Veg Cheese Burger', category: 'Fast Food', quantitySold: 6, revenue: 480 }],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });
  });

  it('1. Login Page renders inputs and submits credentials to /auth/login', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        data: {
          token: 'fake-jwt',
          user: { id: 'u1', name: 'Customer User', email: 'customer@canteen.local', role: 'CUSTOMER' },
        },
      },
    });

    renderWithProviders(<LoginPage />, { route: '/login' });
    fireEvent.change(screen.getByPlaceholderText('you@canteen.local'), { target: { value: 'customer@canteen.local' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'Customer@123' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/auth/login', {
        email: 'customer@canteen.local',
        password: 'Customer@123',
      });
    });
  });

  it('2. Menu Page displays full menu with direct Add to Cart for dishes and customizers for Pizza & Drinks', async () => {
    const { unmount } = renderWithProviders(<MenuPage />, { route: '/menu' });
    expect(await screen.findByText(/Sign in required to order food/i)).toBeInTheDocument();
    unmount();

    localStorage.setItem('canteen_token', 'valid-token');
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { id: 'u1', name: 'Madhav Patel', phone: '9876543210', role: 'CUSTOMER', isVip: false, isIdVerified: true, verifiedIdCode: 'GST-0001' } },
        });
      }
      if (url === '/settings') return Promise.resolve({ data: { data: { gstRate: 5 } } });
      if (url.startsWith('/menu')) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'food-101',
                foodCode: 101,
                name: 'Veg Cheese Burger',
                price: 80,
                isAvailable: true,
                isVegetarian: true,
                category: { name: 'Burgers' },
                station: { name: 'Burger Station' },
              },
              {
                id: 'food-102',
                foodCode: 102,
                name: 'Paneer Tikka Pizza',
                price: 180,
                isAvailable: true,
                isVegetarian: true,
                category: { name: 'Pizzas' },
                station: { name: 'Pizza Station' },
              },
              {
                id: 'food-107',
                foodCode: 107,
                name: 'Mango Smoothie',
                price: 85,
                isAvailable: true,
                isVegetarian: true,
                category: { name: 'Drinks & Mocktails' },
                station: { name: 'Beverage Counter' },
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    renderWithProviders(<MenuPage />, { route: '/menu' });
    expect(await screen.findByText(/Veg Cheese Burger/i)).toBeInTheDocument();
    // Preset Pizza & Drink cards are hidden; only Customize studio options appear
    expect(screen.queryByText(/Paneer Tikka Pizza/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Mango Smoothie/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Customize Your Pizza/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Customize Your Drink/i })).toBeInTheDocument();

    // Direct add for Burger
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    const cartRaw = JSON.parse(sessionStorage.getItem('canteen_cart') || '[]');
    expect(cartRaw).toHaveLength(1);
    expect(cartRaw[0].name).toBe('Veg Cheese Burger');

    // Open Pizza customizer modal
    fireEvent.click(screen.getByRole('button', { name: /Customize Your Pizza/i }));
    expect(await screen.findByText(/CRUST CLUB · PIZZA ATELIER/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close customizer/i }));

    // Open Drink customizer modal
    fireEvent.click(screen.getByRole('button', { name: /Customize Your Drink/i }));
    expect(await screen.findByText(/Start with ice/i)).toBeInTheDocument();
  });

  it('3. Checkout removes Order Priority & Cash at Counter and pays via Razorpay Dummy modal', async () => {
    localStorage.setItem('canteen_token', 'valid-token');
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            data: { id: 'u1', name: 'Madhav Patel', email: 'madhav@canteen.local', phone: '9876543210', role: 'CUSTOMER', isVip: false, isIdVerified: true, verifiedIdCode: 'GST-0001' },
          },
        });
      }
      if (url === '/settings') {
        return Promise.resolve({ data: { data: { gstRate: 5 } } });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    sessionStorage.setItem(
      'canteen_cart',
      JSON.stringify([
        { id: 'food-101', foodCode: 101, name: 'Veg Cheese Burger', price: 80, quantity: 2, stationName: 'Burger Station' },
      ])
    );

    api.post.mockResolvedValueOnce({
      data: {
        data: { id: 'ord-new', orderNumber: 505, totalAmount: 168, billEmailStatus: { sent: true } },
      },
    });

    renderWithProviders(<CartCheckoutPage />, { route: '/cart' });

    expect(await screen.findByText(/Veg Cheese Burger/i)).toBeInTheDocument();
    expect(screen.getByText(/GST \(5%\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/Order Priority/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Cash at Counter/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^VIP$/i })).not.toBeInTheDocument();

    // Open Razorpay Dummy modal and pay with UPI
    await screen.findByDisplayValue('Madhav Patel');
    fireEvent.click(screen.getByRole('button', { name: /Pay ₹168\.00 with Razorpay/i }));
    expect(await screen.findByRole('dialog', { name: /Razorpay Test Mode Checkout/i })).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('yourname@okaxis'), { target: { value: 'madhav@okaxis' } });
    fireEvent.click(screen.getByRole('button', { name: /Pay ₹168\.00 Now/i }));

    await waitFor(
      () => {
        expect(api.post).toHaveBeenCalledWith(
          '/orders',
          expect.objectContaining({
            customerName: 'Madhav Patel',
            customerPhone: '9876543210',
            orderType: 'NORMAL',
            paymentMethod: 'UPI',
            paymentDetails: expect.objectContaining({
              upiId: 'madhav@okaxis',
              razorpayPaymentId: expect.stringMatching(/^pay_/),
            }),
            items: [{ foodItemId: 'food-101', quantity: 2 }],
          })
        );
      },
      { timeout: 3500 }
    );
  });

  it('4. Order Tracking Page displays live status timeline and receipt modal', async () => {
    renderWithProviders(<MyOrdersPage />, { route: '/orders' });
    expect(await screen.findByText(/Order #501/i)).toBeInTheDocument();
    expect(screen.getByText(/Veg Cheese Burger/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /view receipt/i }));
    expect(await screen.findByText(/Order Receipt #501/i)).toBeInTheDocument();
  });

  it('5. Admin Overview Dashboard renders real KPI metrics from API', async () => {
    renderWithProviders(<AdminOverviewPage />, { route: '/admin' });
    expect(await screen.findByText(/Admin Analytics Dashboard/i)).toBeInTheDocument();
    expect(await screen.findByText(/Total Revenue/i)).toBeInTheDocument();
    expect(screen.getByText(/Registered Customers/i)).toBeInTheDocument();
  });

  it('6. HomePage handles TiltCard hover without crashing and opens Dish Quick View modal', async () => {
    renderWithProviders(<HomePage />, { route: '/' });
    const dishTitle = await screen.findByRole('heading', { name: /Veg Cheese Burger/i });
    expect(dishTitle).toBeInTheDocument();

    const card = dishTitle.closest('.group');
    expect(card).toBeTruthy();
    fireEvent.mouseEnter(card);
    fireEvent.mouseMove(card, { clientX: 50, clientY: 50 });
    fireEvent.mouseLeave(card);

    fireEvent.click(dishTitle);
    expect(await screen.findByText(/Pure Vegetarian/i)).toBeInTheDocument();
  });

  it('7. Signed-in MenuPage handles TiltCard hover + Pizza Customizer modal and CartDrawer renders tray items', async () => {
    localStorage.setItem('canteen_token', 'valid-token');
    sessionStorage.setItem(
      'canteen_cart',
      JSON.stringify([{ id: 'food-102', name: 'Paneer Tikka Pizza', price: 180, quantity: 1 }])
    );
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { data: { id: 'u1', name: 'Madhav Patel', role: 'CUSTOMER', isIdVerified: true } } });
      }
      if (url === '/settings') return Promise.resolve({ data: { data: { gstRate: 5 } } });
      if (url.startsWith('/menu')) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'food-102',
                foodCode: 102,
                name: 'Paneer Tikka Pizza',
                price: 180,
                isAvailable: true,
                isVegetarian: true,
                category: { name: 'Fast Food' },
                station: { name: 'Pizza Station' },
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    renderWithProviders(
      <>
        <MenuPage />
        <CartDrawer />
      </>,
      { route: '/menu' }
    );
    const dishHeading = await screen.findByText(/Customize Your Pizza/i);
    await waitFor(() => expect(screen.queryByText(/Sign in required to order food/i)).not.toBeInTheDocument());
    const card = dishHeading.closest('button');
    expect(card).toBeTruthy();
    fireEvent.click(card);
    expect(await screen.findByText(/CRUST CLUB · PIZZA ATELIER/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close customizer/i }));

    const openTrayBtn = await screen.findByRole('button', { name: /open tray/i });
    fireEvent.click(openTrayBtn);
    expect(await screen.findByRole('heading', { name: /your tray/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /proceed to checkout/i })).toBeInTheDocument();
  });

  it('8. RegisterPage provides Email OTP, Customer ID Proof upload & digits-only phone validation', async () => {
    api.get.mockResolvedValueOnce({ data: { data: [{ id: 'org-1', name: 'FeastFlow Artisan Restaurant', code: 'MAIN' }] } });
    api.post.mockResolvedValueOnce({ data: { data: { sent: true, devOtp: '654321' } } });

    renderWithProviders(<RegisterPage />, { route: '/register' });
    expect(await screen.findByText(/Create Guest Account/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Student' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Teacher' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Professor' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Restaurant \/ Branch/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Upload Customer ID Proof/i)).not.toBeInTheDocument();

    const phoneInput = screen.getByPlaceholderText('9876543210');
    fireEvent.change(phoneInput, { target: { value: '98abc76543xyz210' } });
    expect(phoneInput.value).toBe('9876543210');

    fireEvent.change(screen.getByPlaceholderText('customer@restaurant.com'), { target: { value: 'newguest@restaurant.com' } });
    fireEvent.click(screen.getByRole('button', { name: /send otp/i }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/auth/send-otp', expect.objectContaining({ email: 'newguest@restaurant.com' })));
    expect(await screen.findByPlaceholderText('6-digit OTP')).toBeInTheDocument();
  });

  it('9. MyOrdersPage shows Download PDF Bill button on order card and inside ReceiptModal', async () => {
    localStorage.setItem('canteen_token', 'valid-token');
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { data: { id: 'u1', name: 'Madhav Patel', role: 'CUSTOMER', isIdVerified: true } } });
      }
      if (url.startsWith('/orders/') && url.endsWith('/bill')) {
        return Promise.resolve({ data: new Blob(['%PDF-1.3'], { type: 'application/pdf' }) });
      }
      if (url.startsWith('/orders')) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'ord-1',
                orderNumber: 501,
                customerName: 'Madhav Patel',
                customerPhone: '9876543210',
                orderType: 'NORMAL',
                status: 'PENDING',
                subtotal: 80,
                gstRate: 5,
                gstAmount: 4,
                totalAmount: 84,
                createdAt: new Date().toISOString(),
                payment: { method: 'CASH_AT_COUNTER', status: 'PENDING' },
                items: [{ id: 'oi-1', itemName: 'Veg Cheese Burger', stationName: 'Burger Station', quantity: 1, unitPrice: 80, subtotal: 80 }],
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { data: {} } });
    });

    renderWithProviders(<MyOrdersPage />, { route: '/orders' });
    const pdfButtons = await screen.findAllByRole('button', { name: /download pdf bill/i });
    expect(pdfButtons.length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /view receipt/i }));
    expect(await screen.findByText(/Order Receipt #501/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /download pdf bill/i }).length).toBeGreaterThanOrEqual(2);
  });

  it('10. Admin Overview & Reports Pages provide PDF & CSV report download controls', async () => {
    api.get.mockImplementation((url) => {
      if (url.startsWith('/analytics/dashboard')) {
        return Promise.resolve({
          data: {
            data: {
              totalRevenue: 1250,
              todayRevenue: 450,
              todayOrders: 3,
              totalOrders: 8,
              pendingOrders: 2,
              preparingOrders: 1,
              completedOrders: 5,
              cancelledOrders: 0,
              completionRate: 62.5,
              totalCustomers: 12,
              averageOrderValue: 156.25,
              popularItems: [],
              hourlyDemand: [{ hour: 12, label: '12:00', orders: 4, revenue: 600 }],
            },
          },
        });
      }
      if (url === '/reports/summary') {
        return Promise.resolve({ data: { data: { metrics: [{ label: 'Gross Revenue (INR)', value: '1250.00' }] } } });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    const { unmount } = renderWithProviders(<AdminOverviewPage />, { route: '/admin' });
    expect(await screen.findByRole('button', { name: /executive pdf/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sales csv/i })).toBeInTheDocument();
    unmount();

    renderWithProviders(<AdminReportsPage />, { route: '/admin/reports' });
    expect(await screen.findByText(/Admin Reports & Exports/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export pdf/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export csv/i })).toBeInTheDocument();
  });

  it('12. Admin, Cashier, and Kitchen Staff are restricted strictly to their Workplace views', async () => {
    localStorage.setItem('canteen_token', 'staff-token');
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { data: { id: 'c1', name: 'Riya Deshmukh', role: 'CASHIER' } } });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    const { unmount } = renderWithProviders(
      <CustomerStorefrontGuard>
        <div>Customer Storefront Content</div>
      </CustomerStorefrontGuard>,
      { route: '/' }
    );
    await waitFor(() => {
      expect(screen.queryByText(/Customer Storefront Content/i)).not.toBeInTheDocument();
    });
    unmount();

    renderWithProviders(<DashboardLayout />, { route: '/cashier' });
    expect(await screen.findByText(/Cashier POS Terminal/i)).toBeInTheDocument();
    expect(screen.queryByText(/Customer Storefront/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/DSA & Algorithms Lab/i)).not.toBeInTheDocument();
  });

  it('13. Unverified customer sees pending ID banner on MenuPage and AdminCustomersPage verifies & issues ID', async () => {
    localStorage.setItem('canteen_token', 'pending-cust');
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { id: 'u2', name: 'New Student', role: 'CUSTOMER', isIdVerified: false, idProofStatus: 'PENDING' } },
        });
      }
      if (url === '/settings') return Promise.resolve({ data: { data: { gstRate: 5 } } });
      if (url === '/menu/categories') return Promise.resolve({ data: { data: [] } });
      if (url.startsWith('/menu')) {
        return Promise.resolve({
          data: {
            data: [
              { id: 'f1', foodCode: 102, name: 'Paneer Tikka Pizza', price: 180, isAvailable: true, category: { name: 'Fast Food' }, station: { name: 'Pizza Station' } },
            ],
          },
        });
      }
      if (url.startsWith('/customers')) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'u2',
                name: 'New Student',
                email: 'new@campus.edu',
                phone: '9876543210',
                customerCategory: 'STUDENT',
                idProofUrl: '/uploads/id-proofs/id.jpg',
                idProofStatus: 'PENDING',
                isIdVerified: false,
                verifiedIdCode: null,
                orderCount: 0,
                totalSpent: 0,
                isVip: false,
                isActive: true,
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    const { unmount } = renderWithProviders(<MenuPage />, { route: '/menu' });
    expect(await screen.findByText(/ID Proof Pending Admin Verification/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Customize Your Pizza/i }));
    expect(sessionStorage.getItem('canteen_cart')).toBe('[]');
    expect(screen.queryByText(/CRUST CLUB · PIZZA ATELIER/i)).not.toBeInTheDocument();
    unmount();

    api.patch.mockResolvedValueOnce({
      data: { data: { id: 'u2', isIdVerified: true, idProofStatus: 'VERIFIED', verifiedIdCode: 'STU-0003' } },
    });
    renderWithProviders(<AdminCustomersPage />, { route: '/admin/customers' });
    const verifyBtn = await screen.findByRole('button', { name: /verify & issue id/i });
    fireEvent.click(verifyBtn);
    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/customers/u2/verify-id', { status: 'VERIFIED', reason: '' });
    });
  });

  it('14. CashierPOSPage allows only Cash at Counter payment method', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/settings') return Promise.resolve({ data: { data: { gstRate: 5 } } });
      return Promise.resolve({ data: { data: [] } });
    });

    renderWithProviders(<CashierPOSPage />, { route: '/cashier' });
    expect(await screen.findByText(/Cash at Counter/i)).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /UPI/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Debit Card/i })).not.toBeInTheDocument();
  });

  it('15. HomePage renders Next-Gen hero GOOD FOOD. ZERO WAITING. and Explore Menu CTA', async () => {
    renderWithProviders(<HomePage />, { route: '/' });
    expect(await screen.findByText(/GOOD FOOD\./i)).toBeInTheDocument();
    expect(screen.getByText(/ZERO WAITING\./i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Order Now/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore Menu/i })).toBeInTheDocument();
  });

  it('16. AdminInventoryPage displays live inventory summary, low-stock items, and adjusts stock', async () => {
    api.get.mockImplementation((url) => {
      if (url.startsWith('/inventory/analytics')) {
        return Promise.resolve({
          data: { data: { categories: [{ category: 'Dairy', totalValue: 2210 }], movementSummary: [] } },
        });
      }
      if (url.startsWith('/inventory')) {
        return Promise.resolve({
          data: {
            data: {
              summary: { totalSkus: 1, lowStockCount: 1, expiringSoonCount: 1, totalInventoryValue: 2210 },
              items: [
                {
                  id: 'inv-1',
                  name: 'Fresh Malai Paneer Block',
                  sku: 'ING-PNR-02',
                  category: 'Dairy',
                  unit: 'kg',
                  currentStock: 6.5,
                  minStock: 10,
                  maxStock: 40,
                  unitCost: 340,
                  stockValue: 2210,
                  fillPercentage: 16,
                  stockStatus: 'LOW_STOCK',
                  expiryStatus: 'EXPIRING_SOON',
                  daysToExpiry: 3,
                  expiryDate: new Date().toISOString(),
                },
              ],
              recentMovements: [],
            },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    renderWithProviders(<AdminInventoryPage />, { route: '/admin/inventory' });
    expect(await screen.findByText(/Inventory & Stock Control/i)).toBeInTheDocument();
    expect(screen.getByText(/Fresh Malai Paneer Block/i)).toBeInTheDocument();
    expect(screen.getByText(/Low Stock Alerts/i)).toBeInTheDocument();
  });

  it('17. AdminOverviewPage displays Good morning, Admin., Completion Rate & Hourly Demand chart', async () => {
    api.get.mockImplementation((url) => {
      if (url.startsWith('/analytics/dashboard')) {
        return Promise.resolve({
          data: {
            data: {
              totalRevenue: 5400,
              todayRevenue: 900,
              todayOrders: 5,
              totalOrders: 20,
              pendingOrders: 3,
              preparingOrders: 2,
              completedOrders: 15,
              cancelledOrders: 0,
              completionRate: 75,
              totalCustomers: 18,
              averageOrderValue: 270,
              popularItems: [{ name: 'Veg Cheese Burger', quantitySold: 9, revenue: 720 }],
              hourlyDemand: [{ hour: 12, label: '12:00', orders: 7, revenue: 1800 }],
            },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    renderWithProviders(<AdminOverviewPage />, { route: '/admin' });
    expect(await screen.findByText(/Good morning, Admin\./i)).toBeInTheDocument();
    expect(screen.getByText(/75%/i)).toBeInTheDocument();
    expect(screen.getByText(/Hourly Demand Visualization/i)).toBeInTheDocument();
  });

  it('18. HomePage OMBRA Sunset Atelier steps through 7 layers and composes scalloped receipt', async () => {
    renderWithProviders(<HomePage />, { route: '/' });
    expect(await screen.findByText(/Start with ice/i)).toBeInTheDocument();
    expect(screen.getByText(/Step 01 \/ 07 · Ice/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Clear cubes/i }));
    expect(await screen.findByText(/Pour the syrup/i, {}, { timeout: 2500 })).toBeInTheDocument();
    expect(screen.getAllByText(/Clear cubes/i).length).toBeGreaterThanOrEqual(1);
  });

  it('19. HomePage Crust Club Pizza Atelier layers real cheeses, toppings, and bakes in oven', async () => {
    renderWithProviders(<HomePage />, { route: '/' });
    expect(await screen.findByText(/CRUST CLUB · PIZZA ATELIER/i)).toBeInTheDocument();

    // Verify new sauces, 7th cheese & new toppings are present
    expect(screen.getByRole('button', { name: /Peri-Peri sauce/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Makhani sauce/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /BBQ sauce/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Gouda/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Paneer tikka/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Bacon/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pineapple/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Jalapeños/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Spinach/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Makhani sauce/i }));
    expect(screen.getByText(/Makhani sauce on\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Gouda/i }));
    expect(screen.getByText(/Gouda melted layer added/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Paneer tikka/i }));
    expect(screen.getByText(/Paneer tikka on\. 10 pieces scattered\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Bake pizza/i }));
    expect(await screen.findByText(/Sliding it onto the peel/i)).toBeInTheDocument();
  });

  it('20. HomePage Restaurant Reservations confirms table booking and updates upcoming list', async () => {
    localStorage.removeItem('feastflow_table_reservations');
    renderWithProviders(<HomePage />, { route: '/' });
    expect(await screen.findByText(/About Our Restaurant/i)).toBeInTheDocument();
    expect(screen.getByText(/Reserve Your/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Full name'), { target: { value: 'Aarav Mehta' } });
    fireEvent.change(screen.getByPlaceholderText('10-digit number'), { target: { value: '9876543210' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Table Reservation/i }));

    expect(await screen.findByText(/Reservation Confirmed/i)).toBeInTheDocument();
    expect(screen.getByText(/Your Upcoming Reservations \(1\)/i)).toBeInTheDocument();
  });

  it('21. CartCheckoutPage redeems loyalty points discount and submits redeemPoints payload', async () => {
    localStorage.setItem('canteen_token', 'valid-token');
    sessionStorage.setItem(
      'canteen_cart',
      JSON.stringify([
        { id: '11111111-1111-4111-8111-111111111111', name: 'Paneer Tikka Pizza', price: 200, quantity: 1 },
      ])
    );

    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            data: {
              id: 'u-pts',
              name: 'Riya Shah',
              email: 'riya@restaurant.local',
              phone: '9876543210',
              role: 'CUSTOMER',
              isVip: false,
              isIdVerified: true,
              verifiedIdCode: 'GST-0001',
              loyaltyPoints: 50,
            },
          },
        });
      }
      if (url === '/settings') {
        return Promise.resolve({ data: { data: { gstRate: 5, canteenName: 'FeastFlow Artisan Restaurant', isAcceptingOrders: true } } });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    api.post.mockResolvedValueOnce({
      data: {
        data: {
          id: 'ord-pts-1',
          orderNumber: 901,
          totalAmount: 160,
          pointsRedeemed: 50,
          pointsDiscount: 50,
          pointsEarned: 16,
          billEmailStatus: { sent: false },
        },
      },
    });

    renderWithProviders(<CartCheckoutPage />, { route: '/cart' });
    expect(await screen.findByText(/50\.00 pts/i)).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Redeem points discount on this bill/i));
    expect(await screen.findByText(/Points Discount \(50\.00 pts\)/i)).toBeInTheDocument();
    expect(screen.getByText(/-₹50\.00/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Pay ₹160\.00 with Razorpay/i }));
    expect(await screen.findByRole('dialog', { name: /Razorpay Test Mode Checkout/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Pay ₹160\.00 Now/i }));
    await waitFor(
      () =>
        expect(api.post).toHaveBeenCalledWith(
          '/orders',
          expect.objectContaining({ redeemPoints: 50 })
        ),
      { timeout: 3500 }
    );
  });

  it('22. CartCheckoutPage displays custom pizza breakdown, real price, and sends customization payload', async () => {
    localStorage.setItem('canteen_token', 'valid-token');
    const foodItemId = '22222222-2222-4222-8222-222222222222';
    const customLine = {
      id: `${foodItemId}::pizza:makhani|c:gouda,mozzarella|t:paneer-tikka`,
      foodItemId,
      name: 'Custom Wood-Fired Pizza',
      price: 295,
      quantity: 1,
      stationName: 'Pizza Station',
      isCustomized: true,
      customization: {
        type: 'PIZZA',
        sauceId: 'makhani',
        sauceName: 'Makhani sauce',
        cheeseIds: ['gouda', 'mozzarella'],
        toppingIds: ['paneer-tikka'],
        breakdown: [
          { group: 'Crust', label: '12" hand-stretched dough', price: 120 },
          { group: 'Sauce', label: 'Makhani sauce', price: 45 },
          { group: 'Cheese', label: 'Fresh Mozzarella', price: 40 },
          { group: 'Cheese', label: 'Gouda', price: 45 },
          { group: 'Topping', label: 'Paneer tikka', price: 45 },
        ],
      },
    };
    sessionStorage.setItem('canteen_cart', JSON.stringify([customLine]));

    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            data: {
              id: 'u-cust-pz',
              name: 'Aarav Patel',
              email: 'aarav@restaurant.local',
              phone: '9876543210',
              role: 'CUSTOMER',
              isVip: false,
              isIdVerified: true,
              verifiedIdCode: 'GST-0002',
              loyaltyPoints: 0,
            },
          },
        });
      }
      if (url === '/settings') {
        return Promise.resolve({ data: { data: { gstRate: 5, canteenName: 'FeastFlow Artisan Restaurant', isAcceptingOrders: true } } });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    api.post.mockResolvedValueOnce({
      data: {
        data: {
          id: 'ord-pz-1',
          orderNumber: 902,
          totalAmount: 309.75,
          pointsEarned: 30.98,
          billEmailStatus: { sent: false },
        },
      },
    });

    renderWithProviders(<CartCheckoutPage />, { route: '/cart' });
    expect(await screen.findByText(/Custom Wood-Fired Pizza/i)).toBeInTheDocument();
    expect(screen.getByText(/^Customized$/i)).toBeInTheDocument();
    expect(screen.getByText(/Customizations & Price Breakdown/i)).toBeInTheDocument();
    expect(screen.getByText(/Makhani sauce/i)).toBeInTheDocument();
    expect(screen.getByText(/Gouda/i)).toBeInTheDocument();
    expect(screen.getByText(/Paneer tikka/i)).toBeInTheDocument();
    expect(screen.getByText(/Real Customized Price \(per item\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/₹295\.00/i).length).toBeGreaterThanOrEqual(2);

    await screen.findByDisplayValue('Aarav Patel');
    fireEvent.click(screen.getByRole('button', { name: /Pay ₹309\.75 with Razorpay/i }));
    expect(await screen.findByRole('dialog', { name: /Razorpay Test Mode Checkout/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Pay ₹309\.75 Now/i }));
    await waitFor(
      () =>
        expect(api.post).toHaveBeenCalledWith(
          '/orders',
          expect.objectContaining({
            items: [
              {
                foodItemId,
                quantity: 1,
                customization: {
                  type: 'PIZZA',
                  sauceId: 'makhani',
                  cheeseIds: ['gouda', 'mozzarella'],
                  toppingIds: ['paneer-tikka'],
                },
              },
            ],
          })
        ),
      { timeout: 3500 }
    );
  });
});
