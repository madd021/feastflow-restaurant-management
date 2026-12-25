import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Plus,
  Minus,
  Leaf,
  SlidersHorizontal,
  ShoppingBag,
  Lock,
  Heart,
  Flame,
  Sparkles,
  X,
  ArrowRight,
  Sliders,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatINR, getImageUrl } from '../../utils/format';
import { EmptyState, ErrorState, LoadingState } from '../../components/UI';
import { AddBurstButton, TiltCard } from '../../components/MotionPrimitives';
import DishQuickViewModal from '../../components/DishQuickViewModal';
import CrustClubPizzaBuilder from '../../components/CrustClubPizzaBuilder';
import FeastScrollStory from '../../components/FeastScrollStory';

function isPizzaItem(item) {
  const name = (item?.name || '').toLowerCase();
  const cat = (item?.category?.name || '').toLowerCase();
  const station = (item?.station?.name || '').toLowerCase();
  return name.includes('pizza') || cat.includes('pizza') || station.includes('pizza');
}

function isDrinkItem(item) {
  const name = (item?.name || '').toLowerCase();
  const cat = (item?.category?.name || '').toLowerCase();
  const station = (item?.station?.name || '').toLowerCase();
  return (
    cat.includes('beverage') ||
    cat.includes('drink') ||
    cat.includes('mocktail') ||
    station.includes('beverage') ||
    station.includes('bar') ||
    ['coffee', 'smoothie', 'shake', 'mocktail', 'juice', 'tonic', 'soda', 'lemonade', 'sunset', 'drink'].some((k) =>
      name.includes(k)
    )
  );
}

export default function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [sort, setSort] = useState('foodCode_asc');
  const [vegOnly, setVegOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('canteen_favorites') || '[]');
    } catch {
      return [];
    }
  });
  const [quickViewDish, setQuickViewDish] = useState(null);
  // { type: 'pizza' | 'drink', item: foodItem | null }
  const [customizer, setCustomizer] = useState(() => {
    const mode = (searchParams.get('customize') || '').toLowerCase();
    if (mode === 'pizza') return { type: 'pizza', item: null };
    if (mode === 'drink') return { type: 'drink', item: null };
    return null;
  });

  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { items: cartItems, addItem, updateQuantity, totalCount, grandTotal, openDrawer } = useCart();

  const isPendingVerification = isAuthenticated && user?.role === 'CUSTOMER' && !user?.isIdVerified;

  useEffect(() => {
    const s = searchParams.get('search') || '';
    if (s) setSearch(s);
    const c = searchParams.get('category') || '';
    if (c) setSelectedCategory(c);
  }, [searchParams]);

  // Close customizer modal on Escape and lock background scroll
  useEffect(() => {
    if (!customizer) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setCustomizer(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [customizer]);

  const toggleFavorite = (e, id) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('canteen_favorites', JSON.stringify(next));
      return next;
    });
  };

  const { data: allMenuItems = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['menu-items', { search, sort, vegOnly, availableOnly }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (sort) params.set('sort', sort);
      if (vegOnly) params.set('vegetarian', 'true');
      if (availableOnly) params.set('available', 'true');
      const res = await api.get(`/menu?${params.toString()}`);
      return res.data.data;
    },
  });

  // Build ordered category tabs directly from live items so only populated categories appear
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/menu/categories')).data.data,
  });

  const displayedItems = useMemo(() => {
    // Pizzas & Drinks expose ONLY the single Customize studio option (no preset cards)
    let list = allMenuItems.filter((item) => !isPizzaItem(item) && !isDrinkItem(item));
    if (selectedCategory) {
      const needle = selectedCategory.toLowerCase();
      if (needle === 'pizzas' || needle === 'drinks & mocktails') return [];
      list = list.filter((item) => (item.category?.name || '').toLowerCase() === needle);
    }
    if (favoritesOnly) {
      list = list.filter((i) => favorites.includes(i.id));
    }
    return list;
  }, [allMenuItems, selectedCategory, favoritesOnly, favorites]);

  const showPizzaCustomizerCard = !selectedCategory || selectedCategory.toLowerCase() === 'pizzas';
  const showDrinkCustomizerCard = !selectedCategory || selectedCategory.toLowerCase() === 'drinks & mocktails';

  const populatedCategories = useMemo(() => {
    const counts = new Map();
    allMenuItems.forEach((item) => {
      if (isPizzaItem(item) || isDrinkItem(item)) return;
      const catName = item.category?.name;
      if (catName) counts.set(catName, (counts.get(catName) || 0) + 1);
    });
    const list = [];
    if (allMenuItems.some(isPizzaItem)) list.push({ id: 'cat-pizzas', name: 'Pizzas', count: 1 });
    if (allMenuItems.some(isDrinkItem)) list.push({ id: 'cat-drinks', name: 'Drinks & Mocktails', count: 1 });
    if (categories.length > 0) {
      categories
        .filter((c) => counts.get(c.name) > 0)
        .forEach((c) => list.push({ id: c.id, name: c.name, count: counts.get(c.name) }));
    } else {
      Array.from(counts.entries()).forEach(([name, count]) => list.push({ id: name, name, count }));
    }
    return list;
  }, [allMenuItems, categories]);

  const handleCategoryChange = (catName) => {
    setSelectedCategory(catName);
    const next = new URLSearchParams(searchParams);
    if (catName) next.set('category', catName);
    else next.delete('category');
    setSearchParams(next);
  };

  const ensureCanOrder = () => {
    if (!isAuthenticated) {
      toast.error('Please sign in first to order food.');
      navigate('/login', { state: { from: { pathname: '/menu' } } });
      return false;
    }
    if (isPendingVerification) {
      toast.error('Your ID proof is pending Admin verification. Ordering unlocks once Admin verifies your ID.');
      return false;
    }
    return true;
  };

  const handleOpenCustomizer = (item, forcedType = null) => {
    if (!ensureCanOrder()) return;
    if (item && !item.isAvailable) {
      toast.error(`${item.name} is currently out of stock.`);
      return;
    }
    const type = forcedType || (isDrinkItem(item) ? 'drink' : 'pizza');
    setCustomizer({ type, item: item || null });
  };

  const handleDirectAdd = (item) => {
    if (!ensureCanOrder()) return;
    if (!item.isAvailable) {
      toast.error(`${item.name} is currently out of stock.`);
      return;
    }
    addItem(item, 1);
    toast.success(`Added ${item.name} to tray`);
  };

  const getCartQty = (id) => cartItems.find((c) => c.id === id)?.quantity || 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-7 pb-28 text-[#2a1a12]">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-[26px] border border-[rgba(42,26,18,0.16)] bg-ombra-wall p-7 sm:p-9 text-[#2a1a12] shadow-lg">
        <div className="bg-grain absolute inset-0" />
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#b8343a]">
              Freshly Prepared Across 9 Kitchen Stations
            </span>
            <h1 className="mt-1 font-display text-4xl sm:text-5xl text-[#2a1a12]">
              Restaurant Menu
            </h1>
            <p className="mt-1.5 text-sm text-[#2a1a12]/70 max-w-2xl">
              Customize wood-fired pizzas &amp; layered drinks, or order signature Burgers, South Indian, French Fries, Starters, Chinese, Biryani &amp; Meals straight to your tray.
            </p>
          </div>
          <Link
            to="/cart"
            className="rounded-full bg-[#2a1a12] px-5 py-2.5 text-xs font-semibold text-[#fffaf5] hover:bg-[#b8343a] transition"
          >
            Go to Full Checkout →
          </Link>
        </div>
      </div>

      {/* Sign-in / Verification Gates */}
      {!isAuthenticated && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-500/35 bg-orange-500/10 px-5 py-4 text-sm text-orange-800 dark:text-amber-300">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="font-extrabold">Sign in required to order food</p>
              <p className="text-xs opacity-90">
                Please sign in or create an account with ID proof &amp; email OTP verification before ordering.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              state={{ from: { pathname: '/menu' } }}
              className="rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-xl border border-orange-500/40 px-4 py-2 text-xs font-bold hover:bg-orange-500/10"
            >
              Sign Up
            </Link>
          </div>
        </div>
      )}

      {isPendingVerification && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm text-amber-800 dark:text-amber-300">
          <div>
            <p className="font-extrabold">
              {user?.idProofStatus === 'REJECTED'
                ? 'ID Proof Rejected by Admin'
                : 'ID Proof Pending Admin Verification'}
            </p>
            <p className="text-xs opacity-90">
              {user?.idProofStatus === 'REJECTED'
                ? `Reason: ${user?.idRejectionReason || 'Invalid proof'}. Upload a valid ID proof in your profile to receive your ID.`
                : 'You will receive your official Restaurant Guest ID and ordering access once Admin verifies your uploaded ID proof.'}
            </p>
          </div>
          <Link
            to="/profile"
            className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
          >
            View Verification Status
          </Link>
        </div>
      )}

      {/* Pizzas & Drinks — ONLY Customised Studio Options */}
      {(showPizzaCustomizerCard || showDrinkCustomizerCard) && (
        <div
          className={`grid grid-cols-1 gap-4 ${
            showPizzaCustomizerCard && showDrinkCustomizerCard ? 'md:grid-cols-2' : 'max-w-xl'
          }`}
        >
          {showPizzaCustomizerCard && (
            <button
              type="button"
              onClick={() => handleOpenCustomizer(allMenuItems.find(isPizzaItem) || null, 'pizza')}
              className="group flex items-center justify-between gap-4 rounded-[22px] border border-[rgba(42,26,18,0.16)] bg-[#1d1714] p-6 text-left text-[#fffaf5] shadow-md transition hover:border-[#b8343a] hover:shadow-xl"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#f2a431]">
                  <Flame className="h-3.5 w-3.5" /> Crust Club · 485°C Brick Oven
                </span>
                <h2 className="font-display text-2xl sm:text-3xl">Customize Your Pizza</h2>
                <p className="text-xs text-[#f1d6c1]/75">
                  6 sauces · 7 real cheeses · 12 toppings · live wood-fired bake animation.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#b8343a] px-4 py-2 text-xs font-semibold text-white transition group-hover:translate-x-0.5">
                Customize <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          )}

          {showDrinkCustomizerCard && (
            <button
              type="button"
              onClick={() => handleOpenCustomizer(allMenuItems.find(isDrinkItem) || null, 'drink')}
              className="group flex items-center justify-between gap-4 rounded-[22px] border border-[rgba(42,26,18,0.16)] bg-[#f1d6c1] p-6 text-left text-[#2a1a12] shadow-md transition hover:border-[#b8343a] hover:shadow-xl"
            >
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#b8343a]">
                  <Sparkles className="h-3.5 w-3.5" /> Ombra Mocktail Atelier
                </span>
                <h2 className="font-display text-2xl sm:text-3xl">Customize Your Drink</h2>
                <p className="text-xs text-[#2a1a12]/70">
                  7 real locked pours — ice, syrup, purée, citrus, fizz, butterfly-pea &amp; garnish.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#2a1a12] px-4 py-2 text-xs font-semibold text-[#fffaf5] transition group-hover:bg-[#b8343a]">
                Customize <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          )}
        </div>
      )}

      {/* Filters & All Categories Bar */}
      <div className="rounded-2xl border border-[rgba(42,26,18,0.14)] bg-[#fffaf5] p-5 shadow-soft space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pizza, burger, dosa, fries, biryani, chinese..."
              className="w-full rounded-xl border border-[rgba(42,26,18,0.16)] bg-[#f4efe7]/60 py-2.5 pl-10 pr-4 text-sm focus:border-[#b8343a] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400 shrink-0" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort menu"
              className="w-full rounded-xl border border-[rgba(42,26,18,0.16)] bg-[#f4efe7]/60 px-3 py-2.5 text-sm font-medium focus:border-[#b8343a] focus:outline-none"
            >
              <option value="foodCode_asc">Default Order (Code)</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>

          <div className="md:col-span-4 flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 rounded-xl border border-[rgba(42,26,18,0.14)] bg-[#f4efe7]/60 px-3.5 py-2 text-xs font-bold cursor-pointer hover:border-emerald-500">
              <input
                type="checkbox"
                checked={vegOnly}
                onChange={(e) => setVegOnly(e.target.checked)}
                className="rounded text-emerald-600"
              />
              <Leaf className="h-3.5 w-3.5 text-emerald-600" /> Pure Veg
            </label>
            <label className="inline-flex items-center gap-2 rounded-xl border border-[rgba(42,26,18,0.14)] bg-[#f4efe7]/60 px-3.5 py-2 text-xs font-bold cursor-pointer hover:border-rose-500">
              <input
                type="checkbox"
                checked={favoritesOnly}
                onChange={(e) => setFavoritesOnly(e.target.checked)}
                className="rounded text-rose-500"
              />
              <Heart className="h-3.5 w-3.5 text-rose-500" /> Favorites
            </label>
            <label className="inline-flex items-center gap-2 rounded-xl border border-[rgba(42,26,18,0.14)] bg-[#f4efe7]/60 px-3.5 py-2 text-xs font-bold cursor-pointer hover:border-[#b8343a]">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="rounded text-[#b8343a]"
              />
              Available Only
            </label>
          </div>
        </div>

        {/* All Category Filter Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            {
              id: 'all',
              name: '',
              count:
                displayedItems.length && !selectedCategory
                  ? displayedItems.length + (showPizzaCustomizerCard ? 1 : 0) + (showDrinkCustomizerCard ? 1 : 0)
                  : populatedCategories.reduce((sum, c) => sum + c.count, 0),
            },
            ...populatedCategories,
          ].map((cat) => {
            const label = cat.name === '' ? `All Items (${cat.count})` : `${cat.name} (${cat.count})`;
            const active = selectedCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.name)}
                className={`relative rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  active ? 'text-white' : 'bg-[#f4efe7] text-[#2a1a12]/75 hover:bg-[#e9c9b0]/60'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="menu-cat-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#2a1a12] shadow-sm"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Menu Grid (Standard Dishes — Pizzas & Drinks use ONLY the Customise cards above) */}
      {isLoading ? (
        <LoadingState message="Loading curated restaurant menu..." />
      ) : isError ? (
        <ErrorState message="Failed to load menu items." onRetry={refetch} />
      ) : selectedCategory.toLowerCase() === 'pizzas' || selectedCategory.toLowerCase() === 'drinks & mocktails' ? null : displayedItems.length === 0 ? (
        <EmptyState
          title="No dishes match your filters"
          description="Try clearing the search query or selecting All Items."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                handleCategoryChange('');
                setVegOnly(false);
                setAvailableOnly(false);
                setFavoritesOnly(false);
              }}
              className="rounded-xl bg-[#b8343a] px-4 py-2 text-xs font-bold text-white"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {displayedItems.map((item, idx) => {
              const isCustomPizza = isPizzaItem(item);
              const isCustomDrink = isDrinkItem(item);
              const isCustomizable = isCustomPizza || isCustomDrink;
              const qty = getCartQty(item.id);
              const isFav = favorites.includes(item.id);

              return (
                <motion.div
                  layout
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.02, 0.16) }}
                >
                  <TiltCard
                    maxTilt={6}
                    className={`group flex h-full flex-col overflow-hidden rounded-[22px] border bg-[#fffaf5] shadow-soft transition hover:border-[#b8343a]/60 hover:shadow-2xl ${
                      item.isAvailable ? 'border-[rgba(42,26,18,0.14)]' : 'border-slate-200 opacity-75'
                    }`}
                  >
                    <div
                      onClick={() => (isCustomizable ? handleOpenCustomizer(item) : setQuickViewDish(item))}
                      className="relative h-48 cursor-pointer overflow-hidden bg-[#191716]"
                    >
                      <img
                        src={getImageUrl(item.imageUrl)}
                        alt={item.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#191716]/85 via-black/15 to-transparent" />
                      <span className="absolute left-3 top-3 rounded-full bg-[#fffaf5]/95 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2a1a12] shadow">
                        {item.category?.name}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(e, item.id)}
                        aria-label={`Favorite ${item.name}`}
                        className="absolute right-3 top-3 rounded-full bg-black/55 p-1.5 text-white backdrop-blur hover:bg-black/80 transition"
                      >
                        <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-white'}`} />
                      </button>
                      <span
                        className={`absolute left-3 bottom-3 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold shadow ${
                          item.isAvailable ? 'bg-emerald-500 text-white' : 'bg-rose-600 text-white'
                        }`}
                      >
                        {item.isAvailable ? 'Available' : 'Sold Out'}
                      </span>
                      <span className="absolute bottom-3 right-3 font-mono text-base font-extrabold text-[#f2a431] drop-shadow">
                        {formatINR(item.price)}
                      </span>
                      {!isCustomizable && (
                        <span className="absolute top-12 left-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 group-hover:opacity-100 transition backdrop-blur">
                          <Eye className="h-3 w-3" /> Quick View
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <h3
                        onClick={() => (isCustomizable ? handleOpenCustomizer(item) : setQuickViewDish(item))}
                        className="cursor-pointer flex items-center gap-2 font-display text-xl text-[#2a1a12] hover:text-[#b8343a] transition"
                      >
                        <span
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            item.isVegetarian ? 'border-emerald-600' : 'border-rose-600'
                          }`}
                          title={item.isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              item.isVegetarian ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          />
                        </span>
                        <span className="truncate">{item.name}</span>
                      </h3>

                      <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#2a1a12]/65 line-clamp-2">
                        {item.description || 'Freshly prepared at our restaurant kitchen station.'}
                      </p>

                      <div className="mt-4 flex items-center justify-between border-t border-[rgba(42,26,18,0.1)] pt-3">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/50 truncate mr-2">
                          {item.station?.name}
                        </span>

                        {isCustomizable ? (
                          <button
                            type="button"
                            disabled={!item.isAvailable}
                            onClick={() => handleOpenCustomizer(item)}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#2a1a12] px-3.5 py-2 text-xs font-semibold text-[#fffaf5] shadow-sm transition hover:bg-[#b8343a] disabled:cursor-not-allowed disabled:bg-slate-300"
                          >
                            <Sliders className="h-3.5 w-3.5" />
                            Customize &amp; Order
                          </button>
                        ) : qty > 0 && item.isAvailable ? (
                          <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#f1d6c1] p-1">
                            <motion.button
                              whileTap={{ scale: 0.82 }}
                              onClick={() => updateQuantity(item.id, qty - 1)}
                              className="rounded-full bg-white p-1 text-[#b8343a] shadow-sm"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </motion.button>
                            <span className="w-5 text-center font-mono text-xs font-extrabold text-[#2a1a12]">
                              {qty}
                            </span>
                            <motion.button
                              whileTap={{ scale: 0.82 }}
                              onClick={() => updateQuantity(item.id, qty + 1)}
                              className="rounded-full bg-[#b8343a] p-1 text-white shadow-sm"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </motion.button>
                          </div>
                        ) : (
                          <AddBurstButton
                            disabled={!item.isAvailable}
                            onClick={() => handleDirectAdd(item)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#b8343a] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#2a1a12] disabled:cursor-not-allowed disabled:bg-slate-300 transition"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add to Cart
                          </AddBurstButton>
                        )}
                      </div>
                    </div>
                  </TiltCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Floating Tray Checkout Bar */}
      <AnimatePresence>
        {totalCount > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 w-[92%] max-w-md"
          >
            <button
              type="button"
              onClick={openDrawer}
              className="flex w-full items-center justify-between rounded-2xl border border-orange-500/40 bg-navy-900/95 px-5 py-3.5 text-white shadow-2xl backdrop-blur-xl hover:bg-navy-800 transition"
            >
              <div className="flex items-center gap-3 text-left">
                <motion.span
                  key={totalCount}
                  initial={{ scale: 1.35 }}
                  animate={{ scale: 1 }}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-600 text-xs font-extrabold"
                >
                  {totalCount}
                </motion.span>
                <div>
                  <p className="text-xs font-bold text-slate-200">Items in Tray</p>
                  <p className="font-mono text-sm font-extrabold text-amber-300">
                    {formatINR(grandTotal)} (incl. GST)
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2 text-xs font-bold shadow">
                <ShoppingBag className="h-3.5 w-3.5" /> Open Tray
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick View Modal for Standard Dishes */}
      <DishQuickViewModal
        dish={quickViewDish}
        onClose={() => setQuickViewDish(null)}
        onAdd={handleDirectAdd}
      />

      {/* Full-Screen Interactive Customizer Modal (Pizza Studio or 7-Layer Drink Atelier) */}
      <AnimatePresence>
        {customizer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={customizer.type === 'pizza' ? 'Customize Your Pizza' : 'Customize Your Drink'}
            className="fixed inset-0 z-50 overflow-y-auto bg-[#17120e]/85 backdrop-blur-md"
          >
            <div className="sticky top-0 z-50 flex items-center justify-between border-b border-white/10 bg-[#17120e]/95 px-4 py-3 text-[#fffaf5] backdrop-blur-md sm:px-6">
              <div className="flex items-center gap-2.5">
                {customizer.type === 'pizza' ? (
                  <Flame className="h-4 w-4 text-[#f2a431]" />
                ) : (
                  <Sparkles className="h-4 w-4 text-[#f2a431]" />
                )}
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em]">
                  {customizer.type === 'pizza'
                    ? `Customizing: ${customizer.item?.name || 'Wood-Fired Pizza'}`
                    : `Customizing: ${customizer.item?.name || 'Ombra Sunset Drink'}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCustomizer(null)}
                aria-label="Close customizer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 font-mono text-[11px] font-medium text-white hover:bg-[#b8343a] hover:border-[#b8343a] transition"
              >
                <X className="h-3.5 w-3.5" /> Back to Menu
              </button>
            </div>

            <div className="w-full">
              {customizer.type === 'pizza' ? (
                <CrustClubPizzaBuilder
                  menuItems={allMenuItems}
                  targetItem={customizer.item}
                  onAddedToCart={() => setCustomizer(null)}
                />
              ) : (
                <FeastScrollStory
                  menuItems={allMenuItems}
                  targetItem={customizer.item}
                  onAddedToCart={() => setCustomizer(null)}
                />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
