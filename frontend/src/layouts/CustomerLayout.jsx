import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import {
  ShoppingCart,
  LogOut,
  User,
  Menu,
  X,
  ClipboardList,
  LayoutDashboard,
  Phone,
  Mail,
  MapPin,
  Bell,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNotifications } from '../context/NotificationContext';
import CartDrawer from '../components/CartDrawer';
import NotificationDrawer from '../components/NotificationDrawer';

export default function CustomerLayout() {
  const { user, isAuthenticated, logout } = useAuth();
  const { totalCount, settings, openDrawer } = useCart();
  const { unreadCount = 0 } = useNotifications() || {};
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isStaff = ['ADMIN', 'CASHIER', 'KITCHEN_STAFF'].includes(user?.role);

  const navItems = isStaff
    ? [
        {
          to:
            user.role === 'ADMIN'
              ? '/admin'
              : user.role === 'CASHIER'
              ? '/cashier'
              : '/kitchen',
          label: 'Workspace',
          icon: LayoutDashboard,
        },
      ]
    : [
        { to: '/', label: 'Home', end: true },
        { to: '/menu', label: 'Menu' },
        { to: '/#reservations', label: 'Reserve Table' },
        ...(isAuthenticated ? [{ to: '/orders', label: 'My Orders', icon: ClipboardList }] : []),
      ];

  const staffDashboardPath =
    user?.role === 'ADMIN'
      ? '/admin'
      : user?.role === 'CASHIER'
      ? '/cashier'
      : user?.role === 'KITCHEN_STAFF'
      ? '/kitchen'
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#e9c9b0] text-[#2a1a12]">
      {/* Translucent Sunlit Peach Plaster Header */}
      <header className="sticky top-0 z-40 border-b border-[rgba(42,26,18,0.14)] bg-[#f1d6c1]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3 group">
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ duration: 0.2 }}
              className="flex items-center"
            >
              <img
                src="/images/feastflow-logo.png"
                alt="FeastFlow · Artisan Restaurant Management"
                className="h-11 sm:h-12 w-auto object-contain"
              />
            </motion.div>
          </Link>

          {/* Gliding Pill Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1 rounded-full border border-[rgba(42,26,18,0.16)] bg-[#fff8f2]/75 p-1 backdrop-blur-md">
            {navItems.map((item) => {
              const Icon = item.icon;
              if (item.to.startsWith('/#')) {
                const isHashActive = location.pathname === '/' && location.hash === item.to.slice(1);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`relative rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors ${
                      isHashActive ? 'text-[#fffaf5]' : 'text-[#2a1a12]/70 hover:text-[#2a1a12]'
                    }`}
                  >
                    {isHashActive && (
                      <motion.span
                        layoutId="customer-nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#2a1a12] shadow-sm"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      {Icon && <Icon className="h-3.5 w-3.5" />}
                      {item.label}
                    </span>
                  </Link>
                );
              }
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => {
                    const active = item.to === '/' ? isActive && !location.hash : isActive;
                    return `relative rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors ${
                      active ? 'text-[#fffaf5]' : 'text-[#2a1a12]/70 hover:text-[#2a1a12]'
                    }`;
                  }}
                >
                  {({ isActive }) => {
                    const active = item.to === '/' ? isActive && !location.hash : isActive;
                    return (
                      <>
                        {active && (
                          <motion.span
                            layoutId="customer-nav-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-[#2a1a12] shadow-sm"
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          {Icon && <Icon className="h-3.5 w-3.5" />}
                          {item.label}
                        </span>
                      </>
                    );
                  }}
                </NavLink>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            {!isStaff && (
              <motion.div
                key={totalCount}
                initial={totalCount > 0 ? { scale: 1.2 } : false}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 18 }}
              >
                <button
                  type="button"
                  onClick={openDrawer}
                  aria-label="Shopping Cart"
                  className="relative inline-flex items-center gap-2 rounded-full border border-[rgba(42,26,18,0.16)] bg-[#fff8f2]/85 px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#2a1a12] shadow-sm backdrop-blur transition hover:border-[#b8343a] hover:text-[#b8343a]"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Cart</span>
                  {totalCount > 0 && (
                    <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#b8343a] px-1 text-[10px] font-bold text-white">
                      {totalCount}
                    </span>
                  )}
                </button>
              </motion.div>
            )}

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label="Open Notifications"
                className="relative rounded-full border border-[rgba(42,26,18,0.16)] bg-[#fff8f2]/85 p-2 text-[#2a1a12] hover:border-[#b8343a]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#b8343a] px-1 text-[9px] font-extrabold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {isAuthenticated ? (
              <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[rgba(42,26,18,0.16)]">
                {user?.role === 'CUSTOMER' && (
                  <Link
                    to="/profile"
                    title="Loyalty Points (10% back on every bill)"
                    className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-50 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-800 hover:bg-amber-100 transition"
                  >
                    {Number(user?.loyaltyPoints || 0).toFixed(0)} pts
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="flex items-center gap-1.5 rounded-full border border-[rgba(42,26,18,0.16)] bg-[#fff8f2]/85 px-3 py-1.5 text-xs font-semibold text-[#2a1a12] hover:border-[#b8343a]"
                >
                  <User className="h-3.5 w-3.5 text-[#b8343a]" />
                  <span>{user?.name?.split(' ')[0]}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-full border border-[rgba(42,26,18,0.16)] px-2.5 py-1.5 text-xs font-semibold text-[#2a1a12]/70 hover:bg-[#b8343a]/10 hover:text-[#b8343a]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2 pl-1">
                <Link
                  to="/login"
                  className="rounded-full px-3.5 py-2 text-xs font-semibold text-[#2a1a12]/80 hover:bg-[#fff8f2]/70 hover:text-[#2a1a12]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-[#2a1a12] px-4 py-2 text-xs font-semibold text-[#fffaf5] shadow-sm hover:bg-[#b8343a] transition"
                >
                  Get Started
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden rounded-full border border-[rgba(42,26,18,0.16)] bg-[#fff8f2]/70 p-2 text-[#2a1a12]"
              aria-label="Open menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Spring Scroll Progress Line */}
        <motion.div
          style={{ scaleX }}
          className="h-[2.5px] origin-left bg-gradient-to-r from-orange-600 via-amber-400 to-orange-500"
        />

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 dark:border-slate-800 dark:bg-[#0B1120]"
            >
              {!isStaff ? (
                <>
                  <Link to="/" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 text-sm font-semibold">Home</Link>
                  <Link to="/menu" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 text-sm font-semibold">Menu</Link>
                  {isAuthenticated && (
                    <>
                      <Link to="/orders" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 text-sm font-semibold">My Orders</Link>
                      <Link to="/profile" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2 text-sm font-semibold">Profile</Link>
                    </>
                  )}
                </>
              ) : (
                <Link
                  to={
                    user.role === 'ADMIN'
                      ? '/admin'
                      : user.role === 'CASHIER'
                      ? '/cashier'
                      : '/kitchen'
                  }
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm font-bold text-orange-600"
                >
                  Workspace
                </Link>
              )}
              {isAuthenticated && (
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label="Open Notifications"
                className="relative rounded-xl border border-slate-200/80 bg-white p-2 text-slate-700 hover:border-[#FF7139] dark:border-slate-800 dark:bg-[#181A20] dark:text-slate-200"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF7139] px-1 text-[9px] font-extrabold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {isAuthenticated ? (
                <button onClick={handleLogout} className="w-full text-left rounded-xl px-3 py-2 text-sm font-bold text-rose-600">
                  Sign Out
                </button>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center rounded-xl border py-2 text-sm font-bold">Sign In</Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1 text-center rounded-xl bg-orange-600 py-2 text-sm font-bold text-white">Register</Link>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          <Outlet />
        </motion.div>
      </main>

      <CartDrawer />
      <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />

      <footer className="border-t border-[rgba(42,26,18,0.16)] bg-[#2a1a12] text-[#f1d6c1]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5 space-y-3">
              <div className="inline-flex items-center">
                <img
                  src="/images/feastflow-logo-light.png"
                  alt="FeastFlow · Artisan Restaurant Management"
                  className="h-14 w-auto object-contain"
                />
              </div>
              <p className="text-xs leading-relaxed text-[#f1d6c1]/75 max-w-sm">
                Handcrafted artisan restaurant — layered zero-proof sunsets, wood-fired Neapolitan pizzas, and table-side kitchen service tracked live.
              </p>
            </div>
            <div className="md:col-span-3">
              <h4 className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#f2a431]">Navigation</h4>
              <ul className="mt-3 space-y-2 text-xs text-[#f1d6c1]/75">
                <li><a href="/#reservations" className="hover:text-white transition">Reserve a Table</a></li>
                <li><Link to="/menu" className="hover:text-white transition">Explore Restaurant Menu</Link></li>
                <li><Link to="/cart" className="hover:text-white transition">Cart &amp; Checkout</Link></li>
                <li><Link to="/orders" className="hover:text-white transition">Order Tracking</Link></li>
                <li><Link to="/login" className="hover:text-white transition">Staff &amp; KDS Portal</Link></li>
              </ul>
            </div>
            <div className="md:col-span-4 space-y-2.5">
              <h4 className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#f2a431]">Concierge Desk</h4>
              <p className="flex items-center gap-2 text-xs text-[#f1d6c1]/75">
                <MapPin className="h-3.5 w-3.5 text-[#b8343a] shrink-0" />
                {settings?.address || '42 Bistro Promenade, Culinary District'}
              </p>
              <p className="flex items-center gap-2 text-xs text-[#f1d6c1]/75">
                <Phone className="h-3.5 w-3.5 text-[#b8343a] shrink-0" />
                {settings?.contactPhone || '+91 98765 43210'}
              </p>
              <p className="flex items-center gap-2 text-xs text-[#f1d6c1]/75">
                <Mail className="h-3.5 w-3.5 text-[#b8343a] shrink-0" />
                {settings?.contactEmail || 'reservations@feastflow.restaurant'}
              </p>
            </div>
          </div>
          <div className="mt-10 border-t border-white/10 pt-6 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-[#f1d6c1]/60">
            <span>EST. 2026 · FEASTFLOW ARTISAN RESTAURANT</span>
            <span>© {new Date().getFullYear()} FeastFlow · Restaurant Management Platform</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
