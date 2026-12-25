import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ClipboardList,
  Users,
  UserCog,
  FileBarChart,
  Settings,
  ChefHat,
  CreditCard,
  LogOut,
  Menu,
  X,
  Radio,
  Boxes,
  Bell,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useNotifications } from '../context/NotificationContext';
import NotificationDrawer from '../components/NotificationDrawer';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const { unreadCount = 0 } = useNotifications() || {};
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickJump, setQuickJump] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const groupsByRole = {
    ADMIN: [
      {
        heading: 'Executive',
        items: [
          { to: '/admin', label: 'Analytics Overview', icon: LayoutDashboard, end: true },
          { to: '/admin/reports', label: 'Reports & Exports', icon: FileBarChart },
        ],
      },
      {
        heading: 'Operations',
        items: [
          { to: '/admin/orders', label: 'Order Management', icon: ClipboardList },
          { to: '/admin/menu', label: 'Menu Catalog', icon: UtensilsCrossed },
          { to: '/admin/inventory', label: 'Inventory Stock', icon: Boxes },
          { to: '/cashier', label: 'Cashier POS Terminal', icon: CreditCard },
          { to: '/kitchen', label: 'Kitchen Display (KDS)', icon: ChefHat },
        ],
      },
      {
        heading: 'Administration',
        items: [
          { to: '/admin/customers', label: 'Customers & VIP', icon: Users },
          { to: '/admin/staff', label: 'Staff & Roles', icon: UserCog },
          { to: '/admin/settings', label: 'System Settings', icon: Settings },
        ],
      },
    ],
    CASHIER: [
      {
        heading: 'Point of Sale',
        items: [
          { to: '/cashier', label: 'Cashier POS Terminal', icon: CreditCard, end: true },
          { to: '/profile', label: 'My Profile', icon: UserCog },
        ],
      },
    ],
    KITCHEN_STAFF: [
      {
        heading: 'Kitchen & Priority',
        items: [
          { to: '/kitchen', label: 'Kitchen Display (KDS)', icon: ChefHat, end: true },
          { to: '/kitchen/customers', label: 'Customers & VIP', icon: Users },
          { to: '/profile', label: 'My Profile', icon: UserCog },
        ],
      },
    ],
  };

  const groups = groupsByRole[user?.role] || [];

  const linkClass = ({ isActive }) =>
    `relative group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors ${
      isActive ? 'text-[#fffaf5]' : 'text-[#f1d6c1]/70 hover:bg-white/10 hover:text-[#fffaf5]'
    }`;

  const renderSidebarContent = (onItemClick) => (
    <>
      <div className="flex flex-col gap-1.5 border-b border-white/10 px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <img
            src="/images/feastflow-logo-light.png"
            alt="FeastFlow · Artisan Restaurant Management"
            className="h-11 w-auto max-w-[190px] object-contain"
          />
        </div>
        <span className="inline-flex w-fit rounded-full bg-[#f2a431]/15 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#f2a431] border border-[#f2a431]/25">
          {user?.role === 'KITCHEN_STAFF' ? 'Kitchen' : user?.role === 'CUSTOMER' ? 'Customer' : user?.role?.replace('_', ' ')} Panel
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
        {groups.map((grp) => (
          <div key={grp.heading}>
            <p className="px-3 mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#f1d6c1]/45">
              {grp.heading}
            </p>
            <div className="space-y-1">
              {grp.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} onClick={onItemClick} className={linkClass}>
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="admin-sidebar-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-[#b8343a] shadow-sm"
                        />
                      )}
                      <item.icon className="relative z-10 h-4 w-4 shrink-0" />
                      <span className="relative z-10">{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3.5">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#f1d6c1]/80 hover:bg-[#b8343a]/25 hover:text-white transition"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#f4efe7] text-[#2a1a12]">
      {/* Desktop Espresso Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#2a1a12] text-[#fffaf5] border-r border-[#3f2417]">
        {renderSidebarContent(undefined)}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1a0f0a]/70 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col bg-[#2a1a12] text-[#fffaf5]">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-[#f1d6c1]/70 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[rgba(42,26,18,0.12)] bg-[#fffaf5]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-[rgba(42,26,18,0.18)] p-2 text-[#2a1a12]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="font-display text-lg text-[#2a1a12] truncate">
                FeastFlow Operations Studio
              </h2>
              <p className="hidden sm:block font-mono text-[10px] uppercase tracking-[0.14em] text-[#2a1a12]/50">
                Real-Time Restaurant Control Center
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.role === 'ADMIN' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = quickJump.trim().toLowerCase();
                  if (!q) return;
                  if (q.includes('inv') || q.includes('stock')) navigate('/admin/inventory');
                  else if (q.includes('ord')) navigate('/admin/orders');
                  else if (q.includes('menu') || q.includes('cat')) navigate('/admin/menu');
                  else if (q.includes('rep')) navigate('/admin/reports');
                  else if (q.includes('cust') || q.includes('vip')) navigate('/admin/customers');
                  else if (q.includes('staf')) navigate('/admin/staff');
                  else if (q.includes('pos')) navigate('/cashier');
                  else if (q.includes('kds') || q.includes('kit')) navigate('/kitchen');
                  else navigate('/admin/orders');
                  setQuickJump('');
                }}
                className="hidden md:flex items-center gap-2 rounded-full border border-[rgba(42,26,18,0.16)] bg-[#f4efe7] px-3.5 py-1.5 text-xs"
              >
                <Search className="h-3.5 w-3.5 text-[#2a1a12]/45" />
                <input
                  type="text"
                  value={quickJump}
                  onChange={(e) => setQuickJump(e.target.value)}
                  placeholder="Jump to orders, inventory, menu..."
                  aria-label="Global workspace search"
                  className="w-44 bg-transparent text-xs text-[#2a1a12] placeholder:text-[#2a1a12]/45 focus:outline-none"
                />
              </form>
            )}

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Open Notification Center"
              className="relative rounded-full border border-[rgba(42,26,18,0.16)] bg-white p-2 text-[#2a1a12] hover:border-[#b8343a]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#b8343a] px-1 text-[9px] font-extrabold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <div
              className={`hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                connected
                  ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20'
                  : 'bg-[#f4efe7] text-[#2a1a12]/60'
              }`}
            >
              <Radio className={`h-3 w-3 ${connected ? 'animate-pulse text-emerald-600' : ''}`} />
              <span>{connected ? 'Live Sync' : 'Reconnecting'}</span>
            </div>

            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-full border border-[rgba(42,26,18,0.16)] bg-white px-2.5 py-1.5 text-xs font-bold text-[#2a1a12] shadow-sm hover:border-[#b8343a]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#b8343a] text-white font-extrabold">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
              <span className="hidden sm:inline">{user?.name}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
      <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
}
