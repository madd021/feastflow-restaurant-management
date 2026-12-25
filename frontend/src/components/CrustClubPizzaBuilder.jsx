import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  RotateCcw,
  Check,
  ShoppingBag,
  Sparkles,
  Plus,
  X,
  ArrowRight,
  GripHorizontal,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/format';

const BASE_CRUST_PRICE = 120;

const SAUCES = [
  {
    id: 'marinara',
    name: 'Marinara',
    subtitle: 'San Marzano tomatoes',
    price: 20,
    swatch: '#d63324',
    image: '/images/pizza/marinara.jpg',
    glaze: null,
  },
  {
    id: 'garlic-cream',
    name: 'Garlic cream',
    subtitle: 'Confited garlic Alfredo',
    price: 35,
    swatch: '#efe4c8',
    image: '/images/pizza/garlic-cream.jpg',
    glaze: null,
  },
  {
    id: 'basil-pesto',
    name: 'Basil pesto',
    subtitle: 'Genovese stone-ground',
    price: 45,
    swatch: '#4a8b31',
    image: '/images/pizza/basil-pesto.jpg',
    glaze: null,
  },
  {
    id: 'peri-peri',
    name: 'Peri-Peri sauce',
    subtitle: 'Fiery bird’s-eye chilli',
    price: 40,
    swatch: '#e0451f',
    image: '/images/pizza/marinara.jpg',
    glaze: 'radial-gradient(circle, rgba(240,104,28,0.62) 0%, rgba(196,42,16,0.52) 72%, rgba(140,22,12,0.18) 100%)',
  },
  {
    id: 'makhani',
    name: 'Makhani sauce',
    subtitle: 'Velvety butter tomato',
    price: 45,
    swatch: '#d96b27',
    image: '/images/pizza/garlic-cream.jpg',
    glaze: 'radial-gradient(circle, rgba(226,118,46,0.72) 0%, rgba(196,86,28,0.62) 74%, rgba(164,66,22,0.2) 100%)',
  },
  {
    id: 'bbq',
    name: 'BBQ sauce',
    subtitle: 'Smoky hickory glaze',
    price: 40,
    swatch: '#5c2818',
    image: '/images/pizza/marinara.jpg',
    glaze: 'radial-gradient(circle, rgba(72,26,14,0.82) 0%, rgba(92,32,16,0.76) 72%, rgba(56,18,10,0.3) 100%)',
  },
];

const CHEESES = [
  {
    id: 'mozzarella',
    name: 'Fresh Mozzarella',
    subtitle: 'Fior di latte',
    price: 40,
    count: 14,
    unitSize: 34,
    image: '/images/pizza/sprites/mozzarella.png',
    layer: 'cheese',
  },
  {
    id: 'cheddar',
    name: 'Aged Cheddar',
    subtitle: 'Sharp orange',
    price: 35,
    count: 10,
    unitSize: 34,
    image: '/images/pizza/sprites/cheddar.png',
    layer: 'cheese',
  },
  {
    id: 'parmesan',
    name: 'Parmesan',
    subtitle: 'Parmigiano-Reggiano',
    price: 45,
    count: 9,
    unitSize: 32,
    image: '/images/pizza/sprites/parmesan.png',
    layer: 'cheese',
  },
  {
    id: 'gorgonzola',
    name: 'Gorgonzola',
    subtitle: 'Italian blue cheese',
    price: 50,
    count: 8,
    unitSize: 34,
    image: '/images/pizza/sprites/gorgonzola.png',
    layer: 'cheese',
  },
  {
    id: 'feta',
    name: 'Feta',
    subtitle: 'Creamy Greek herbed',
    price: 40,
    count: 8,
    unitSize: 34,
    image: '/images/pizza/sprites/feta.png',
    layer: 'cheese',
  },
  {
    id: 'emmental',
    name: 'Swiss Emmental',
    subtitle: 'Nutty & holey',
    price: 45,
    count: 9,
    unitSize: 34,
    image: '/images/pizza/sprites/emmental.png',
    layer: 'cheese',
  },
  {
    id: 'gouda',
    name: 'Gouda',
    subtitle: 'Smoky aged Dutch',
    price: 45,
    count: 9,
    unitSize: 34,
    image: '/images/pizza/sprites/gouda.png',
    layer: 'cheese',
  },
];

const TOPPINGS = [
  {
    id: 'pepperoni',
    name: 'Pepperoni',
    price: 45,
    count: 12,
    unitSize: 38,
    image: '/images/pizza/sprites/pepperoni.png',
    veg: false,
    layer: 'topping',
  },
  {
    id: 'mushrooms',
    name: 'Mushrooms',
    price: 35,
    count: 10,
    unitSize: 35,
    image: '/images/pizza/sprites/mushrooms.png',
    veg: true,
    layer: 'topping',
  },
  {
    id: 'basil',
    name: 'Fresh basil',
    price: 25,
    count: 9,
    unitSize: 36,
    image: '/images/pizza/sprites/basil.png',
    veg: true,
    layer: 'topping',
  },
  {
    id: 'olives',
    name: 'Black olives',
    price: 30,
    count: 14,
    unitSize: 22,
    image: '/images/pizza/sprites/olives.png',
    veg: true,
    layer: 'topping',
  },
  {
    id: 'tomato',
    name: 'Heirloom tomato',
    price: 25,
    count: 8,
    unitSize: 36,
    image: '/images/pizza/sprites/tomato.png',
    veg: true,
    layer: 'topping',
  },
  {
    id: 'paneer-tikka',
    name: 'Paneer tikka',
    price: 45,
    count: 10,
    unitSize: 31,
    image: '/images/pizza/sprites/paneer-tikka.png',
    veg: true,
    layer: 'topping',
  },
  {
    id: 'bell-pepper',
    name: 'Bell pepper',
    price: 30,
    count: 10,
    unitSize: 32,
    image: '/images/pizza/sprites/bell-pepper.png',
    veg: true,
    layer: 'topping',
  },
  {
    id: 'onions',
    name: 'Red onions',
    price: 25,
    count: 12,
    unitSize: 32,
    image: '/images/pizza/sprites/onions.png',
    veg: true,
    layer: 'topping',
  },
  {
    id: 'bacon',
    name: 'Bacon',
    price: 55,
    count: 10,
    unitSize: 40,
    image: '/images/pizza/sprites/bacon.png',
    veg: false,
    layer: 'topping',
  },
  {
    id: 'pineapple',
    name: 'Pineapple',
    price: 35,
    count: 9,
    unitSize: 32,
    image: '/images/pizza/sprites/pineapple.png',
    veg: true,
    layer: 'topping',
  },
  {
    id: 'jalapenos',
    name: 'Jalapeños',
    price: 25,
    count: 11,
    unitSize: 30,
    image: '/images/pizza/sprites/jalapenos.png',
    veg: true,
    layer: 'topping',
  },
  {
    id: 'spinach',
    name: 'Spinach',
    price: 25,
    count: 10,
    unitSize: 34,
    image: '/images/pizza/sprites/spinach.png',
    veg: true,
    layer: 'topping',
  },
];

const ALL_INGREDIENTS = [...CHEESES, ...TOPPINGS];

const INITIAL_PIES = () => [
  {
    id: 1,
    sauceId: 'marinara',
    cheeses: ['mozzarella'],
    toppings: ['basil'],
    bakePhase: 'prep', // prep | peel | entering | baking | baked
    countdown: 0,
    addedToOrder: false,
  },
  {
    id: 2,
    sauceId: 'garlic-cream',
    cheeses: ['mozzarella', 'cheddar'],
    toppings: ['mushrooms'],
    bakePhase: 'prep',
    countdown: 0,
    addedToOrder: false,
  },
  {
    id: 3,
    sauceId: 'basil-pesto',
    cheeses: ['mozzarella', 'parmesan', 'gorgonzola', 'feta'],
    toppings: ['olives'],
    bakePhase: 'prep',
    countdown: 0,
    addedToOrder: false,
  },
];

// Deterministic golden-angle scatter inside the dough circle (r <= 40% stays cleanly inside sauce!)
function getScatterCoordinates(itemId, count, pieSeed = 1, isCheese = false) {
  const offsetMap = {
    mozzarella: 1.7,
    cheddar: 0.9,
    parmesan: 2.3,
    gorgonzola: 3.1,
    feta: 4.5,
    emmental: 5.6,
    gouda: 6.2,
    pepperoni: 0.4,
    mushrooms: 2.9,
    basil: 4.1,
    olives: 5.2,
    tomato: 3.7,
    'paneer-tikka': 1.3,
    'bell-pepper': 2.5,
    onions: 4.8,
    bacon: 0.8,
    pineapple: 3.3,
    jalapenos: 5.4,
    spinach: 6.0,
  };
  const seed = (offsetMap[itemId] || 1) + pieSeed * 0.65;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const maxR = isCheese ? 33 : 38;
  const items = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.52) / count;
    const radiusPct = 7 + Math.sqrt(t) * maxR;
    const angle = i * goldenAngle + seed;
    const x = 50 + Math.cos(angle) * radiusPct;
    const y = 50 + Math.sin(angle) * radiusPct;
    const rot = Math.round(((i * 73 + seed * 40) % 360) - 180);
    const scaleJitter = 0.86 + ((i * 37) % 24) / 100;
    items.push({ x, y, rot, scale: scaleJitter, delay: Math.min(i * 0.025, 0.32) });
  }
  return items;
}

// Real photographic transparent PNG sprite renderer
function RealIngredientImg({ item, size = 32, baked = false, className = '' }) {
  return (
    <img
      src={item.image}
      alt={item.name}
      width={size}
      height={size}
      draggable={false}
      style={{ width: size, height: size }}
      className={`pointer-events-none select-none object-contain transition-[filter] duration-700 ${
        baked
          ? item.layer === 'cheese'
            ? 'drop-shadow-[0_2px_4px_rgba(68,30,10,0.42)] brightness-[0.99] contrast-[1.06] saturate-[1.18] sepia-[0.14]'
            : 'drop-shadow-[0_2px_4px_rgba(24,10,4,0.52)] brightness-[0.92] contrast-[1.08] saturate-[1.1]'
          : 'drop-shadow-[0_3px_5px_rgba(18,10,6,0.38)]'
      } ${className}`}
    />
  );
}

export default function CrustClubPizzaBuilder({ menuItems = [], targetItem = null, onAddedToCart }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem, grandTotal: cartGrandTotal, openDrawer } = useCart();

  const [pies, setPies] = useState(INITIAL_PIES);
  const [activePieIdx, setActivePieIdx] = useState(0);
  const [undoStack, setUndoStack] = useState([]);
  const [statusMessage, setStatusMessage] = useState(
    'Marinara & Fresh Mozzarella on. Drag or tap cheeses & toppings.'
  );
  const [dragging, setDragging] = useState(null);

  const stageRef = useRef(null);
  const pieZoneRef = useRef(null);
  const timersRef = useRef([]);

  const activePie = pies[activePieIdx];
  const activeSauce = SAUCES.find((s) => s.id === activePie.sauceId) || SAUCES[0];

  const isBakingBusy =
    activePie.bakePhase === 'peel' ||
    activePie.bakePhase === 'entering' ||
    activePie.bakePhase === 'baking';

  // Preload all 4 studio scene photos + all 11 real cutout PNG sprites
  useEffect(() => {
    [
      ...SAUCES.map((s) => s.image),
      '/images/pizza/oven.jpg',
      ...ALL_INGREDIENTS.map((i) => i.image),
    ].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const pieTotal = useMemo(() => {
    const cheeseSum = activePie.cheeses.reduce((sum, id) => {
      const c = CHEESES.find((item) => item.id === id);
      return sum + (c ? c.price : 0);
    }, 0);
    const toppingSum = activePie.toppings.reduce((sum, id) => {
      const t = TOPPINGS.find((item) => item.id === id);
      return sum + (t ? t.price : 0);
    }, 0);
    return BASE_CRUST_PRICE + activeSauce.price + cheeseSum + toppingSum;
  }, [activePie.cheeses, activePie.toppings, activeSauce.price]);

  const scatterMap = useMemo(() => {
    const map = {};
    activePie.cheeses.forEach((id) => {
      const item = CHEESES.find((c) => c.id === id);
      if (item) map[id] = getScatterCoordinates(id, item.count, activePie.id, true);
    });
    activePie.toppings.forEach((id) => {
      const item = TOPPINGS.find((t) => t.id === id);
      if (item) map[id] = getScatterCoordinates(id, item.count, activePie.id, false);
    });
    return map;
  }, [activePie.cheeses, activePie.toppings, activePie.id]);

  const pushUndo = (snapshotPies) => {
    setUndoStack((prev) => [...prev.slice(-14), JSON.parse(JSON.stringify(snapshotPies))]);
  };

  const handleSelectSauce = (sauce) => {
    if (isBakingBusy || activePie.sauceId === sauce.id) return;
    pushUndo(pies);
    setPies((prev) =>
      prev.map((p, idx) =>
        idx === activePieIdx ? { ...p, sauceId: sauce.id, bakePhase: 'prep', addedToOrder: false } : p
      )
    );
    setStatusMessage(`${sauce.name} on.`);
  };

  const handleApplyIngredient = (item, forceAdd = false) => {
    if (isBakingBusy) return;
    const key = item.layer === 'cheese' ? 'cheeses' : 'toppings';
    const exists = activePie[key].includes(item.id);
    if (exists && !forceAdd) {
      pushUndo(pies);
      setPies((prev) =>
        prev.map((p, idx) =>
          idx === activePieIdx
            ? {
                ...p,
                [key]: p[key].filter((id) => id !== item.id),
                bakePhase: 'prep',
                addedToOrder: false,
              }
            : p
        )
      );
      setStatusMessage(`${item.name} removed.`);
      return;
    }
    if (!exists) {
      pushUndo(pies);
      setPies((prev) =>
        prev.map((p, idx) =>
          idx === activePieIdx
            ? {
                ...p,
                [key]: [...p[key], item.id],
                bakePhase: 'prep',
                addedToOrder: false,
              }
            : p
        )
      );
    }
    setStatusMessage(
      item.layer === 'cheese'
        ? `${item.name} melted layer added · ${item.count} portions scattered.`
        : `${item.name} on. ${item.count} pieces scattered.`
    );
  };

  const checkPointInsidePie = (clientX, clientY) => {
    if (!pieZoneRef.current) return false;
    const rect = pieZoneRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = Math.max(rect.width, rect.height) * 0.56;
    return Math.hypot(clientX - cx, clientY - cy) <= radius;
  };

  const handleIngredientPointerDown = (e, item) => {
    if (isBakingBusy || e.button > 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const onMove = (moveEvent) => {
      if (!moved && Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > 6) {
        moved = true;
      }
      if (moved) {
        const overPie = checkPointInsidePie(moveEvent.clientX, moveEvent.clientY);
        setDragging({ item, x: moveEvent.clientX, y: moveEvent.clientY, isOverPie: overPie });
        setStatusMessage(
          overPie
            ? `Release over the pizza to scatter ${item.name.toLowerCase()}.`
            : `Drag ${item.name.toLowerCase()} onto the pie...`
        );
      }
    };

    const onUp = (upEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (moved) {
        const overPie = checkPointInsidePie(upEvent.clientX, upEvent.clientY);
        setDragging(null);
        if (overPie) {
          handleApplyIngredient(item, true);
        } else {
          setStatusMessage(`${activeSauce.name} on. Drag cancelled.`);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleUndo = () => {
    if (isBakingBusy || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setPies(previous);
    setStatusMessage('Reverted last change.');
  };

  const handleBakePizza = () => {
    if (isBakingBusy) return;
    const targetIdx = activePieIdx;

    const setPieState = (patch) => {
      setPies((prev) => prev.map((p, idx) => (idx === targetIdx ? { ...p, ...patch } : p)));
    };

    setPieState({ bakePhase: 'peel', countdown: 3, addedToOrder: false });
    setStatusMessage('Sliding it onto the peel...');

    const t1 = setTimeout(() => {
      setPieState({ bakePhase: 'entering', countdown: 3 });
      setStatusMessage('Off to the wood-fired oven.');
    }, 650);

    const t2 = setTimeout(() => {
      setPieState({ bakePhase: 'baking', countdown: 3 });
      setStatusMessage('In the wood-fired oven · 485°C.');
    }, 1250);

    const t3 = setTimeout(() => {
      setPieState({ bakePhase: 'baking', countdown: 2 });
    }, 2250);

    const t4 = setTimeout(() => {
      setPieState({ bakePhase: 'baking', countdown: 1 });
    }, 3250);

    const t5 = setTimeout(() => {
      setPieState({ bakePhase: 'baked', countdown: 0 });
      setStatusMessage('Baked golden at 485°C. Cheese bubbling — ready to order!');
    }, 4250);

    timersRef.current.push(t1, t2, t3, t4, t5);
  };

  const handleAddPizzaToOrder = () => {
    if (!isAuthenticated) {
      toast.error('Please sign in first to order your custom pizza.');
      navigate('/login', { state: { from: { pathname: '/' } } });
      return;
    }

    const matchedPizzaItem =
      targetItem ||
      menuItems.find((item) => item.name.toLowerCase().includes('margherita')) ||
      menuItems.find((item) => item.name.toLowerCase().includes('pizza')) ||
      menuItems[0];

    const cheeseItems = activePie.cheeses
      .map((id) => CHEESES.find((c) => c.id === id))
      .filter(Boolean);
    const toppingItems = activePie.toppings
      .map((id) => TOPPINGS.find((t) => t.id === id))
      .filter(Boolean);

    const sortedCheeseIds = [...activePie.cheeses].sort();
    const sortedToppingIds = [...activePie.toppings].sort();
    const summaryParts = [
      activeSauce.name,
      ...cheeseItems.map((c) => c.name),
      ...toppingItems.map((t) => t.name),
    ];

    if (matchedPizzaItem) {
      const cartKey = `${matchedPizzaItem.id}::pizza:${activeSauce.id}|c:${sortedCheeseIds.join(',')}|t:${sortedToppingIds.join(',')}`;
      const customization = {
        type: 'PIZZA',
        crust: '12" hand-stretched dough',
        crustPrice: BASE_CRUST_PRICE,
        sauceId: activeSauce.id,
        sauceName: activeSauce.name,
        saucePrice: activeSauce.price,
        cheeseIds: sortedCheeseIds,
        cheeses: cheeseItems.map((c) => ({ id: c.id, name: c.name, price: c.price })),
        toppingIds: sortedToppingIds,
        toppings: toppingItems.map((t) => ({ id: t.id, name: t.name, price: t.price })),
        summary: summaryParts.join(' · '),
        breakdown: [
          { group: 'Crust', label: '12" hand-stretched dough', price: BASE_CRUST_PRICE },
          { group: 'Sauce', label: activeSauce.name, price: activeSauce.price },
          ...cheeseItems.map((c) => ({ group: 'Cheese', label: c.name, price: c.price })),
          ...toppingItems.map((t) => ({ group: 'Topping', label: t.name, price: t.price })),
        ],
      };

      addItem(
        {
          ...matchedPizzaItem,
          foodItemId: matchedPizzaItem.id,
          cartKey,
          name: 'Custom Wood-Fired Pizza',
          price: pieTotal,
          isCustomized: true,
          customization,
        },
        1
      );
      setPies((prev) =>
        prev.map((p, idx) => (idx === activePieIdx ? { ...p, addedToOrder: true } : p))
      );
      toast.success(`Added custom wood-fired Pie #${activePie.id} (₹${pieTotal}) to tray!`);
      onAddedToCart?.();
      openDrawer?.();
    } else {
      navigate('/menu?category=Pizzas');
    }
  };

  const inOvenScene = activePie.bakePhase === 'entering' || activePie.bakePhase === 'baking';
  const onPeelScene = activePie.bakePhase === 'peel' || inOvenScene;
  const isBaked = activePie.bakePhase === 'baked';

  return (
    <section
      id="pizza-atelier"
      aria-label="Crust Club Build Your Pizza"
      className="border-t border-[rgba(42,26,18,0.16)] bg-[#f4efe7] py-14 text-[#1d1714]"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* Studio Masthead Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[rgba(29,23,20,0.12)] pb-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#b8343a] text-white shadow-sm">
              <Flame className="h-4 w-4" />
            </span>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1d1714]">
              CRUST CLUB · PIZZA ATELIER
            </span>
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#1d1714]/55">
            Wood-fired, Neapolitan-style · 90 seconds at 485°C
          </p>

          <button
            type="button"
            onClick={() => openDrawer?.()}
            className="inline-flex items-center gap-2 rounded-full bg-[#1d1714] px-4 py-2 font-mono text-[11px] font-medium text-[#fffaf5] shadow transition hover:bg-[#b8343a]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Your order · {formatINR(cartGrandTotal)}
          </button>
        </div>

        {/* Editorial Headline Row */}
        <div className="mt-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <h2 className="font-display font-bold text-5xl uppercase leading-[0.95] tracking-tight text-[#1d1714] sm:text-6xl lg:text-[72px]">
            BUILD YOUR <span className="text-[#b8343a]">PIZZA.</span>
          </h2>
          <p className="max-w-sm font-serif text-sm italic leading-relaxed text-[#1d1714]/65 lg:text-right">
            Pick a sauce, blend artisan cheeses, then drag real toppings onto the dough before sending it into the 485°C brick oven.
          </p>
        </div>

        {/* 3-Column Interactive Studio Workbench */}
        <div className="mt-8 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* LEFT WORKBENCH: SAUCE + CHEESE + REAL TOPPINGS */}
          <div className="lg:col-span-3 space-y-5 rounded-2xl border border-[rgba(29,23,20,0.1)] bg-white/85 p-4 shadow-sm backdrop-blur">
            {/* 1. SAUCE */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1d1714]/55">
                  Sauce
                </span>
                <span className="font-mono text-[10px] text-[#b8343a]">{activeSauce.name}</span>
              </div>
              <div className="space-y-1.5">
                {SAUCES.map((sauce) => {
                  const selected = activePie.sauceId === sauce.id;
                  return (
                    <button
                      key={sauce.id}
                      type="button"
                      disabled={isBakingBusy}
                      onClick={() => handleSelectSauce(sauce)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition ${
                        selected
                          ? 'border-[#1d1714] bg-[#fffaf5] shadow-sm ring-1 ring-[#1d1714]/15'
                          : 'border-[rgba(29,23,20,0.1)] bg-white hover:border-[#b8343a]/50'
                      } disabled:opacity-60`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-black/15 shadow-inner"
                        style={{ backgroundColor: sauce.swatch }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-[#1d1714]">{sauce.name}</span>
                        <span className="block truncate text-[10px] text-[#1d1714]/55">{sauce.subtitle}</span>
                      </span>
                      <span className="font-mono text-[10px] font-medium text-[#1d1714]/70">
                        +₹{sauce.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. CHEESE SECTION (Multi-select blend of 6 real artisan cheeses!) */}
            <div className="border-t border-[rgba(29,23,20,0.08)] pt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1d1714]/55">
                  Cheese ({activePie.cheeses.length})
                </span>
                <span className="font-mono text-[10px] text-[#b47412]">Mix &amp; layer</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {CHEESES.map((cheese) => {
                  const active = activePie.cheeses.includes(cheese.id);
                  return (
                    <motion.button
                      key={cheese.id}
                      type="button"
                      disabled={isBakingBusy}
                      whileHover={{ y: -1.5 }}
                      whileTap={{ scale: 0.96 }}
                      onPointerDown={(e) => handleIngredientPointerDown(e, cheese)}
                      onClick={() => handleApplyIngredient(cheese, false)}
                      className={`group relative flex flex-col items-center rounded-xl border p-2 text-center select-none touch-none transition ${
                        active
                          ? 'border-[#d49022] bg-[#fff9ec] shadow-sm'
                          : 'border-[rgba(29,23,20,0.1)] bg-white hover:border-[#d49022]/60'
                      } disabled:opacity-60`}
                    >
                      {active && (
                        <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#d49022] text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                      <div className="mb-1 flex h-10 w-10 items-center justify-center transition-transform group-hover:scale-110">
                        <RealIngredientImg item={cheese} size={36} />
                      </div>
                      <span className="text-[11px] font-semibold leading-tight text-[#1d1714]">
                        {cheese.name}
                      </span>
                      <span className="text-[9px] text-[#1d1714]/50 truncate max-w-full">
                        {cheese.subtitle}
                      </span>
                      <span className="mt-0.5 font-mono text-[10px] font-medium text-[#b47412]">
                        +₹{cheese.price}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* 3. TOPPINGS SECTION (5 real transparent cutout objects!) */}
            <div className="border-t border-[rgba(29,23,20,0.08)] pt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1d1714]/55">
                  Toppings ({activePie.toppings.length})
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#1d1714]/45">
                  <GripHorizontal className="h-3 w-3" /> Drag or tap
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {TOPPINGS.map((topping) => {
                  const active = activePie.toppings.includes(topping.id);
                  return (
                    <motion.button
                      key={topping.id}
                      type="button"
                      disabled={isBakingBusy}
                      whileHover={{ y: -1.5 }}
                      whileTap={{ scale: 0.96 }}
                      onPointerDown={(e) => handleIngredientPointerDown(e, topping)}
                      onClick={() => handleApplyIngredient(topping, false)}
                      className={`group relative flex flex-col items-center rounded-xl border p-2 text-center select-none touch-none transition ${
                        active
                          ? 'border-[#b8343a] bg-[#fff5f4] shadow-sm'
                          : 'border-[rgba(29,23,20,0.1)] bg-white hover:border-[#1d1714]/35'
                      } disabled:opacity-60`}
                    >
                      {active && (
                        <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#b8343a] text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                      <div className="mb-1 flex h-10 w-10 items-center justify-center transition-transform group-hover:scale-110">
                        <RealIngredientImg item={topping} size={36} />
                      </div>
                      <span className="text-[11px] font-semibold leading-tight text-[#1d1714]">
                        {topping.name}
                      </span>
                      <span className="mt-0.5 font-mono text-[10px] text-[#1d1714]/55">
                        +₹{topping.price}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <p className="mt-2.5 text-[10px] leading-relaxed text-[#1d1714]/55">
                Drag any cheese or topping onto the pie, or tap to toggle. Release outside to cancel.
              </p>
            </div>
          </div>

          {/* CENTER WORKBENCH: PREP TABLE / WOOD-FIRED OVEN STAGE */}
          <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-[#2c2521] bg-[#191716] shadow-2xl lg:sticky lg:top-24">
            {/* Dark Chrome Bar + Pie Selector Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#171514] px-4 py-2.5 text-white">
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    inOvenScene ? 'animate-ping bg-[#ff6d3b]' : isBaked ? 'bg-emerald-400' : 'bg-[#b8343a]'
                  }`}
                />
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-white/85">
                  {inOvenScene
                    ? 'Wood-Fired Oven'
                    : isBaked
                      ? 'Hot From The Oven'
                      : 'Prep Table'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {pies.map((pie, idx) => (
                  <button
                    key={pie.id}
                    type="button"
                    disabled={isBakingBusy}
                    onClick={() => {
                      setActivePieIdx(idx);
                      const sauceName = SAUCES.find((s) => s.id === pie.sauceId)?.name || 'Marinara';
                      setStatusMessage(
                        `Pie #${pie.id} · ${sauceName} · ${pie.cheeses.length} cheese${pie.cheeses.length === 1 ? '' : 's'}, ${pie.toppings.length} topping${pie.toppings.length === 1 ? '' : 's'}.`
                      );
                    }}
                    className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition ${
                      idx === activePieIdx
                        ? 'bg-[#fffaf5] font-semibold text-[#1d1714]'
                        : 'bg-white/10 text-white/70 hover:bg-white/20'
                    }`}
                  >
                    Pie {pie.id}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive 4:3 Photorealistic Stage */}
            <div
              ref={stageRef}
              className="relative aspect-[4/3] w-full overflow-hidden bg-[#141210]"
              style={{ perspective: '950px' }}
            >
              {/* Layer 1: Pixel-Locked Overhead Kraft Box & Terrazzo Prep Table */}
              <motion.img
                key={activeSauce.image}
                src={activeSauce.image}
                alt={`Hand-stretched pizza dough with ${activeSauce.name}`}
                initial={{ opacity: 0.72 }}
                animate={{
                  opacity: inOvenScene ? 0 : 1,
                  scale: inOvenScene ? 1.06 : 1,
                }}
                transition={{ duration: 0.5, ease: [0.22, 0.8, 0.18, 1] }}
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
              />

              {/* Pixel-locked translucent sauce glaze for Peri-Peri, Makhani & BBQ */}
              {activeSauce.glaze && !inOvenScene && (
                <div
                  aria-hidden="true"
                  style={{
                    left: '50%',
                    top: '56.5%',
                    width: '39%',
                    aspectRatio: '1 / 1',
                    transform: 'translate(-50%, -50%)',
                    background: activeSauce.glaze,
                    filter: 'blur(3px)',
                  }}
                  className="pointer-events-none absolute z-10 rounded-full mix-blend-multiply transition-all duration-300"
                />
              )}

              {/* Layer 2: Wood-Fired Domed Brick Oven Backdrop */}
              <motion.div
                initial={false}
                animate={{
                  opacity: inOvenScene ? 1 : 0,
                  scale: inOvenScene ? 1 : 1.06,
                }}
                transition={{ duration: 0.55, ease: [0.22, 0.8, 0.18, 1] }}
                className="pointer-events-none absolute inset-0"
              >
                <img
                  src="/images/pizza/oven.jpg"
                  alt="Neapolitan wood-fired brick oven"
                  className="h-full w-full select-none object-cover"
                />
                <motion.div
                  animate={{ opacity: [0.28, 0.58, 0.34, 0.62, 0.28] }}
                  transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
                  className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_62%,rgba(255,142,46,0.42),rgba(255,90,20,0.1)_48%,transparent_72%)] mix-blend-screen"
                />
              </motion.div>

              {/* Layer 3: Live BAKING Countdown Floating Pill */}
              <AnimatePresence>
                {activePie.bakePhase === 'baking' && activePie.countdown > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -12, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="pointer-events-none absolute left-1/2 top-[13%] z-30 -translate-x-1/2 rounded-xl border border-white/15 bg-[#120e0c]/85 px-6 py-2.5 text-center backdrop-blur-md shadow-2xl"
                  >
                    <div className="font-mono text-[10px] font-medium uppercase tracking-[0.26em] text-[#f6b94a]">
                      Baking · 485°C
                    </div>
                    <motion.div
                      key={activePie.countdown}
                      initial={{ scale: 1.35, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="font-mono text-3xl font-bold text-white"
                    >
                      {activePie.countdown}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Layer 4: Live Composite Circular Pizza (Cheeses under Toppings -> Peel -> Brick Oven -> Blistered) */}
              <motion.div
                ref={pieZoneRef}
                animate={
                  activePie.bakePhase === 'peel'
                    ? { x: '-50%', y: '-36%', scale: 0.86, rotateX: 28 }
                    : inOvenScene
                      ? { x: '-50%', y: '2%', scale: 0.44, rotateX: 64 }
                      : { x: '-50%', y: '-50%', scale: 1, rotateX: 0 }
                }
                transition={{ duration: 0.65, ease: [0.22, 0.8, 0.18, 1] }}
                style={{
                  left: '50%',
                  top: '56.5%',
                  width: '41.5%',
                  aspectRatio: '1 / 1',
                  transformStyle: 'preserve-3d',
                }}
                className="pointer-events-none absolute z-20 rounded-full"
              >
                {/* Brushed Steel Pizza Peel & Handle */}
                <AnimatePresence>
                  {onPeelScene && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute -inset-[10%] -z-10 flex items-center justify-center"
                    >
                      <div className="h-full w-full rounded-full border-2 border-[#b4b8be]/60 bg-[radial-gradient(circle_at_35%_35%,#e2e4e8,#9ba0a6)] shadow-[0_24px_38px_rgba(0,0,0,0.65)]" />
                      <div className="absolute left-1/2 top-[92%] h-[130%] w-6 -translate-x-1/2 rounded-b-full bg-gradient-to-b from-[#8b5a34] to-[#4b2b13] shadow-lg" />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Masked Pizza Dough + Sauce Disk while on the Peel */}
                {onPeelScene && (
                  <div
                    className="absolute inset-[-12%] rounded-full shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
                    style={{
                      backgroundImage: `url(${activeSauce.image})`,
                      backgroundSize: '215% auto',
                      backgroundPosition: '50% 58%',
                    }}
                  />
                )}

                {/* Drag-over Halo Guide */}
                {dragging?.isOverPie && (
                  <div className="absolute inset-[-6%] rounded-full border-2 border-dashed border-[#ffcf70] bg-[#ffcf70]/10 animate-pulse" />
                )}

                {/* Real Photographic Objects Layered: Cheeses first, then Toppings on top */}
                <div className="relative h-full w-full rounded-full">
                  <AnimatePresence>
                    {[...activePie.cheeses, ...activePie.toppings].map((itemId) => {
                      const item = ALL_INGREDIENTS.find((i) => i.id === itemId);
                      const coords = scatterMap[itemId] || [];
                      if (!item) return null;
                      return coords.map((pos, idx) => (
                        <motion.div
                          key={`${itemId}-${idx}`}
                          initial={{ scale: 1.5, y: -22, opacity: 0, rotate: pos.rot - 22 }}
                          animate={{
                            scale: isBaked || activePie.bakePhase === 'baking'
                              ? item.layer === 'cheese'
                                ? pos.scale * 1.08
                                : pos.scale * 0.94
                              : pos.scale,
                            y: 0,
                            opacity: 1,
                            rotate: pos.rot,
                          }}
                          exit={{ scale: 0.35, opacity: 0 }}
                          transition={{
                            delay: pos.delay,
                            type: 'spring',
                            stiffness: 260,
                            damping: 20,
                          }}
                          style={{
                            left: `${pos.x}%`,
                            top: `${pos.y}%`,
                            width: item.unitSize,
                            height: item.unitSize,
                            marginLeft: -item.unitSize / 2,
                            marginTop: -item.unitSize / 2,
                            zIndex: item.layer === 'cheese' ? 10 : 20,
                          }}
                          className="absolute flex items-center justify-center"
                        >
                          <RealIngredientImg
                            item={item}
                            size={item.unitSize}
                            baked={isBaked || activePie.bakePhase === 'baking'}
                          />
                        </motion.div>
                      ));
                    })}
                  </AnimatePresence>
                </div>

                {/* Wood-Fired Baked Crust Finish: Golden Leopard Char Blisters + Slice Score Lines */}
                {(isBaked || activePie.bakePhase === 'baking') && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isBaked ? 1 : 0.65 }}
                    transition={{ duration: 0.9 }}
                    className="pointer-events-none absolute inset-[-11%] z-30 rounded-full"
                  >
                    <div
                      className="h-full w-full rounded-full"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(255,215,130,0.06) 58%, rgba(168,94,36,0.34) 76%, rgba(42,20,10,0.52) 91%, transparent 98%)',
                      }}
                    />
                    {isBaked && (
                      <svg viewBox="0 0 200 200" className="absolute inset-[10%] h-[80%] w-[80%] opacity-25">
                        <line x1="100" y1="6" x2="100" y2="194" stroke="#3b1d0c" strokeWidth="1" />
                        <line x1="18" y1="53" x2="182" y2="147" stroke="#3b1d0c" strokeWidth="1" />
                        <line x1="182" y1="53" x2="18" y2="147" stroke="#3b1d0c" strokeWidth="1" />
                      </svg>
                    )}
                  </motion.div>
                )}

                {inOvenScene && (
                  <div className="pointer-events-none absolute inset-[-10%] z-30 rounded-full bg-[radial-gradient(circle,rgba(255,132,38,0.28),transparent_70%)] mix-blend-screen" />
                )}
              </motion.div>

              {/* Steam Wisps when Baked */}
              <AnimatePresence>
                {isBaked && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0.15, 0.42, 0.15], y: [0, -18, -32] }}
                    transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
                    className="pointer-events-none absolute left-1/2 top-[34%] z-20 -translate-x-1/2 flex gap-7"
                  >
                    <div className="h-14 w-3 rounded-full bg-white/30 blur-md" />
                    <div className="h-16 w-4 rounded-full bg-white/35 blur-md" />
                    <div className="h-12 w-3 rounded-full bg-white/30 blur-md" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom Studio Ticker */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#171514] px-4 py-2.5 text-white/80">
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <Sparkles className="h-3.5 w-3.5 text-[#f2a431]" />
                <span>{statusMessage}</span>
              </div>
              {undoStack.length > 0 && !isBakingBusy && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-white/60 hover:text-white transition"
                >
                  <RotateCcw className="h-3 w-3" /> Undo
                </button>
              )}
            </div>
          </div>

          {/* RIGHT WORKBENCH: PIE RECEIPT BREAKDOWN & BAKE ACTION */}
          <div className="lg:col-span-3 rounded-2xl border border-[rgba(29,23,20,0.12)] bg-[#fffaf5] p-5 shadow-md lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-dashed border-[rgba(29,23,20,0.16)] pb-3">
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#b8343a]">
                  Pie #{activePie.id}
                </p>
                <h3 className="font-display font-bold text-3xl uppercase tracking-tight text-[#1d1714]">
                  YOUR PIZZA
                </h3>
              </div>
              {isBaked && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                  Wood-Fired
                </span>
              )}
            </div>

            {/* Crust & Sauce Breakdown */}
            <div className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#1d1714]/65">Crust</span>
                <span className="font-medium text-[#1d1714]">
                  12&quot; hand-stretched <strong className="ml-1 font-mono">₹{BASE_CRUST_PRICE}</strong>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#1d1714]/65">Sauce</span>
                <span className="font-medium text-[#1d1714]">
                  {activeSauce.name} <strong className="ml-1 font-mono">₹{activeSauce.price}</strong>
                </span>
              </div>
            </div>

            {/* Cheese Blend List */}
            <div className="mt-4 border-t border-dashed border-[rgba(29,23,20,0.16)] pt-3">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#b47412]">
                Cheeses ({activePie.cheeses.length})
              </span>
              {activePie.cheeses.length === 0 ? (
                <p className="mt-1.5 text-[11px] italic text-[#1d1714]/45">
                  No cheese selected yet — add Mozzarella, Cheddar, Parmesan &amp; more.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {activePie.cheeses.map((id) => {
                    const item = CHEESES.find((c) => c.id === id);
                    if (!item) return null;
                    return (
                      <li key={id} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-[#1d1714]">
                          <RealIngredientImg item={item} size={18} />
                          {item.name}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-[#1d1714]/45">×{item.count}</span>
                          <span className="font-mono font-semibold text-[#1d1714]">₹{item.price}</span>
                          {!isBakingBusy && (
                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => handleApplyIngredient(item, false)}
                              className="rounded-full p-0.5 text-[#1d1714]/40 hover:bg-[#b8343a]/10 hover:text-[#b8343a]"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Toppings Itemized List */}
            <div className="mt-4 border-t border-dashed border-[rgba(29,23,20,0.16)] pt-3">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#1d1714]/55">
                Toppings ({activePie.toppings.length})
              </span>
              {activePie.toppings.length === 0 ? (
                <p className="mt-1.5 text-[11px] italic text-[#1d1714]/45">
                  No toppings added yet — drag or tap from the left panel.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {activePie.toppings.map((id) => {
                    const item = TOPPINGS.find((t) => t.id === id);
                    if (!item) return null;
                    return (
                      <li key={id} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-[#1d1714]">
                          <RealIngredientImg item={item} size={18} />
                          {item.name}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-[#1d1714]/45">×{item.count}</span>
                          <span className="font-mono font-semibold text-[#1d1714]">₹{item.price}</span>
                          {!isBakingBusy && (
                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => handleApplyIngredient(item, false)}
                              className="rounded-full p-0.5 text-[#1d1714]/40 hover:bg-[#b8343a]/10 hover:text-[#b8343a]"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Total */}
            <div className="mt-5 flex items-baseline justify-between border-t border-[rgba(29,23,20,0.14)] pt-4">
              <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#1d1714]/65">
                Pie total
              </span>
              <span className="font-display font-bold text-3xl text-[#1d1714]">
                ₹{pieTotal}
              </span>
            </div>

            {/* Bake / Order Actions */}
            <div className="mt-5 space-y-2.5">
              {!isBaked ? (
                <button
                  type="button"
                  disabled={isBakingBusy}
                  onClick={handleBakePizza}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d1714] px-4 py-3 text-sm font-semibold text-[#fffaf5] shadow-md transition hover:bg-[#b8343a] disabled:cursor-not-allowed disabled:opacity-75"
                >
                  <Flame className={`h-4 w-4 ${isBakingBusy ? 'animate-pulse text-[#f2a431]' : ''}`} />
                  {isBakingBusy
                    ? `Baking${activePie.countdown ? ` · ${activePie.countdown}` : '...'}`
                    : 'Bake pizza'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleAddPizzaToOrder}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#b8343a] px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#962329]"
                >
                  <Plus className="h-4 w-4" />
                  {activePie.addedToOrder ? 'Add Another Baked Pie' : 'Add Baked Pizza to Order'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                disabled={isBakingBusy || undoStack.length === 0}
                onClick={handleUndo}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[rgba(29,23,20,0.14)] bg-white px-3 py-2 text-xs font-medium text-[#1d1714]/75 transition hover:border-[#1d1714] disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Undo last change
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Real-Photo Cursor Ghost while dragging */}
      {dragging && (
        <div
          style={{ left: dragging.x, top: dragging.y }}
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2"
        >
          <div
            className={`relative flex h-16 w-16 items-center justify-center rounded-full backdrop-blur-sm transition-transform ${
              dragging.isOverPie
                ? 'scale-110 bg-[#ffcf70]/35 ring-2 ring-[#b8343a] shadow-2xl'
                : 'scale-95 bg-white/85 shadow-xl'
            }`}
          >
            <RealIngredientImg item={dragging.item} size={46} />
          </div>
        </div>
      )}
    </section>
  );
}
