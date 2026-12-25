import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { drawerSpring } from '../motion/variants';
import { formatINR, getImageUrl } from '../utils/format';

export default function CartDrawer() {
  const {
    items,
    drawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    subtotal,
    gstRate,
    gstAmount,
    grandTotal,
  } = useCart();
  const navigate = useNavigate();

  const goToCheckout = () => {
    closeDrawer();
    navigate('/cart');
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={drawerSpring}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[rgba(42,26,18,0.16)] bg-[#fffaf5] text-[#2a1a12] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[rgba(42,26,18,0.14)] px-6 py-4 bg-[#f1d6c1]/55">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2a1a12] text-[#fffaf5]">
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-xl leading-none text-[#2a1a12]">Your Tray</h3>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/60">{items.length} unique dish(es)</p>
                </div>
              </div>
              <button
                onClick={closeDrawer}
                aria-label="Close cart drawer"
                className="rounded-full p-2 text-[#2a1a12]/60 hover:bg-[#e9c9b0]/60 hover:text-[#2a1a12]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="rounded-2xl bg-slate-100 p-4 text-slate-400 dark:bg-slate-800/60">
                    <ShoppingBag className="h-8 w-8" />
                  </div>
                  <p className="mt-4 text-sm font-bold text-slate-700 dark:text-slate-200">Your tray is empty</p>
                  <p className="mt-1 text-xs text-slate-400 max-w-xs">
                    Add gourmet dishes from the menu to start your live order.
                  </p>
                  <Link
                    to="/menu"
                    onClick={closeDrawer}
                    className="mt-5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-5 py-2.5 text-xs font-bold text-white shadow"
                  >
                    Browse Menu
                  </Link>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <motion.div
                      layout
                      key={item.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40 }}
                      className="rounded-2xl border border-[rgba(42,26,18,0.12)] bg-[#f8f2ea] p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <img
                            src={getImageUrl(item.imageUrl)}
                            alt={item.name}
                            className="h-14 w-14 rounded-xl object-cover shrink-0 border border-[rgba(42,26,18,0.08)]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-xs font-bold text-[#2a1a12] leading-snug">{item.name}</p>
                              {item.isCustomized && (
                                <span className="rounded-full bg-[#b8343a]/12 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#b8343a]">
                                  Customized
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 font-mono text-[11px] font-bold text-[#b8343a]">
                              {formatINR(item.price)}
                              {item.quantity > 1 && (
                                <span className="ml-1 font-normal text-[#2a1a12]/60">
                                  × {item.quantity} = {formatINR(item.price * item.quantity)}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="flex items-center rounded-lg border border-[rgba(42,26,18,0.14)] bg-white">
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              aria-label={`Decrease quantity for ${item.name}`}
                              className="p-1.5 text-[#2a1a12]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-6 text-center font-mono text-xs font-bold">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              aria-label={`Increase quantity for ${item.name}`}
                              className="p-1.5 text-[#2a1a12]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="p-1 text-[#b8343a] hover:bg-[#b8343a]/10 rounded-lg"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {item.customization?.breakdown?.length > 0 && (
                        <div className="mt-2.5 rounded-xl border border-dashed border-[rgba(42,26,18,0.18)] bg-[#fffaf5] px-3 py-2 space-y-1">
                          {item.customization.breakdown.map((entry, idx) => (
                            <div
                              key={`${entry.group}-${entry.label}-${idx}`}
                              className="flex items-center justify-between gap-2 text-[11px] text-[#2a1a12]/80"
                            >
                              <span className="truncate">
                                <span className="font-mono text-[9px] uppercase tracking-wider text-[#2a1a12]/45 mr-1.5">
                                  {entry.group}:
                                </span>
                                {entry.label}
                              </span>
                              <span className="font-mono text-[10px] font-semibold text-[#2a1a12] shrink-0">
                                {formatINR(entry.price)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-dashed border-[rgba(42,26,18,0.2)] bg-[#f1d6c1]/55 p-5 space-y-3">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#2a1a12]/70">
                    <span>Subtotal</span>
                    <span className="font-mono">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#2a1a12]/70">
                    <span>GST ({gstRate}%)</span>
                    <span className="font-mono">{formatINR(gstAmount)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-dashed border-[rgba(42,26,18,0.2)] text-sm font-bold text-[#2a1a12]">
                    <span>Grand Total</span>
                    <span className="font-mono text-[#b8343a]">{formatINR(grandTotal)}</span>
                  </div>
                </div>
                <button
                  onClick={goToCheckout}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2a1a12] py-3 text-sm font-semibold text-[#fffaf5] shadow-md hover:bg-[#b8343a] transition"
                >
                  Proceed to Checkout <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
