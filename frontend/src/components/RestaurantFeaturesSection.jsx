import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Clock,
  Users,
  UtensilsCrossed,
  Sparkles,
  CheckCircle2,
  Wine,
  Car,
  Music,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const TIME_SLOTS = ['12:30 PM', '1:30 PM', '6:30 PM', '7:30 PM', '8:30 PM', '9:30 PM'];

const SEATING_ZONES = [
  { id: 'main-hall', label: 'Main Dining Hall', available: 6, total: 14, note: 'Warm candlelit ambiance' },
  { id: 'pizza-counter', label: "Chef's Pizza Counter", available: 3, total: 8, note: 'Live 485°C brick oven view' },
  { id: 'terrace', label: 'Garden Terrace', available: 4, total: 10, note: 'Open-air sunset seating' },
  { id: 'private-booth', label: 'Private Booth', available: 2, total: 4, note: 'Intimate celebration alcove' },
];

const OCCASIONS = ['Standard Dining', 'Birthday', 'Anniversary', 'Business Dinner', 'Family Gathering'];

const STORAGE_KEY = 'feastflow_table_reservations';

function getTodayIso() {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().split('T')[0];
}

export default function RestaurantFeaturesSection() {
  const { user } = useAuth();
  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestPhone, setGuestPhone] = useState((user?.phone || '').replace(/\D/g, '').slice(0, 10));
  const [date, setDate] = useState(getTodayIso);
  const [timeSlot, setTimeSlot] = useState('7:30 PM');
  const [partySize, setPartySize] = useState(2);
  const [seatingZone, setSeatingZone] = useState('main-hall');
  const [occasion, setOccasion] = useState('Standard Dining');
  const [specialRequest, setSpecialRequest] = useState('');
  const [reservations, setReservations] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [latestTicket, setLatestTicket] = useState(null);

  useEffect(() => {
    if (user) {
      setGuestName((prev) => prev || user.name || '');
      setGuestPhone((prev) => prev || (user.phone || '').replace(/\D/g, '').slice(0, 10));
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reservations));
    } catch {
      // Ignore storage quota errors
    }
  }, [reservations]);

  const handleBookTable = (e) => {
    e.preventDefault();
    if (guestName.trim().length < 2) {
      toast.error('Please enter your full name for the reservation.');
      return;
    }
    if (!/^\d{10}$/.test(guestPhone)) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!date) {
      toast.error('Please choose a dining date.');
      return;
    }

    const zone = SEATING_ZONES.find((z) => z.id === seatingZone) || SEATING_ZONES[0];
    const code = `FF-TBL-${Math.floor(1000 + Math.random() * 9000)}`;
    const newBooking = {
      id: code,
      guestName: guestName.trim(),
      guestPhone,
      date,
      timeSlot,
      partySize,
      zoneLabel: zone.label,
      occasion,
      specialRequest: specialRequest.trim(),
      createdAt: new Date().toISOString(),
    };

    setReservations((prev) => [newBooking, ...prev].slice(0, 6));
    setLatestTicket(newBooking);
    setSpecialRequest('');
    toast.success(`Table reserved! Confirmation ${code}`);
  };

  const handleCancelReservation = (id) => {
    setReservations((prev) => prev.filter((r) => r.id !== id));
    if (latestTicket?.id === id) setLatestTicket(null);
    toast.success(`Reservation ${id} cancelled.`);
  };

  return (
    <section
      id="reservations"
      aria-label="Table Reservations and Dining Experience"
      className="border-t border-[rgba(42,26,18,0.14)] bg-[#fffaf5] py-16 text-[#2a1a12]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#b8343a]">
              <UtensilsCrossed className="h-3.5 w-3.5" /> Dine-In Hospitality
            </span>
            <h2 className="mt-1 font-display text-4xl sm:text-5xl text-[#2a1a12]">
              Reserve Your <span className="italic text-[#b8343a]">Table.</span>
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#2a1a12]/65">
            Book candlelit seating in the main dining hall, front-row seats at the wood-fired pizza counter, or an open-air garden terrace table.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Reservation Form */}
          <div className="lg:col-span-7 rounded-[24px] border border-[rgba(42,26,18,0.14)] bg-[#f4efe7] p-6 shadow-sm sm:p-8">
            <form onSubmit={handleBookTable} className="space-y-5">
              {/* Party Size + Date */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65">
                    <Users className="h-3.5 w-3.5 text-[#b8343a]" /> Party Size
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[2, 4, 6, 8].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setPartySize(n)}
                        className={`rounded-xl border py-2 text-xs font-semibold transition ${
                          partySize === n
                            ? 'border-[#2a1a12] bg-[#2a1a12] text-[#fffaf5]'
                            : 'border-[rgba(42,26,18,0.15)] bg-white text-[#2a1a12] hover:border-[#b8343a]'
                        }`}
                      >
                        {n === 8 ? '8+' : n}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reservation-date"
                    className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[#b8343a]" /> Dining Date
                  </label>
                  <input
                    id="reservation-date"
                    type="date"
                    min={getTodayIso()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-[rgba(42,26,18,0.15)] bg-white px-3.5 py-2 text-sm text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
                  />
                </div>
              </div>

              {/* Time Slots */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65">
                  <Clock className="h-3.5 w-3.5 text-[#b8343a]" /> Preferred Seating Time
                </label>
                <div className="flex flex-wrap gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-medium transition ${
                        timeSlot === slot
                          ? 'border-[#b8343a] bg-[#b8343a] text-white'
                          : 'border-[rgba(42,26,18,0.15)] bg-white text-[#2a1a12]/80 hover:border-[#b8343a]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* Seating Zone */}
              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65">
                  Seating Zone
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {SEATING_ZONES.map((zone) => {
                    const active = seatingZone === zone.id;
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        onClick={() => setSeatingZone(zone.id)}
                        className={`rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[#2a1a12] bg-[#fffaf5] ring-1 ring-[#2a1a12]/20'
                            : 'border-[rgba(42,26,18,0.12)] bg-white/80 hover:border-[#b8343a]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#2a1a12]">{zone.label}</span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[9px] font-semibold text-emerald-800">
                            {zone.available} left
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#2a1a12]/55">{zone.note}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Guest Details */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="res-name" className="block text-[11px] font-semibold text-[#2a1a12]/70">
                    Guest Name *
                  </label>
                  <input
                    id="res-name"
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.15)] bg-white px-3 py-2 text-sm text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="res-phone" className="block text-[11px] font-semibold text-[#2a1a12]/70">
                    Mobile Number *
                  </label>
                  <input
                    id="res-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit number"
                    className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.15)] bg-white px-3 py-2 text-sm text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="res-occasion" className="block text-[11px] font-semibold text-[#2a1a12]/70">
                    Occasion
                  </label>
                  <select
                    id="res-occasion"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.15)] bg-white px-3 py-2 text-sm text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
                  >
                    {OCCASIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={specialRequest}
                onChange={(e) => setSpecialRequest(e.target.value)}
                placeholder="Dietary notes, high chair, cake surprise, allergy requests (optional)"
                className="w-full rounded-xl border border-[rgba(42,26,18,0.15)] bg-white px-3.5 py-2 text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/40 focus:border-[#b8343a] focus:outline-none"
              />

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2a1a12] px-6 py-3 text-sm font-semibold text-[#fffaf5] shadow-md transition hover:bg-[#b8343a]"
              >
                <Sparkles className="h-4 w-4" /> Confirm Table Reservation
              </button>
            </form>
          </div>

          {/* Right Column: Live Confirmed Tickets + Dining Room Highlights & Hours */}
          <div className="lg:col-span-5 space-y-5">
            <AnimatePresence>
              {latestTicket && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-emerald-800">
                      <CheckCircle2 className="h-5 w-5" />
                      <h3 className="font-bold text-sm">Reservation Confirmed</h3>
                    </div>
                    <span className="font-mono text-xs font-bold text-emerald-900">
                      {latestTicket.id}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-emerald-900/80">
                    {latestTicket.partySize} guests · {latestTicket.zoneLabel} · {latestTicket.date} at{' '}
                    <strong>{latestTicket.timeSlot}</strong> ({latestTicket.occasion}).
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Dining Experience Highlights */}
            <div className="rounded-[24px] border border-[rgba(42,26,18,0.14)] bg-[#2a1a12] p-6 text-[#f1d6c1] shadow-lg space-y-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#f2a431]">
                  Service &amp; Hours
                </p>
                <h3 className="mt-1 font-display text-2xl text-[#fffaf5]">
                  Evening Fine Dining &amp; Live Oven
                </h3>
              </div>

              <div className="space-y-2 border-y border-white/10 py-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#f1d6c1]/70">Lunch Service</span>
                  <span className="font-mono text-[#fffaf5]">12:00 PM – 3:30 PM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#f1d6c1]/70">Dinner Service (Tue – Thu)</span>
                  <span className="font-mono text-[#fffaf5]">6:30 PM – 10:30 PM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#f1d6c1]/70">Weekend Late Kitchen (Fri – Sun)</span>
                  <span className="font-mono text-[#fffaf5]">12:00 PM – 11:30 PM</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center text-[11px]">
                <div className="rounded-xl bg-white/5 p-3">
                  <Wine className="mx-auto h-4 w-4 text-[#f2a431]" />
                  <p className="mt-1 font-semibold text-[#fffaf5]">Zero-Proof Bar</p>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <Car className="mx-auto h-4 w-4 text-[#f2a431]" />
                  <p className="mt-1 font-semibold text-[#fffaf5]">Valet Parking</p>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <Music className="mx-auto h-4 w-4 text-[#f2a431]" />
                  <p className="mt-1 font-semibold text-[#fffaf5]">Acoustic Evenings</p>
                </div>
              </div>
            </div>

            {/* Upcoming Reservations List */}
            {reservations.length > 0 && (
              <div className="rounded-2xl border border-[rgba(42,26,18,0.14)] bg-[#f4efe7] p-5 space-y-3">
                <h4 className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#2a1a12]/60">
                  Your Upcoming Reservations ({reservations.length})
                </h4>
                <ul className="space-y-2">
                  {reservations.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(42,26,18,0.1)] bg-white px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#2a1a12]">
                          {r.guestName} · <span className="font-mono text-[#b8343a]">{r.id}</span>
                        </p>
                        <p className="text-[11px] text-[#2a1a12]/60">
                          {r.partySize} guests · {r.date} {r.timeSlot} · {r.zoneLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Cancel reservation ${r.id}`}
                        onClick={() => handleCancelReservation(r.id)}
                        className="rounded-full p-1 text-[#2a1a12]/40 hover:bg-[#b8343a]/10 hover:text-[#b8343a]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
