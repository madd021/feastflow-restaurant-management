import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import { formatINR } from '../utils/format';

// 8 locked-off 16:9 studio photographs (glass centered ~42%–58% on travertine coaster)
const STAGE_IMAGES = [
  '/images/ombra/0-empty.jpg',
  '/images/ombra/1-ice.jpg',
  '/images/ombra/2-syrup.jpg',
  '/images/ombra/3-mango.jpg',
  '/images/ombra/4-orange.jpg',
  '/images/ombra/5-sparkle.jpg',
  '/images/ombra/6-float.jpg',
  '/images/ombra/7-garnish.jpg',
];

// Exact 7-layer atelier steps calibrated directly to the real 16:9 photography layer heights
const POUR_STEPS = [
  {
    key: 'ice',
    stepLabel: 'Ice',
    title: 'Start with ice',
    question: 'The base that holds every layer.',
    word: 'ice',
    side: 'right',
    yPct: 40,
    leaderPx: 46,
    stageImg: '/images/ombra/1-ice.jpg',
    pourType: 'ice',
    options: [
      { name: 'Clear cubes', detail: 'Slow-frozen · 6 pcs', price: 0, swatch: '#dfe9ee' },
      { name: 'Crushed ice', detail: 'Hand-cracked · 120 g', price: 0, swatch: '#e8eef0' },
      { name: 'Pebble ice', detail: 'Chewable · 110 g', price: 15, swatch: '#eef3f4' },
    ],
  },
  {
    key: 'syrup',
    stepLabel: 'Syrup',
    title: 'Pour the syrup',
    question: 'It sinks to the bottom and sets the colour.',
    word: 'raspberry',
    side: 'left',
    yPct: 76,
    leaderPx: 70,
    stageImg: '/images/ombra/2-syrup.jpg',
    pourType: 'stream-bottom',
    options: [
      { name: 'Raspberry rose', detail: 'House syrup · 30 ml', price: 30, swatch: '#b8343a' },
      { name: 'Pomegranate', detail: 'Cold-pressed · 30 ml', price: 30, swatch: '#8f1f2f' },
      { name: 'Hibiscus', detail: 'Steeped 12 h · 30 ml', price: 35, swatch: '#a3264f' },
    ],
  },
  {
    key: 'puree',
    stepLabel: 'Purée',
    title: 'Add the fruit',
    question: 'A thick purée that floats above the syrup.',
    word: 'mango',
    side: 'left',
    yPct: 68,
    leaderPx: 96,
    stageImg: '/images/ombra/3-mango.jpg',
    pourType: 'stream-mid',
    options: [
      { name: 'Alphonso mango', detail: 'Ratnagiri · 40 ml', price: 40, swatch: '#f2a431' },
      { name: 'Passionfruit', detail: 'With seeds · 40 ml', price: 40, swatch: '#e9b13c' },
      { name: 'White peach', detail: 'Velvet purée · 40 ml', price: 45, swatch: '#f1c592' },
    ],
  },
  {
    key: 'juice',
    stepLabel: 'Juice',
    title: 'Pour the juice',
    question: 'Bright citrus to carry the layers.',
    word: 'blood orange',
    side: 'left',
    yPct: 53,
    leaderPx: 70,
    stageImg: '/images/ombra/4-orange.jpg',
    pourType: 'stream-tall',
    options: [
      { name: 'Blood orange', detail: 'Fresh-squeezed · 60 ml', price: 35, swatch: '#e2572c' },
      { name: 'Pink grapefruit', detail: 'Fresh-squeezed · 60 ml', price: 35, swatch: '#ef7a5a' },
      { name: 'Yuzu', detail: 'Japanese citrus · 45 ml', price: 50, swatch: '#f0c94a' },
    ],
  },
  {
    key: 'sparkle',
    stepLabel: 'Sparkle',
    title: 'Top with sparkle',
    question: 'Fine bubbles lift everything up.',
    word: 'tonic',
    side: 'left',
    yPct: 37,
    leaderPx: 96,
    stageImg: '/images/ombra/5-sparkle.jpg',
    pourType: 'bubbles',
    options: [
      { name: 'Elderflower tonic', detail: 'Fever-light · 80 ml', price: 25, swatch: '#f5efd9' },
      { name: 'Ginger fizz', detail: 'Fiery · 80 ml', price: 25, swatch: '#ead6a4' },
      { name: 'Saline soda', detail: 'Mineral · 80 ml', price: 20, swatch: '#eef1ef' },
    ],
  },
  {
    key: 'float',
    stepLabel: 'Float',
    title: 'Float the sky',
    question: 'A slow, colour-shifting float poured over a spoon.',
    word: 'butterfly pea',
    side: 'left',
    yPct: 30,
    leaderPx: 70,
    stageImg: '/images/ombra/6-float.jpg',
    pourType: 'stream-float',
    options: [
      { name: 'Butterfly pea', detail: 'Turns violet with citrus', price: 35, swatch: '#3f4ea3' },
      { name: 'Blue spirulina', detail: 'Ocean blue', price: 35, swatch: '#2f7fb8' },
      { name: 'Ube cloud', detail: 'Purple yam foam', price: 45, swatch: '#8a6bb8' },
    ],
  },
  {
    key: 'garnish',
    stepLabel: 'Garnish',
    title: 'Finish it',
    question: 'The last gesture before it leaves the bar.',
    word: 'the finish',
    side: 'left',
    yPct: 21,
    leaderPx: 96,
    stageImg: '/images/ombra/7-garnish.jpg',
    pourType: 'garnish',
    options: [
      { name: 'Mint & orange wheel', detail: 'Fresh · dehydrated', price: 20, swatch: '#6f9b5c' },
      { name: 'Dried citrus fan', detail: 'Three slices', price: 25, swatch: '#d9822b' },
      { name: 'Edible flowers', detail: 'Viola & cornflower', price: 35, swatch: '#9a6fb5' },
    ],
  },
];

const BASE_GLASS_PRICE = 60;

export default function FeastScrollStory({ menuItems = [], targetItem = null, onAddedToCart }) {
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { addItem } = useCart();

  const [stepIdx, setStepIdx] = useState(0);
  const [picks, setPicks] = useState([]);
  const [pouring, setPouring] = useState(false);
  const [activePourEffect, setActivePourEffect] = useState(null);
  const [bgWord, setBgWord] = useState('sunset');
  const [wordVisible, setWordVisible] = useState(true);
  const [showReceipt, setShowReceipt] = useState(false);
  const [glassSize, setGlassSize] = useState('REGULAR'); // REGULAR | TALL
  const [sweetness, setSweetness] = useState('Balanced'); // Dry | Balanced | Lush
  const [placingOrder, setPlacingOrder] = useState(false);
  const [servingProgress, setServingProgress] = useState(0);
  const [servedDone, setServedDone] = useState(false);
  const [ticketNo] = useState(() => Math.floor(1000 + Math.random() * 8999));

  const pourTimerRef = useRef(null);
  const wordTimerRef = useRef(null);

  // Preload all 8 locked studio photographs so transitions have zero flicker
  useEffect(() => {
    STAGE_IMAGES.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
    return () => {
      if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
      if (wordTimerRef.current) clearTimeout(wordTimerRef.current);
    };
  }, []);

  const currentStep = POUR_STEPS[stepIdx] || POUR_STEPS[0];
  const currentStageImage = STAGE_IMAGES[picks.length] || STAGE_IMAGES[0];
  const previousStageImage = STAGE_IMAGES[Math.max(0, picks.length - 1)] || STAGE_IMAGES[0];

  const handleChooseOption = useCallback(
    (option) => {
      if (pouring || showReceipt) return;
      const step = POUR_STEPS[stepIdx];
      if (!step) return;

      setPouring(true);
      setActivePourEffect({
        type: step.pourType,
        color: option.swatch,
      });
      setBgWord(step.word);
      setWordVisible(true);

      if (wordTimerRef.current) clearTimeout(wordTimerRef.current);
      if (pourTimerRef.current) clearTimeout(pourTimerRef.current);

      const nextPick = {
        stepKey: step.key,
        stepLabel: step.stepLabel,
        side: step.side,
        yPct: step.yPct,
        leaderPx: step.leaderPx,
        ...option,
      };

      const nextPicks = [...picks.slice(0, stepIdx), nextPick];
      setPicks(nextPicks);

      pourTimerRef.current = setTimeout(() => {
        setPouring(false);
        setActivePourEffect(null);
        setWordVisible(false);

        if (stepIdx < POUR_STEPS.length - 1) {
          setStepIdx((i) => i + 1);
        } else {
          setBgWord('salud');
          setWordVisible(true);
          wordTimerRef.current = setTimeout(() => {
            setShowReceipt(true);
          }, 600);
        }
      }, 720);
    },
    [pouring, showReceipt, stepIdx, picks]
  );

  // Keyboard support: ArrowRight or Space pours first option of current step
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight' || (e.key === ' ' && document.activeElement === containerRef.current)) {
      if (!showReceipt && !pouring) {
        e.preventDefault();
        const firstOpt = currentStep?.options?.[0];
        if (firstOpt) handleChooseOption(firstOpt);
      }
    }
  };

  const runningTotal = useMemo(() => {
    const layersSum = picks.reduce((sum, p) => sum + (p.price || 0), 0);
    const tallExtra = showReceipt && glassSize === 'TALL' ? 30 : 0;
    return BASE_GLASS_PRICE + layersSum + tallExtra;
  }, [picks, showReceipt, glassSize]);

  const handlePlaceComposedOrder = () => {
    setPlacingOrder(true);
    setServingProgress(0);
    setServedDone(false);

    if (isAuthenticated && (user?.role !== 'CUSTOMER' || user?.isIdVerified)) {
      const bev =
        targetItem ||
        menuItems.find((m) => /ombra|sunset/i.test(m.name || '')) ||
        menuItems.find((m) => /drink|mocktail|bev/i.test(m.category?.name || '')) ||
        menuItems.find((m) => /beverage|bar/i.test(m.station?.name || '')) ||
        null;
      if (bev) {
        const tallExtra = glassSize === 'TALL' ? 30 : 0;
        const sizeLabel = glassSize === 'TALL' ? 'Tall · 450ml' : 'Regular · 350ml';
        const sigPicks = picks.map((p) => `${p.stepKey}:${p.name}`).join('|');
        const cartKey = `${bev.id}::drink:${glassSize}|${sweetness}|${sigPicks}`;
        const layersSummary = picks.map((p) => p.name).join(' · ');
        const customization = {
          type: 'DRINK',
          glassSize,
          sweetness,
          picks: picks.map((p) => ({ stepKey: p.stepKey, stepLabel: p.stepLabel, name: p.name, price: p.price || 0 })),
          summary: layersSummary,
          breakdown: [
            { group: 'Glass', label: `Glass & service (${sizeLabel})`, price: BASE_GLASS_PRICE + tallExtra },
            ...picks.map((p) => ({ group: p.stepLabel, label: p.name, price: p.price || 0 })),
          ],
        };
        addItem(
          {
            ...bev,
            foodItemId: bev.id,
            cartKey,
            name: 'Custom Ombra Sunset Mocktail',
            imageUrl: '/images/ombra/7-garnish.jpg',
            price: runningTotal,
            isCustomized: true,
            customization,
          },
          1
        );
        toast.success(`Added Custom Ombra Sunset (${formatINR(runningTotal)}) to tray!`);
        onAddedToCart?.();
      } else {
        toast.error('Drink item not found on the menu yet. Please refresh and try again.');
        setPlacingOrder(false);
        return;
      }
    } else if (!isAuthenticated && targetItem) {
      toast.error('Please sign in first to add your customized drink to order.');
      navigate('/login', { state: { from: { pathname: '/menu' } } });
      setPlacingOrder(false);
      return;
    }

    const start = performance.now();
    const duration = 6000;
    const tick = (now) => {
      const pct = Math.min(100, ((now - start) / duration) * 100);
      setServingProgress(pct);
      if (pct < 100) {
        requestAnimationFrame(tick);
      } else {
        setServedDone(true);
        toast.success('Your Ombra Sunset is ready at the bar!');
      }
    };
    requestAnimationFrame(tick);
  };

  const handleComposeAnother = () => {
    setPicks([]);
    setStepIdx(0);
    setShowReceipt(false);
    setPlacingOrder(false);
    setServingProgress(0);
    setServedDone(false);
    setBgWord('sunset');
    setWordVisible(true);
  };

  const wordSizeClamp = Math.min(340, Math.round(1350 / Math.max(bgWord.length * 0.46, 2.2)));

  return (
    <section
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="OMBRA Sunset Layered Pour Atelier"
      className="relative min-h-[760px] lg:h-[calc(100vh-4rem)] w-full overflow-hidden bg-ombra-wall text-[#2a1a12] focus:outline-none border-y border-[rgba(42,26,18,0.14)]"
    >
      {/* Full-Bleed Locked Studio Photo Stage (Underneath Chrome + Labels + Cards) */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div className="relative h-full w-full">
          {/* Base Photo Layer */}
          <img
            src={previousStageImage}
            alt="Sunlit Atelier Highball Base"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          {/* Seamless Progressive Pour Photograph Crossfade */}
          <AnimatePresence initial={false}>
            <motion.img
              key={currentStageImage}
              src={currentStageImage}
              alt={`Sunset layer step ${picks.length}`}
              initial={{ opacity: picks.length === 0 ? 1 : 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.72, ease: [0.22, 0.8, 0.18, 1] }}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          </AnimatePresence>

          {/* Subtle Optical Stream / Sparkling Motion Over the Real Glass Mouth */}
          <AnimatePresence>
            {activePourEffect && activePourEffect.type?.startsWith('stream') && (
              <motion.div
                key="stream-ribbon"
                initial={{ height: 0, opacity: 0.85, top: '0%' }}
                animate={{ height: '30%', opacity: [0.95, 0.85, 0] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 0.8, 0.18, 1] }}
                style={{
                  left: '49.6%',
                  background: `linear-gradient(to bottom, ${activePourEffect.color}, rgba(255,255,255,0.45))`,
                }}
                className="absolute w-1.5 -translate-x-1/2 rounded-full blur-[0.5px] shadow-[0_0_14px_rgba(255,248,242,0.5)]"
              />
            )}
          </AnimatePresence>

          {/* Live Effervescent Tonic Fizz Rising Bubbles on Step 5+ */}
          {picks.length >= 5 && (
            <div aria-hidden="true" className="absolute left-[43%] right-[43%] top-[27%] bottom-[22%] overflow-hidden">
              {[18, 36, 52, 68, 82].map((leftPct, bi) => (
                <motion.span
                  key={bi}
                  animate={{ y: [80, -140], opacity: [0, 0.8, 0] }}
                  transition={{ repeat: Infinity, duration: 2 + bi * 0.35, delay: bi * 0.25, ease: 'easeOut' }}
                  style={{ left: `${leftPct}%`, bottom: '18%' }}
                  className="absolute h-1.5 w-1.5 rounded-full bg-white/85 shadow-[0_0_6px_rgba(255,255,255,0.8)]"
                />
              ))}
            </div>
          )}

          {/* Behind-the-Glass Instrument Serif Word clipped strictly around real glass left 41.8% - right 58.2% */}
          <div className="ombra-behind-glass-clip pointer-events-none absolute inset-x-0 top-[18%] flex h-[48%] items-center justify-center overflow-hidden">
            <AnimatePresence mode="wait">
              {wordVisible && (
                <motion.div
                  key={bgWord}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  variants={{
                    hidden: {},
                    visible: { transition: { staggerChildren: 0.045 } },
                    exit: { opacity: 0, filter: 'blur(8px)', transition: { duration: 0.5 } },
                  }}
                  style={{ fontSize: `${wordSizeClamp}px` }}
                  className="flex items-center justify-center whitespace-nowrap font-display leading-none text-[#8d5a3f] opacity-25 mix-blend-multiply"
                >
                  {bgWord.split('').map((letter, idx) => (
                    <motion.span
                      key={idx}
                      variants={{
                        hidden: { y: '0.12em', filter: 'blur(10px)', opacity: 0 },
                        visible: {
                          y: '0em',
                          filter: 'blur(0px)',
                          opacity: 1,
                          transition: { duration: 0.7, ease: [0.22, 0.8, 0.18, 1] },
                        },
                      }}
                      className="inline-block"
                    >
                      {letter === ' ' ? '\u00A0' : letter}
                    </motion.span>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Desktop Floating Glass Leader-Line Labels Locked to Real Glass Walls (42% - 58%) */}
      <div className="pointer-events-none absolute inset-0 z-10 hidden md:block">
        {picks.map((pick) => {
          const isRight = pick.side === 'right';
          return (
            <motion.div
              key={pick.stepKey}
              initial={{ opacity: 0, x: isRight ? 10 : -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 0.8, 0.18, 1] }}
              style={{
                top: `${pick.yPct}%`,
                ...(isRight ? { left: '57.6%' } : { right: '57.8%' }),
              }}
              className={`absolute -translate-y-1/2 flex items-center gap-3 ${
                isRight ? 'flex-row-reverse text-left' : 'flex-row text-right'
              }`}
            >
              <div>
                <p className="font-display text-2xl lg:text-[28px] leading-none text-[#2a1a12]">
                  {pick.name}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/65">
                  {pick.detail}
                </p>
              </div>
              <div className="flex items-center">
                {isRight && <span className="h-[7px] w-[7px] rounded-full bg-[#2a1a12]" />}
                <motion.span
                  initial={{ width: 0 }}
                  animate={{ width: `${pick.leaderPx}px` }}
                  transition={{ duration: 0.45, ease: [0.22, 0.8, 0.18, 1] }}
                  className="block h-px bg-[#2a1a12]"
                />
                {!isRight && <span className="h-[7px] w-[7px] rounded-full bg-[#2a1a12]" />}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Top 7-Segment Step Rail */}
      <div className="relative z-20 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 pt-6 sm:px-8">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#2a1a12]/70">
          {picks.length === 0 ? 'PICK A LAYER TO POUR' : `${picks.length} OF 7 LAYERS POURED`}
        </div>

        <div className="w-full max-w-[340px]">
          <div className="grid grid-cols-7 gap-1.5">
            {POUR_STEPS.map((s, i) => {
              const isDone = i < picks.length;
              const isCurrent = i === stepIdx && !showReceipt;
              return (
                <div key={s.key} className="flex flex-col gap-1">
                  <div
                    className="h-[2px] w-full rounded-full transition-colors duration-300"
                    style={{
                      backgroundColor: isCurrent
                        ? '#b8343a'
                        : isDone
                          ? 'rgba(42,26,18,0.62)'
                          : 'rgba(42,26,18,0.16)',
                    }}
                  />
                  <span
                    className="font-mono text-[8px] uppercase tracking-wider truncate"
                    style={{
                      color: isCurrent
                        ? '#b8343a'
                        : isDone
                          ? 'rgba(42,26,18,0.8)'
                          : 'rgba(42,26,18,0.45)',
                    }}
                  >
                    {s.stepLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Right Chooser / Receipt Floating over Calm Right Negative Space */}
      <div className="relative z-20 mx-auto flex h-[calc(100%-4.5rem)] max-w-7xl items-end md:items-center justify-center md:justify-end px-4 pb-6 md:pb-0 sm:px-8">
        <AnimatePresence mode="wait">
          {!showReceipt ? (
            <motion.div
              key="chooser-card"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.45, ease: [0.22, 0.8, 0.18, 1] }}
              className="w-full max-w-[348px] rounded-[22px] border border-[rgba(42,26,18,0.16)] bg-[rgba(255,248,242,0.88)] p-5 sm:p-6 shadow-2xl backdrop-blur-[18px]"
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#2a1a12]/60">
                <span>
                  Step 0{stepIdx + 1} / 07 · {currentStep.stepLabel}
                </span>
                {pouring && (
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#b8343a]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#b8343a] animate-ping" />
                    POURING
                  </span>
                )}
              </div>

              <h3 className="mt-2 font-display text-[32px] leading-[1.02] text-[#2a1a12]">
                {currentStep.title}
              </h3>
              <p className="mt-1.5 text-[13px] text-[#2a1a12]/65">{currentStep.question}</p>

              {/* Options List */}
              <div
                className={`mt-5 flex md:flex-col gap-2.5 overflow-x-auto md:overflow-visible pb-1 transition-opacity ${
                  pouring ? 'opacity-55 pointer-events-none' : 'opacity-100'
                }`}
              >
                {currentStep.options.map((opt) => (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => handleChooseOption(opt)}
                    className="group min-w-[220px] shrink-0 md:shrink md:min-w-full flex items-center justify-between gap-3 rounded-2xl border border-[rgba(42,26,18,0.14)] bg-[#fffaf5]/85 p-3 text-left transition hover:border-[#b8343a] hover:bg-[#fffaf5]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="h-[30px] w-[30px] shrink-0 rounded-full border border-[rgba(42,26,18,0.16)] shadow-inner"
                        style={{ backgroundColor: opt.swatch }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#2a1a12] group-hover:text-[#b8343a]">
                          {opt.name}
                        </p>
                        <p className="truncate font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/55">
                          {opt.detail}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-medium text-[#2a1a12]/70">
                      {opt.price === 0 ? 'incl.' : `+₹${opt.price}`}
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-5 flex items-end justify-between border-t border-[rgba(42,26,18,0.14)] pt-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#2a1a12]/55">
                  RUNNING TOTAL
                </span>
                <span className="font-display text-2xl leading-none text-[#2a1a12]">
                  {formatINR(runningTotal)}
                </span>
              </div>
            </motion.div>
          ) : !placingOrder ? (
            /* Scalloped Paper Receipt Card */
            <motion.div
              key="receipt-card"
              initial={{ opacity: 0, rotate: -2, y: 18 }}
              animate={{ opacity: 1, rotate: 0, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 0.8, 0.18, 1] }}
              className="w-full max-w-[360px] drop-shadow-2xl"
            >
              <div className="rounded-t-[6px] bg-[#fffaf5] p-6 text-[#2a1a12]">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-[#2a1a12]/55">
                  <span>Ticket Nº {ticketNo}</span>
                  <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>

                <h3 className="mt-2 font-display text-[34px] leading-none">Your pour, composed.</h3>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#b8343a]">
                  The Ombra Sunset
                </p>

                <div className="mt-4 max-h-44 overflow-y-auto border-y border-dashed border-[rgba(42,26,18,0.22)] py-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#2a1a12]/75">Glass &amp; service</span>
                    <span className="font-mono">{formatINR(BASE_GLASS_PRICE)}</span>
                  </div>
                  {picks.map((p) => (
                    <div key={p.stepKey} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: p.swatch }}
                        />
                        <span className="truncate font-medium">{p.name}</span>
                      </span>
                      <span className="font-mono shrink-0">
                        {p.price === 0 ? 'incl.' : formatINR(p.price)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Size & Sweetness Toggles */}
                <div className="mt-3 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono uppercase text-[10px] text-[#2a1a12]/60">Glass</span>
                    <div className="flex gap-1">
                      {[
                        { id: 'REGULAR', label: 'Regular · 350ml' },
                        { id: 'TALL', label: 'Tall (+₹30)' },
                      ].map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setGlassSize(g.id)}
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] transition ${
                            glassSize === g.id
                              ? 'bg-[#2a1a12] text-[#fffaf5]'
                              : 'border border-[rgba(42,26,18,0.18)] text-[#2a1a12]/70'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono uppercase text-[10px] text-[#2a1a12]/60">Sweetness</span>
                    <div className="flex gap-1">
                      {['Dry', 'Balanced', 'Lush'].map((sw) => (
                        <button
                          key={sw}
                          type="button"
                          onClick={() => setSweetness(sw)}
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] transition ${
                            sweetness === sw
                              ? 'bg-[#b8343a] text-white'
                              : 'border border-[rgba(42,26,18,0.18)] text-[#2a1a12]/70'
                          }`}
                        >
                          {sw}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between border-t border-dashed border-[rgba(42,26,18,0.22)] pt-3">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[#2a1a12]/55">
                    TOTAL ({sweetness})
                  </span>
                  <span className="font-display text-[38px] leading-none text-[#2a1a12]">
                    {formatINR(runningTotal)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handlePlaceComposedOrder}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#2a1a12] py-3 text-xs font-semibold text-[#fffaf5] transition hover:bg-[#b8343a]"
                >
                  Place order <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="ombra-scallop" />
            </motion.div>
          ) : (
            /* Serving... Live Bar Progress Card */
            <motion.div
              key="serving-card"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-[360px] rounded-[22px] border border-[rgba(42,26,18,0.16)] bg-[#fffaf5] p-6 shadow-2xl"
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#b8343a]">
                {servedDone ? '● READY AT PICKUP COUNTER' : '● TICKET SENT TO BAR'}
              </span>
              <h3 className="mt-2 font-display text-4xl leading-none text-[#2a1a12]">
                {servedDone ? 'Enjoy your sunset.' : 'Serving…'}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#2a1a12]/70">
                Your sunset is being poured at the bar, layer by layer, exactly as you composed it.
              </p>

              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#e9c9b0]">
                <div
                  className="h-full rounded-full bg-[#b8343a] transition-all duration-150"
                  style={{ width: `${servingProgress}%` }}
                />
              </div>
              <p className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase text-[#2a1a12]/60">
                <span>{servedDone ? 'Completed' : 'Ready in about 4 minutes'}</span>
                <span className="inline-flex items-center gap-1">
                  {servedDone && <Check className="h-3 w-3 text-emerald-700" />} {Math.round(servingProgress)}%
                </span>
              </p>

              <div className="mt-6 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleComposeAnother}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[rgba(42,26,18,0.2)] px-4 py-2.5 text-xs font-semibold text-[#2a1a12] hover:bg-[#f1d6c1]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Compose another
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/menu')}
                  className="rounded-full bg-[#2a1a12] px-4 py-2.5 text-xs font-semibold text-[#fffaf5] hover:bg-[#b8343a]"
                >
                  Browse Full Menu
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
