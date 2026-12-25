import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  Search,
  Sparkles,
  ArrowRight,
  ChevronDown,
  Plus,
  Minus,
  MapPin,
  Phone,
  Mail,
  Flame,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatINR, getImageUrl } from '../../utils/format';
import { LoadingState } from '../../components/UI';
import {
  AddBurstButton,
  ClassyCulinaryShowcase,
  InfiniteMarquee,
  MagneticButton,
  TiltCard,
} from '../../components/MotionPrimitives';
import { useGsapScrollReveal, useLenisSmoothScroll } from '../../motion/variants';
import DishQuickViewModal from '../../components/DishQuickViewModal';
import FeastScrollStory from '../../components/FeastScrollStory';
import CrustClubPizzaBuilder from '../../components/CrustClubPizzaBuilder';
import RestaurantFeaturesSection from '../../components/RestaurantFeaturesSection';

const MARQUEE_STATIONS = [
  'Burger Station',
  'Stone-Baked Pizza',
  'Cold Coffee & Smoothies',
  'Mysore Masala Dosa',
  'Chinese Wok Express',
  'Peri Peri Fries',
  'Royal Veg Biryani',
  'VIP Priority Queue',
];

export default function HomePage() {
  const [heroSearch, setHeroSearch] = useState('');
  const [quickViewDish, setQuickViewDish] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { items: cartItems, addItem, updateQuantity, settings } = useCart();

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.replace('#', ''));
      if (target) {
        setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      }
    }
  }, [location.hash]);

  const heroRef = useRef(null);
  const categoriesRef = useRef(null);
  const [heroSpot, setHeroSpot] = useState({ x: 68, y: 45 });
  useLenisSmoothScroll(true);
  useGsapScrollReveal(categoriesRef, '.gsap-cat-card');

  const handleHeroMouseMove = (e) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    setHeroSpot({
      x: Math.round(((e.clientX - rect.left) / rect.width) * 100),
      y: Math.round(((e.clientY - rect.top) / rect.height) * 100),
    });
  };

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '20%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.15]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/menu/categories')).data.data,
  });

  const { data: featuredItems = [], isLoading: loadingFeatured } = useQuery({
    queryKey: ['featured-menu'],
    queryFn: async () => (await api.get('/menu?featured=true&available=true')).data.data,
  });

  const { data: allMenuItems = [] } = useQuery({
    queryKey: ['home-all-menu'],
    queryFn: async () => (await api.get('/menu?available=true')).data.data,
  });

  const handleHeroSearch = (e) => {
    e.preventDefault();
    navigate(`/menu${heroSearch.trim() ? `?search=${encodeURIComponent(heroSearch.trim())}` : ''}`);
  };

  const handleAddToCart = (item) => {
    if (!isAuthenticated) {
      toast.error('Please sign in first to order food.');
      navigate('/login', { state: { from: { pathname: '/menu' } } });
      return;
    }
    addItem(item, 1);
    toast.success(`Added ${item.name} to tray`);
  };

  const getCartQty = (id) => cartItems.find((c) => c.id === id)?.quantity || 0;

  return (
    <div>
      {/* Sunlit Peach Plaster Editorial Hero */}
      <section
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        className="relative overflow-hidden bg-ombra-wall text-[#2a1a12]"
      >
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(640px circle at ${heroSpot.x}% ${heroSpot.y}%, rgba(255,248,242,0.52), transparent 64%)`,
          }}
        />
        <div className="bg-grain absolute inset-0" />
        <div
          aria-hidden="true"
          className="ombra-palm-shadow pointer-events-none absolute -left-24 -top-16 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(42,26,18,0.08)_0%,transparent_70%)] blur-2xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.1 } },
              }}
              className="lg:col-span-6 space-y-6"
            >
              <motion.span
                variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } }}
                className="inline-flex items-center gap-2 rounded-full border border-[rgba(42,26,18,0.16)] bg-[rgba(255,248,242,0.75)] px-4 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#2a1a12]/80 backdrop-blur-md"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#b8343a]" />
                Zero-Proof &amp; Freshly Crafted · Poured to Order
              </motion.span>

              <motion.h1
                variants={{ hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.65, ease: [0.22, 0.8, 0.18, 1] }}
                className="font-display text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-[0.94] text-[#2a1a12]"
              >
                <span className="block overflow-hidden">
                  <motion.span
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.7, ease: [0.22, 0.8, 0.18, 1] }}
                    className="block"
                  >
                    GOOD FOOD.
                  </motion.span>
                </span>
                <span className="block overflow-hidden">
                  <motion.span
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 0.8, 0.18, 1] }}
                    className="block italic text-[#b8343a]"
                  >
                    ZERO WAITING.
                  </motion.span>
                </span>
              </motion.h1>

              <motion.p
                variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}
                className="max-w-lg text-base text-[#2a1a12]/70 leading-relaxed"
              >
                Your dining experience, reimagined. Reserve a table, craft wood-fired dishes, and enjoy seamless restaurant service.
              </motion.p>

              {/* Action CTAs + Search */}
              <motion.div
                variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}
                className="flex flex-wrap items-center gap-3"
              >
                <MagneticButton
                  type="button"
                  onClick={() => navigate(isAuthenticated ? '/menu' : '/login')}
                  className="rounded-full bg-[#2a1a12] px-6 py-3 text-xs sm:text-sm font-semibold text-[#fffaf5] shadow-lg hover:bg-[#b8343a] transition"
                >
                  Order Now <ArrowRight className="h-4 w-4" />
                </MagneticButton>
                <Link
                  to="/menu"
                  className="inline-flex items-center gap-2 rounded-full border border-[rgba(42,26,18,0.2)] bg-[rgba(255,248,242,0.75)] px-6 py-3 text-xs sm:text-sm font-semibold text-[#2a1a12] backdrop-blur hover:bg-[#fffaf5] transition"
                >
                  Explore Menu
                </Link>
              </motion.div>

              <motion.form
                variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}
                onSubmit={handleHeroSearch}
                className="flex max-w-xl items-center gap-2 rounded-full border border-[rgba(42,26,18,0.16)] bg-[rgba(255,248,242,0.86)] p-1.5 backdrop-blur-xl shadow-lg focus-within:border-[#b8343a] transition"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#2a1a12]/50" />
                  <input
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Search Margherita Pizza, Mango Smoothie, Sunset..."
                    className="w-full rounded-full bg-transparent py-2 pl-10 pr-3 text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/45 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-[#2a1a12] px-5 py-2 text-xs font-semibold text-[#fffaf5] hover:bg-[#b8343a] transition"
                >
                  Find Dish
                </button>
              </motion.form>
            </motion.div>

            {/* Single Sculptural 3D Culinary Centerpiece */}
            <div className="lg:col-span-6 flex items-center justify-center">
              <ClassyCulinaryShowcase />
            </div>
          </div>

          {/* Smooth Scroll Indicator */}
          <div className="mt-8 flex justify-center">
            <a
              href="#browse-categories"
              className="inline-flex flex-col items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#2a1a12]/65 hover:text-[#b8343a] transition"
            >
              <span>Compose your sunset ↓</span>
              <motion.span
                animate={{ y: [0, 5, 0] }}
                transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
              >
                <ChevronDown className="h-4 w-4 text-[#b8343a]" />
              </motion.span>
            </a>
          </div>
        </div>

        {/* Espresso Marquee Strip */}
        <div className="border-t border-[rgba(42,26,18,0.16)] bg-[#2a1a12] text-[#f1d6c1]">
          <InfiniteMarquee items={MARQUEE_STATIONS} speed={26} />
        </div>
      </section>

      {/* Scroll-Choreographed 6-Chapter Culinary Craft Experience */}
      <FeastScrollStory menuItems={allMenuItems} />

      {/* Interactive Wood-Fired Pizza Studio & Ordering Section */}
      <CrustClubPizzaBuilder menuItems={allMenuItems} />

      {/* Culinary Categories */}
      <section id="browse-categories" ref={categoriesRef} className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#b8343a]">
              Curated Counters
            </span>
            <h2 className="mt-1 font-display text-4xl text-[#2a1a12]">
              Browse by Category
            </h2>
          </div>
          <Link to="/menu" className="text-xs font-semibold text-[#b8343a] hover:underline inline-flex items-center gap-1">
            View Full Menu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              className="gsap-cat-card"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.05, type: 'spring', stiffness: 220 }}
              whileHover={{ y: -6, scale: 1.03 }}
            >
              <Link
                to={`/menu?category=${encodeURIComponent(cat.name)}`}
                className="group block rounded-[22px] border border-[rgba(42,26,18,0.16)] bg-[rgba(255,248,242,0.86)] p-5 text-center backdrop-blur-md shadow-sm transition hover:border-[#b8343a] hover:shadow-xl"
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f1d6c1] font-display text-2xl text-[#b8343a] ring-1 ring-[rgba(42,26,18,0.12)] group-hover:bg-[#b8343a] group-hover:text-white transition-all duration-300 group-hover:rotate-6">
                  {cat.name.charAt(0)}
                </div>
                <h3 className="mt-3 text-sm font-semibold text-[#2a1a12]">{cat.name}</h3>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/60">
                  {cat._count?.foodItems ?? 0} dishes
                </p>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Popular & Featured Dishes with 3D Tilt + Quick View */}
      <section className="border-y border-[rgba(42,26,18,0.16)] bg-[#f1d6c1]/65 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#b8343a]">
                <Flame className="h-3.5 w-3.5" /> Most Ordered
              </span>
              <h2 className="mt-1 font-display text-4xl text-[#2a1a12]">
                Signature Dishes
              </h2>
            </div>
            <Link
              to="/menu"
              className="rounded-full bg-[#2a1a12] px-6 py-2.5 text-xs font-semibold text-[#fffaf5] shadow-sm hover:bg-[#b8343a] transition"
            >
              Explore All Dishes
            </Link>
          </div>

          {loadingFeatured ? (
            <LoadingState message="Preparing atelier showcase..." />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredItems.slice(0, 4).map((item, idx) => {
                const qty = getCartQty(item.id);
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.08, type: 'spring', stiffness: 200 }}
                  >
                    <TiltCard
                      maxTilt={7}
                      className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-[rgba(42,26,18,0.16)] bg-[#fffaf5] shadow-md transition hover:border-[#b8343a] hover:shadow-2xl"
                    >
                      <div
                        onClick={() => setQuickViewDish(item)}
                        className="relative h-48 cursor-pointer overflow-hidden bg-[#2a1a12]"
                      >
                        <img
                          src={getImageUrl(item.imageUrl)}
                          alt={item.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#2a1a12]/80 via-transparent to-transparent" />
                        <span className="absolute left-3 top-3 rounded-full bg-[#fffaf5]/95 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#2a1a12] shadow">
                          {item.category?.name}
                        </span>
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#2a1a12]/70 px-2.5 py-1 font-mono text-[10px] text-white opacity-0 group-hover:opacity-100 transition backdrop-blur">
                          <Eye className="h-3 w-3" /> Quick View
                        </span>
                        <span className="absolute bottom-3 left-3 font-mono text-base font-medium text-[#fffaf5] drop-shadow">
                          {formatINR(item.price)}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <h3
                          onClick={() => setQuickViewDish(item)}
                          className="cursor-pointer font-display text-xl text-[#2a1a12] hover:text-[#b8343a] transition"
                        >
                          {item.name}
                        </h3>
                        <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
                          {item.description}
                        </p>
                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                          <span className="text-[11px] font-semibold text-slate-400">{item.station?.name}</span>
                          {qty > 0 ? (
                            <div className="flex items-center gap-1.5 rounded-xl bg-orange-50 p-1 dark:bg-orange-950/50">
                              <motion.button
                                whileTap={{ scale: 0.85 }}
                                onClick={() => updateQuantity(item.id, qty - 1)}
                                className="rounded-lg bg-white p-1 text-orange-600 shadow-sm dark:bg-slate-800"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </motion.button>
                              <span className="w-5 text-center font-mono text-xs font-extrabold text-orange-700 dark:text-orange-300">
                                {qty}
                              </span>
                              <motion.button
                                whileTap={{ scale: 0.85 }}
                                onClick={() => updateQuantity(item.id, qty + 1)}
                                className="rounded-lg bg-[#b8343a] p-1 text-white shadow-sm"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </motion.button>
                            </div>
                          ) : (
                            <AddBurstButton
                              onClick={() => handleAddToCart(item)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#2a1a12] px-4 py-2 text-xs font-semibold text-[#fffaf5] shadow-sm hover:bg-[#b8343a] transition"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add
                            </AddBurstButton>
                          )}
                        </div>
                      </div>
                    </TiltCard>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Restaurant Table Reservations, Live Seating & Dining Hours */}
      <RestaurantFeaturesSection />

      {/* Restaurant Contact & Concierge Desk */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 rounded-[26px] border border-[rgba(42,26,18,0.16)] bg-[rgba(255,248,242,0.88)] p-8 shadow-md backdrop-blur-md lg:grid-cols-2">
          <div>
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#b8343a]">
              About Our Restaurant
            </span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl text-[#2a1a12]">
              Crafted for Memorable Dining &amp; Live Kitchen Speed
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#2a1a12]/70">
              Connecting our front-of-house dining tables, wood-fired pizza oven, mocktail bar, and kitchen stations directly to live guest order tracking. Every bill records immutable dish pricing with configurable GST billing.
            </p>
          </div>
          <div className="space-y-4 rounded-2xl border border-[rgba(42,26,18,0.14)] bg-[#f1d6c1]/55 p-6">
            <h3 className="font-mono text-xs font-medium uppercase tracking-widest text-[#2a1a12]">
              Concierge &amp; Reservations Desk
            </h3>
            <div className="space-y-3 text-sm text-[#2a1a12]/80">
              <p className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-[#b8343a] shrink-0" />
                {settings?.address || '42 Bistro Promenade, Culinary District'}
              </p>
              <p className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-[#b8343a] shrink-0" />
                {settings?.contactPhone || '+91 98765 43210'}
              </p>
              <p className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-[#b8343a] shrink-0" />
                {settings?.contactEmail || 'reservations@feastflow.restaurant'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <DishQuickViewModal
        dish={quickViewDish}
        onClose={() => setQuickViewDish(null)}
        onAdd={handleAddToCart}
      />
    </div>
  );
}
