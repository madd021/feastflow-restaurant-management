import { motion } from 'framer-motion';

export default function BrandedLoader({ label = 'WARMING THE GLASS · PREPARING ATELIER', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-5 ${
        fullScreen ? 'min-h-screen bg-[#f1d6c1] text-[#2a1a12]' : 'min-h-[340px] w-full py-12 bg-[#f1d6c1]/60 text-[#2a1a12]'
      }`}
      role="status"
      aria-live="polite"
    >
      <motion.div
        animate={{ scale: [0.97, 1.03, 0.97] }}
        transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
        className="px-4 py-2"
      >
        <img
          src="/images/feastflow-logo.png"
          alt="FeastFlow · Artisan Restaurant Atelier"
          className="h-20 w-auto object-contain"
        />
      </motion.div>
      <div className="text-center space-y-1">
        <p className="font-display text-2xl tracking-wide text-[#2a1a12]">FEASTFLOW</p>
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#2a1a12]/65">{label}</p>
      </div>
    </div>
  );
}
