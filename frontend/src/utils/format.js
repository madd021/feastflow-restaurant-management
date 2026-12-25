export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '-';
  return new Date(dateInput).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatElapsedTimer(createdAt, nowMs = Date.now()) {
  if (!createdAt) return { text: '00:00', minutes: 0 };
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  const text = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return { text, minutes: mins };
}

const PHOTO_UPGRADES = {
  '/images/food/burger.svg': '/images/food/burger.jpg',
  '/images/food/pizza.svg': '/images/food/pizza.jpg',
  '/images/food/coffee.svg': '/images/food/coffee.jpg',
  '/images/food/dosa.svg': '/images/food/dosa.jpg',
  '/images/food/noodles.svg': '/images/food/noodles.jpg',
  '/images/food/fries.svg': '/images/food/fries.jpg',
  '/images/food/smoothie.svg': '/images/food/smoothie.jpg',
  '/images/food/biryani.svg': '/images/food/biryani.jpg',
};

export function getImageUrl(imageUrl) {
  if (!imageUrl) return '/images/food/hero-feast.jpg';
  if (PHOTO_UPGRADES[imageUrl]) {
    return PHOTO_UPGRADES[imageUrl];
  }
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://') || imageUrl.startsWith('/images/')) {
    return imageUrl;
  }
  const base = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') : '';
  return `${base}${imageUrl}`;
}

export const ORDER_STATUS_META = {
  PENDING: {
    label: 'Pending',
    dot: 'bg-amber-500',
    color: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
  },
  PREPARING: {
    label: 'Preparing',
    dot: 'bg-blue-500',
    color: 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25',
  },
  READY: {
    label: 'Ready for Pickup',
    dot: 'bg-purple-500',
    color: 'bg-purple-50 text-purple-700 ring-1 ring-purple-600/20 dark:bg-purple-500/15 dark:text-purple-300 dark:ring-purple-400/25',
  },
  COMPLETED: {
    label: 'Completed',
    dot: 'bg-emerald-500',
    color: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
  },
  CANCELLED: {
    label: 'Cancelled',
    dot: 'bg-rose-500',
    color: 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
  },
};

export const PRIORITY_META = {
  VIP: {
    label: 'VIP Priority',
    color: 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/25 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30',
  },
  EXPRESS: {
    label: 'Express',
    color: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/25 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30',
  },
  NORMAL: {
    label: 'Normal',
    color: 'bg-slate-100 text-slate-700 ring-1 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/40',
  },
};

export const PAYMENT_METHOD_LABELS = {
  CASH_AT_COUNTER: 'Cash at Counter',
  UPI: 'UPI',
  DEBIT_CARD: 'Debit Card',
  CREDIT_CARD: 'Credit Card',
  NET_BANKING: 'Net Banking',
};

export const CUSTOMER_CATEGORY_LABELS = {
  STUDENT: 'Customer',
  TEACHER: 'Customer',
  PROFESSOR: 'Customer',
  VISITOR: 'Customer',
};

export const ROLE_LABELS = {
  CUSTOMER: 'Customer',
  KITCHEN_STAFF: 'Kitchen',
  CASHIER: 'Cashier',
  ADMIN: 'Admin',
};

export const PAYMENT_STATUS_META = {
  PENDING: {
    label: 'Pending',
    color: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300',
  },
  PAID: {
    label: 'Paid',
    color: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  REFUNDED: {
    label: 'Refunded',
    color: 'bg-sky-50 text-sky-700 ring-1 ring-sky-600/20 dark:bg-sky-500/15 dark:text-sky-300',
  },
  CANCELLED: {
    label: 'Cancelled',
    color: 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-300',
  },
};
