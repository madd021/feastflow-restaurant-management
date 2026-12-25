import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Flame, Leaf, MapPin, Clock, Users, Gift, UtensilsCrossed, Sparkles } from 'lucide-react';
import { formatINR, getImageUrl } from '../utils/format';
import { AddBurstButton } from './MotionPrimitives';

function getDishHighlights(dish) {
  const name = (dish?.name || '').toLowerCase();
  const cat = (dish?.category?.name || '').toLowerCase();

  if (name.includes('artisan chef signature meal')) {
    return {
      prepTime: '15–20 min',
      serves: '2 Guests',
      spice: 'Medium · Balanced',
      details:
        'A curated tasting platter showcasing our house bestsellers together — crafted for sharing or a complete restaurant feast. Prepared fresh across our grill, dosa, and wood-fired stations.',
      includes: [
        'Artisan grilled brioche burger duo with aged cheddar & house sauce',
        'Crisp golden masala dosa served with hot sambar & fresh chutneys',
        'Personal wood-fired paneer tikka pizza with blistered crust',
        'Two chilled house cold coffees drizzled with rich cocoa',
      ],
    };
  }

  if (cat.includes('meal')) {
    return {
      prepTime: '15–18 min',
      serves: '1–2 Guests',
      spice: 'Medium',
      details: 'A balanced restaurant combo meal assembled fresh to order with warm mains, flavorful sides, and house accompaniments.',
      includes: ['Freshly cooked main entrée', 'Crisp house side & signature dip', 'Balanced spices made to order'],
    };
  }

  if (cat.includes('burger')) {
    return {
      prepTime: '10–12 min',
      serves: '1 Guest',
      spice: 'Mild–Medium',
      details: 'Built on a lightly toasted artisan bun with crisp greens, melted cheese, and house-whisked signature dressing.',
      includes: ['Toasted sesame or brioche bun', 'House signature burger sauce', 'Served hot off the grill'],
    };
  }

  if (cat.includes('south indian')) {
    return {
      prepTime: '10–14 min',
      serves: '1 Guest',
      spice: 'Mild–Medium',
      details: 'Authentic South Indian comfort cooked to order using slow-fermented batter, fragrant spices, and pure ghee.',
      includes: ['Steaming aromatic sambar', 'Fresh ground coconut chutney', 'Crisp golden finish'],
    };
  }

  if (cat.includes('biryani')) {
    return {
      prepTime: '14–18 min',
      serves: '1–2 Guests',
      spice: 'Aromatic · Medium',
      details: 'Long-grain aged basmati slow-cooked on dum with saffron, caramelized onions, and whole roasted spices.',
      includes: ['Saffron-infused basmati rice', 'Fresh mint & crispy birista garnish', 'Paired with cooling raita'],
    };
  }

  if (cat.includes('chinese')) {
    return {
      prepTime: '10–12 min',
      serves: '1–2 Guests',
      spice: 'Medium–Spicy',
      details: 'Wok-tossed at high flame for authentic smoky depth with crisp vegetables and savory soy-garlic glaze.',
      includes: ['High-flame wok toss', 'Crisp garden vegetables & scallions', 'House Indo-Chinese sauce'],
    };
  }

  if (cat.includes('fries')) {
    return {
      prepTime: '7–9 min',
      serves: '1–2 Guests',
      spice: name.includes('peri') ? 'Zesty · Spicy' : 'Mild',
      details: 'Double-fried for a shatteringly crisp exterior and fluffy center, seasoned immediately while piping hot.',
      includes: ['Golden crisp cut potatoes', 'Signature house seasoning', 'Creamy dipping sauce on the side'],
    };
  }

  if (cat.includes('starter')) {
    return {
      prepTime: '10–14 min',
      serves: '2 Guests',
      spice: 'Medium–Spicy',
      details: 'Savory small plate designed to kick off your table — crisp, bold, and garnished fresh from the pass.',
      includes: ['Served piping hot to share', 'Fresh herb & scallion finish', 'Paired with house chutney or glaze'],
    };
  }

  return {
    prepTime: '10–15 min',
    serves: '1 Guest',
    spice: 'Custom',
    details: 'Prepared fresh on order at our dedicated restaurant kitchen station using handpicked daily ingredients.',
    includes: ['Cooked fresh on order', 'Quality-checked at the pass', 'Eligible for 10% loyalty rewards'],
  };
}

export default function DishQuickViewModal({ dish, onClose, onAdd }) {
  const highlights = dish ? getDishHighlights(dish) : null;
  const rewardPts = dish ? (Number(dish.price || 0) * 0.1).toFixed(2) : '0.00';

  return (
    <AnimatePresence>
      {dish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2a1a12]/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[rgba(42,26,18,0.16)] bg-[#fffaf5] text-[#2a1a12] shadow-2xl"
          >
            {/* Hero Image Header */}
            <div className="relative h-64 bg-[#2a1a12]">
              <img
                src={getImageUrl(dish.imageUrl)}
                alt={dish.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2a1a12]/88 via-[#2a1a12]/20 to-[#2a1a12]/25" />

              <button
                type="button"
                onClick={onClose}
                aria-label="Close dish details"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-[#fffaf5]/90 text-[#2a1a12] shadow-md backdrop-blur transition hover:bg-[#b8343a] hover:text-white hover:border-[#b8343a]"
              >
                <X className="h-4 w-4" />
              </button>

              <span className="absolute left-4 top-4 rounded-full border border-[rgba(42,26,18,0.12)] bg-[#fffaf5]/95 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2a1a12] shadow">
                #{dish.foodCode} · {dish.category?.name}
              </span>

              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                <h3 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-[#fffaf5] drop-shadow">
                  {dish.name}
                </h3>
                <span className="shrink-0 rounded-xl bg-[#2a1a12]/70 px-3 py-1 font-mono text-xl sm:text-2xl font-bold text-[#f2a431] backdrop-blur-sm border border-[#f2a431]/30">
                  {formatINR(dish.price)}
                </span>
              </div>
            </div>

            {/* Warm Cream Content Body */}
            <div className="p-6 space-y-5">
              {/* Tags Row */}
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3c2a4] bg-[#f1d6c1]/70 px-3 py-1 text-[#2a1a12]">
                  <MapPin className="h-3.5 w-3.5 text-[#b8343a]" /> {dish.station?.name}
                </span>
                {dish.isVegetarian ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800">
                    <Leaf className="h-3.5 w-3.5" /> Pure Vegetarian
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#b8343a]/25 bg-[#b8343a]/10 px-3 py-1 text-[#b8343a]">
                    <UtensilsCrossed className="h-3.5 w-3.5" /> Non-Vegetarian
                  </span>
                )}
                {dish.isFeatured && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-amber-50 px-3 py-1 text-amber-800">
                    <Flame className="h-3.5 w-3.5 text-[#d49022]" /> Chef&apos;s Favorite
                  </span>
                )}
              </div>

              {/* About This Dish Description */}
              <div className="space-y-1.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#b8343a]">
                  About This Dish
                </p>
                <p className="text-sm leading-relaxed text-[#2a1a12]/90">
                  {dish.description || highlights.details}
                </p>
                {dish.description && highlights.details !== dish.description && (
                  <p className="text-xs leading-relaxed text-[#2a1a12]/65">
                    {highlights.details}
                  </p>
                )}
              </div>

              {/* Quick Info Strip */}
              <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-[rgba(42,26,18,0.1)] bg-[#f4efe7] p-3 text-center">
                <div className="space-y-0.5">
                  <div className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/55">
                    <Clock className="h-3 w-3 text-[#b8343a]" /> Prep Time
                  </div>
                  <p className="text-xs font-bold text-[#2a1a12]">{highlights.prepTime}</p>
                </div>
                <div className="space-y-0.5 border-x border-[rgba(42,26,18,0.1)]">
                  <div className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/55">
                    <Users className="h-3 w-3 text-[#b8343a]" /> Serves
                  </div>
                  <p className="text-xs font-bold text-[#2a1a12]">{highlights.serves}</p>
                </div>
                <div className="space-y-0.5">
                  <div className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/55">
                    <Gift className="h-3 w-3 text-[#d49022]" /> Rewards
                  </div>
                  <p className="text-xs font-bold text-[#b47412]">+{rewardPts} pts</p>
                </div>
              </div>

              {/* Highlights / What's Included */}
              <div className="rounded-2xl border border-dashed border-[rgba(42,26,18,0.18)] bg-[#f1d6c1]/25 p-4">
                <p className="mb-2 inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#2a1a12]/70">
                  <Sparkles className="h-3 w-3 text-[#b8343a]" /> What Makes It Special
                </p>
                <ul className="space-y-1.5 text-xs text-[#2a1a12]/80">
                  {highlights.includes.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b8343a]" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between gap-3 border-t border-dashed border-[rgba(42,26,18,0.18)] pt-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/50">Spice Profile</p>
                  <p className="text-xs font-bold text-[#2a1a12]">{highlights.spice}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full border border-[rgba(42,26,18,0.18)] bg-white px-5 py-2.5 text-xs font-bold text-[#2a1a12]/80 transition hover:border-[#2a1a12] hover:text-[#2a1a12]"
                  >
                    Close
                  </button>
                  <AddBurstButton
                    disabled={!dish.isAvailable}
                    onClick={() => {
                      onAdd(dish);
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-[#b8343a] px-6 py-2.5 text-xs font-bold text-[#fffaf5] shadow-md transition hover:bg-[#2a1a12] disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    {dish.isAvailable ? 'Add to Tray' : 'Sold Out'}
                  </AddBurstButton>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
