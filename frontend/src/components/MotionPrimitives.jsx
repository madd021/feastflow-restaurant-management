import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  AnimatePresence,
} from 'framer-motion';

/**
 * Interactive 3D Perspective Tilt Card with pointer-tracking warm spotlight.
 */
export function TiltCard({ children, className = '', maxTilt = 7 }) {
  const ref = useRef(null);
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  const [hovered, setHovered] = useState(false);

  const smoothX = useSpring(mouseX, { stiffness: 220, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 220, damping: 24 });

  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);

  const spotX = useTransform(smoothX, (v) => `${v * 100}%`);
  const spotY = useTransform(smoothY, (v) => `${v * 100}%`);
  const spotBackground = useTransform(
    [spotX, spotY],
    ([x, y]) =>
      `radial-gradient(380px circle at ${x} ${y}, rgba(249, 115, 22, 0.22), transparent 68%)`
  );

  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    mouseX.set(Math.min(1, Math.max(0, x)));
    mouseY.set(Math.min(1, Math.max(0, y)));
  };

  const handleMouseLeave = () => {
    setHovered(false);
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <motion.div
      ref={ref}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 1100,
        transformStyle: 'preserve-3d',
      }}
      className={`relative ${className}`}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-200"
        style={{
          background: spotBackground,
          opacity: hovered ? 0.75 : 0,
        }}
      />
      {children}
    </motion.div>
  );
}

/**
 * Conic Rotating Glowing Border Beam Card (Vercel / Raycast / Linear style).
 */
export function BorderBeamCard({ children, className = '', innerClassName = '' }) {
  return (
    <div className={`relative overflow-hidden rounded-3xl p-[1.5px] ${className}`}>
      <div
        aria-hidden="true"
        className="animate-border-beam pointer-events-none absolute left-1/2 top-1/2 h-[220%] w-[220%]"
        style={{
          background:
            'conic-gradient(from 0deg, transparent 0deg 260deg, rgba(249,115,22,0.85) 310deg, rgba(251,191,36,0.95) 340deg, transparent 360deg)',
        }}
      />
      <div className={`relative z-10 h-full w-full rounded-[22px] ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}

/**
 * Cursor-pulled Magnetic CTA Button with light shimmer sweep.
 */
export function MagneticButton({ children, className = '', onClick, type = 'button', disabled }) {
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 300, damping: 20 });
  const springY = useSpring(y, { stiffness: 300, damping: 20 });

  const handleMove = (e) => {
    if (!ref.current || disabled) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(dx * 0.22);
    y.set(dy * 0.22);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      whileTap={disabled ? undefined : { scale: 0.94 }}
      style={{ x: springX, y: springY }}
      className={`relative overflow-hidden ${className}`}
    >
      <span
        aria-hidden="true"
        className="shimmer-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
      />
      <span className="relative z-10 flex items-center justify-center gap-2">{children}</span>
    </motion.button>
  );
}

/**
 * 3D Flipping Word Rotator for Cinematic Hero Headlines.
 */
export function RotatingHeadlineWords({ words = [], intervalMs = 2600 }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (words.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % words.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [words, intervalMs]);

  return (
    <span className="relative inline-block overflow-hidden align-bottom">
      <AnimatePresence mode="wait">
        <motion.span
          key={words[index]}
          initial={{ y: 36, opacity: 0, rotateX: -45 }}
          animate={{ y: 0, opacity: 1, rotateX: 0 }}
          exit={{ y: -36, opacity: 0, rotateX: 45 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block italic text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-orange-500"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Single Sculptural 3D Sunlit Plaster Centerpiece for Hero with blurred-rise behind-word,
 * travertine plinth, pointer tilt, and leader-line spec label (OMBRA Atelier style).
 */
export function ClassyCulinaryShowcase() {
  const stageRef = useRef(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 160, damping: 20 });
  const sy = useSpring(my, { stiffness: 160, damping: 20 });

  const rotX = useTransform(sy, [-0.5, 0.5], [10, -10]);
  const rotY = useTransform(sx, [-0.5, 0.5], [-12, 12]);
  const glossX = useTransform(sx, [-0.5, 0.5], ['20%', '80%']);
  const glossY = useTransform(sy, [-0.5, 0.5], ['20%', '80%']);
  const glossBg = useMotionTemplate`radial-gradient(circle at ${glossX} ${glossY}, rgba(255,248,242,0.34), transparent 60%)`;

  const handleMove = (e) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const behindWord = 'atelier';

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ perspective: 1200 }}
      className="relative flex items-center justify-center py-8 select-none"
    >
      {/* Behind-the-plate Instrument Serif word clipped with slot polygon */}
      <div
        aria-hidden="true"
        className="ombra-behind-glass-clip pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <div
          className="flex font-display text-[128px] sm:text-[185px] leading-none tracking-tight text-[#8d5a3f] opacity-25 mix-blend-multiply"
        >
          {behindWord.split('').map((ch, idx) => (
            <motion.span
              key={idx}
              initial={{ y: '0.16em', filter: 'blur(10px)', opacity: 0 }}
              animate={{ y: '0em', filter: 'blur(0px)', opacity: 1 }}
              transition={{ duration: 0.75, delay: idx * 0.045, ease: [0.22, 0.8, 0.18, 1] }}
              className="inline-block"
            >
              {ch}
            </motion.span>
          ))}
        </div>
      </div>

      {/* Round Travertine Coaster Base Shadow */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [0.96, 1.03, 0.96], opacity: [0.42, 0.58, 0.42] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute bottom-3 h-10 w-64 sm:w-80 rounded-full bg-[#2a1a12]/30 blur-xl"
      />

      {/* Thin Orbital Stone Ring */}
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 48, ease: 'linear' }}
        className="pointer-events-none absolute h-[325px] w-[325px] sm:h-[420px] sm:w-[420px] rounded-full border border-[rgba(42,26,18,0.16)]"
      >
        <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#b8343a]" />
      </motion.div>

      {/* 3D Mouse-Tilt Single Monumental Photo Frame */}
      <motion.div
        style={{ rotateX: rotX, rotateY: rotY, transformStyle: 'preserve-3d' }}
        animate={{ y: [0, -8, 0] }}
        transition={{ y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' } }}
        className="relative group h-[290px] w-[290px] sm:h-[380px] sm:w-[380px] rounded-full p-[3px] bg-gradient-to-br from-[#fffaf5] via-[#cd9370]/60 to-[#2a1a12]/30 shadow-[0_32px_70px_-15px_rgba(42,26,18,0.35)]"
      >
        <div className="relative h-full w-full overflow-hidden rounded-full bg-[#e9c9b0]">
          <motion.img
            src="/images/food/pizza.jpg"
            alt="Signature Wood-Fired Paneer Tikka Pizza"
            animate={{ rotate: [0, 360] }}
            transition={{ repeat: Infinity, duration: 85, ease: 'linear' }}
            className="h-full w-full object-cover scale-110 transition-transform duration-700 group-hover:scale-[1.15]"
          />

          {/* Interactive Sunlight Sheen */}
          <motion.div
            style={{ background: glossBg }}
            className="pointer-events-none absolute inset-0"
          />

          <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/40 bg-gradient-to-t from-[#2a1a12]/55 via-transparent to-white/15" />
        </div>

        {/* Top Left DM Mono Stamp Badge */}
        <motion.div
          style={{ transform: 'translateZ(36px)' }}
          className="absolute -top-2 left-2 sm:left-4 rounded-full border border-[rgba(42,26,18,0.18)] bg-[#fff8f2]/90 px-3.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#2a1a12] shadow-lg backdrop-blur-md"
        >
          ★ Chef&apos;s Signature
        </motion.div>

        {/* Floating Frosted Card Label Anchored Bottom */}
        <motion.div
          style={{ transform: 'translateZ(42px)' }}
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3 whitespace-nowrap rounded-2xl border border-[rgba(42,26,18,0.16)] bg-[#fff8f2]/90 px-4 py-2.5 shadow-xl backdrop-blur-xl"
        >
          <div>
            <p className="font-display text-base sm:text-lg text-[#2a1a12] leading-none">
              Paneer Tikka Pizza
            </p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/60">
              Stone-Baked • Fresh Daily
            </p>
          </div>
          <span className="rounded-xl bg-[#2a1a12] px-3 py-1 font-mono text-xs font-medium text-[#fffaf5]">
            ₹180
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}

/**
 * Multi-layer Interactive Mouse Parallax Floating Culinary Collage for Hero.
 */
export function ParallaxDishShowcase() {
  const containerRef = useRef(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 140, damping: 20 });
  const sy = useSpring(my, { stiffness: 140, damping: 20 });

  const layer1X = useTransform(sx, [-0.5, 0.5], [-18, 18]);
  const layer1Y = useTransform(sy, [-0.5, 0.5], [-18, 18]);
  const layer2X = useTransform(sx, [-0.5, 0.5], [22, -22]);
  const layer2Y = useTransform(sy, [-0.5, 0.5], [14, -14]);
  const layer3X = useTransform(sx, [-0.5, 0.5], [-12, 12]);
  const layer3Y = useTransform(sy, [-0.5, 0.5], [20, -20]);

  const onMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={onMove}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className="relative h-[430px] sm:h-[470px] w-full select-none"
    >
      {/* Orbital Glowing Rings */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-[350px] w-[350px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-orange-500/25"
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-[250px] w-[250px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-400/20"
      />

      {/* Main Center Hero Dish Card with Border Beam */}
      <motion.div
        style={{ x: layer1X, y: layer1Y }}
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute left-1/2 top-1/2 z-10 w-[260px] sm:w-[295px] -translate-x-1/2 -translate-y-1/2"
      >
        <BorderBeamCard innerClassName="bg-[#0B1120]/95 p-3 backdrop-blur-xl shadow-2xl">
          <div className="relative overflow-hidden rounded-2xl">
            <img
              src="/images/food/pizza.jpg"
              alt="Paneer Tikka Pizza"
              className="h-44 sm:h-48 w-full object-cover"
            />
            <span className="absolute top-2.5 left-2.5 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-bold text-amber-300 backdrop-blur">
              🔥 Chef&apos;s Pick
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between px-1">
            <div>
              <p className="text-sm font-extrabold text-white">Paneer Tikka Pizza</p>
              <p className="text-[11px] text-slate-400">Stone-Baked · Pizza Station</p>
            </div>
            <span className="font-mono text-sm font-extrabold text-orange-400">₹180</span>
          </div>
        </BorderBeamCard>
      </motion.div>

      {/* Top-Left Levitating Dish */}
      <motion.div
        style={{ x: layer2X, y: layer2Y }}
        animate={{ y: [0, 12, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute left-1 sm:left-3 top-4 z-20 w-44 rounded-2xl border border-white/15 bg-[#0F172A]/90 p-2.5 backdrop-blur-xl shadow-2xl"
      >
        <div className="flex items-center gap-2.5">
          <img src="/images/food/burger.jpg" alt="Burger" className="h-12 w-12 rounded-xl object-cover shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">Veg Cheese Burger</p>
            <p className="font-mono text-[11px] font-extrabold text-orange-400">₹80 · 3m prep</p>
          </div>
        </div>
      </motion.div>

      {/* Bottom-Right Levitating Dish */}
      <motion.div
        style={{ x: layer3X, y: layer3Y }}
        animate={{ y: [0, -12, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute right-0 sm:right-2 bottom-6 z-20 w-48 rounded-2xl border border-white/15 bg-[#0F172A]/90 p-2.5 backdrop-blur-xl shadow-2xl"
      >
        <div className="flex items-center gap-2.5">
          <img src="/images/food/biryani.jpg" alt="Biryani" className="h-12 w-12 rounded-xl object-cover shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">Special Veg Biryani</p>
            <p className="font-mono text-[11px] font-extrabold text-emerald-400">Live Token Ready</p>
          </div>
        </div>
      </motion.div>

      {/* Top-Right Live Kitchen Pulse Pill */}
      <motion.div
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 2.8, repeat: Infinity }}
        className="absolute right-2 sm:right-6 top-8 z-20 flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-1.5 text-[11px] font-bold text-emerald-300 backdrop-blur-xl"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
        <span>7 Stations Online</span>
      </motion.div>
    </div>
  );
}

/**
 * Smooth animated numeric roll-up counter.
 */
export function AnimatedCounter({ value, formatter = (v) => Math.round(v), duration = 700 }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(0);

  useEffect(() => {
    const startVal = prevRef.current;
    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = startVal + (target - startVal) * eased;
      setDisplay(current);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  return <span>{formatter(display)}</span>;
}

/**
 * Infinite smooth horizontal marquee ribbon.
 */
export function InfiniteMarquee({ items = [], speed = 28 }) {
  const repeated = [...items, ...items];
  return (
    <div className="relative overflow-hidden select-none">
      <div className="pointer-events-none absolute left-0 top-0 bottom-0 z-10 w-16 bg-gradient-to-r from-[#05070E] to-transparent" />
      <div className="pointer-events-none absolute right-0 top-0 bottom-0 z-10 w-16 bg-gradient-to-l from-[#05070E] to-transparent" />
      <motion.div
        className="flex w-max gap-10 py-3.5"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ repeat: Infinity, ease: 'linear', duration: speed }}
      >
        {repeated.map((item, i) => (
          <div
            key={`${item}-${i}`}
            className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-slate-300 whitespace-nowrap"
          >
            <span className="h-2 w-2 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 shadow-[0_0_8px_#f97316]" />
            <span>{item}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
}

/**
 * Multi-spark Particle Burst Add Button.
 */
export function AddBurstButton({ onClick, disabled, children, className = '' }) {
  const [bursts, setBursts] = useState([]);
  const timersRef = useRef([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const handlePress = (e) => {
    if (disabled) return;
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, id]);
    const tid = setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b !== id));
    }, 900);
    timersRef.current.push(tid);
    onClick?.(e);
  };

  return (
    <div className="relative inline-flex">
      <motion.button
        type="button"
        disabled={disabled}
        whileTap={disabled ? undefined : { scale: 0.9 }}
        whileHover={disabled ? undefined : { scale: 1.05 }}
        transition={{ type: 'spring', stiffness: 520, damping: 22 }}
        onClick={handlePress}
        className={className}
      >
        {children}
      </motion.button>
      <AnimatePresence>
        {bursts.map((id) => (
          <div key={id} className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <motion.span
              initial={{ opacity: 1, y: 0, scale: 0.6 }}
              animate={{ opacity: 0, y: -46, scale: 1.3 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              className="absolute -top-2 z-30 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-white shadow-glow"
            >
              +1
            </motion.span>
            {[-22, 0, 22].map((dx, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                animate={{ opacity: 0, x: dx, y: -32 - i * 6, scale: 0 }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                className="absolute h-2 w-2 rounded-full bg-amber-400"
              />
            ))}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
