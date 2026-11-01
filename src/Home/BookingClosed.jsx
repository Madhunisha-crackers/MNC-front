import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles,
  AlertTriangle,
  X,
  Truck,
  PackageCheck,
  Heart,
  Home,
  Phone,
  ShieldCheck,
  MapPin,
  Mail,
  ArrowRight,
  Flame,
  Clock,
  ExternalLink,
} from "lucide-react";
import Navbar from "../Component/Navbar";
import "../App.css";

/**
 * ============================================================================
 * TEMPORARY NOTICE COMPONENT: BOOKING CLOSED
 * ============================================================================
 * Contains:
 *  1. BookingClosedModal -> Used in Home.jsx (auto pops up for 5 seconds)
 *  2. BookingClosedPage  -> Used for /price-list route (renders NO products)
 *
 * HOW TO REMOVE LATER:
 *  1. In `src/Router.jsx`:
 *     - Change `import Pricelist from './Home/BookingClosed';`
 *       back to: `import Pricelist from './Home/Pricelist';`
 *  2. In `src/Home/Home.jsx`:
 *     - Remove `<BookingClosedModal isReady={launched} />`
 *     - Remove `import { BookingClosedModal } from "./BookingClosed";`
 *  3. Delete this file: `src/Home/BookingClosed.jsx`
 * ============================================================================
 */

// ── Shared Festive Diya SVG ────────────────────────────────────────────────
const FestiveDiyaIcon = ({ className = "w-10 h-10" }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    {/* Diya Flame Glow */}
    <ellipse cx="32" cy="18" rx="8" ry="14" fill="url(#flameGlow)" opacity="0.6" />
    {/* Outer Flame */}
    <path
      d="M32 4 C35 12, 40 18, 40 24 C40 29.5 36.4 34 32 34 C27.6 34, 24 29.5, 24 24 C24 18, 29 12, 32 4 Z"
      fill="url(#outerFlame)"
    />
    {/* Inner Core Flame */}
    <path
      d="M32 12 C33.8 17, 36.5 20, 36.5 24 C36.5 27, 34.5 29.5, 32 29.5 C29.5 29.5, 27.5 27, 27.5 24 C27.5 20, 30.2 17, 32 12 Z"
      fill="url(#innerFlame)"
    />
    {/* Diya Clay Base */}
    <path
      d="M10 34 C10 34, 18 52, 32 52 C46 52, 54 34, 54 34 C54 34, 46 38, 32 38 C18 38, 10 34, 10 34 Z"
      fill="url(#diyaBase)"
    />
    {/* Diya Rim */}
    <ellipse cx="32" cy="35" rx="22" ry="4" fill="#f59e0b" />
    <ellipse cx="32" cy="34.5" rx="20.5" ry="3" fill="#b45309" />
    {/* Diya Stand */}
    <path
      d="M26 51 L24 58 C24 59, 27 60, 32 60 C37 60, 40 59, 40 58 L38 51 Z"
      fill="url(#diyaStand)"
    />
    <defs>
      <linearGradient id="outerFlame" x1="32" y1="4" x2="32" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#fffbeb" />
        <stop offset="30%" stopColor="#f59e0b" />
        <stop offset="75%" stopColor="#ea580c" />
        <stop offset="100%" stopColor="#dc2626" />
      </linearGradient>
      <linearGradient id="innerFlame" x1="32" y1="12" x2="32" y2="29.5" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="60%" stopColor="#fef08a" />
        <stop offset="100%" stopColor="#f59e0b" />
      </linearGradient>
      <radialGradient id="flameGlow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="diyaBase" x1="10" y1="34" x2="54" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#9a3412" />
        <stop offset="50%" stopColor="#c2410c" />
        <stop offset="100%" stopColor="#7c2d12" />
      </linearGradient>
      <linearGradient id="diyaStand" x1="24" y1="51" x2="40" y2="60" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#78350f" />
        <stop offset="100%" stopColor="#451a03" />
      </linearGradient>
    </defs>
  </svg>
);

/**
 * ============================================================================
 * 1. BookingClosedModal (Pops up on Home Page for 5 seconds)
 * ============================================================================
 */
export const BookingClosedModal = ({ isReady = true, duration = 5000 }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [timeLeft, setTimeLeft] = useState(duration / 1000);
  const navigate = useNavigate();

  useEffect(() => {
    let timerId = null;
    let intervalId = null;

    // Start timer once ready (or fallback after 10s if launch animation delays)
    const triggerModal = () => {
      setIsOpen(true);
      setTimeLeft(duration / 1000);

      const startTime = Date.now();
      intervalId = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, (duration - elapsed) / 1000);
        setTimeLeft(remaining);
        if (remaining <= 0) {
          clearInterval(intervalId);
        }
      }, 50);

      timerId = setTimeout(() => {
        setIsOpen(false);
      }, duration);
    };

    if (isReady) {
      triggerModal();
    } else {
      // Fallback in case isReady takes longer than 10s
      const fallbackId = setTimeout(triggerModal, 10000);
      return () => clearTimeout(fallbackId);
    }

    return () => {
      if (timerId) clearTimeout(timerId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [isReady, duration]);

  const handleClose = () => {
    setIsOpen(false);
  };

  const progressPercent = Math.max(0, Math.min(100, (timeLeft / (duration / 1000)) * 100));

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="booking-closed-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/65 backdrop-blur-md"
          onClick={handleClose}
        >
          <motion.div
            key="booking-closed-modal-card"
            initial={{ scale: 0.85, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 350 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-gradient-to-b from-white via-orange-50/40 to-amber-50/70 p-6 sm:p-8 shadow-2xl border-2 border-orange-300/80 text-black"
          >
            {/* Ambient Background Glows */}
            <div className="absolute -top-16 -right-16 w-40 h-40 bg-orange-400/25 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -left-16 w-40 h-40 bg-red-400/20 rounded-full blur-3xl pointer-events-none" />

            {/* Close Button */}
            <button
              onClick={handleClose}
              aria-label="Close modal"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-orange-100/80 hover:bg-orange-200 text-orange-900 flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header / Diya Icon */}
            <div className="flex flex-col items-center text-center">
              <motion.div
                animate={{
                  y: [0, -6, 0],
                  scale: [1, 1.05, 1],
                }}
                transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                className="relative mb-3 p-3 bg-gradient-to-br from-amber-100 to-orange-100 rounded-2xl shadow-md border border-orange-200"
              >
                <FestiveDiyaIcon className="w-14 h-14" />
                <span className="absolute -top-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-orange-500" />
                </span>
              </motion.div>

              {/* Notice Badge */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-300 text-orange-700 text-xs font-bold uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5 text-orange-600 animate-spin" style={{ animationDuration: "6s" }} />
                <span>Festive Season Update</span>
              </div>

              {/* Main Title */}
              <h2 className="text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-orange-600 to-amber-600 mb-3 tracking-tight">
                Booking Closed
              </h2>

              {/* The Exact User Requested Message */}
              <div className="w-full bg-red-50/90 border border-red-200 rounded-2xl p-4 mb-4 text-center shadow-sm">
                <div className="flex items-center justify-center gap-2 text-red-700 font-bold text-base sm:text-lg mb-1">
                  <Truck className="w-5 h-5 flex-shrink-0 text-red-600" />
                  <span>Booking Closed Due to Logistics Problem</span>
                </div>
                <p className="text-xs sm:text-sm text-red-800/80 leading-relaxed font-medium">
                  Due to transport delays and severe courier congestion during the peak festive season, new online bookings have been officially concluded.
                </p>
              </div>

              {/* Festive Diwali Wish Box */}
              <div className="w-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white rounded-2xl p-4 sm:p-5 shadow-lg shadow-orange-500/20 mb-5 relative overflow-hidden">
                <div className="relative z-10">
                  <p className="text-lg sm:text-xl font-bold tracking-wide flex items-center justify-center gap-2">
                    <span>🪔</span>
                    <span>See You Soon for Next Diwali!</span>
                    <span>✨</span>
                  </p>
                  <p className="text-sm sm:text-base font-semibold text-orange-100 mt-1">
                    Have a Safe and Lightful Diwali!
                  </p>
                </div>
                <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-white/10 rounded-full blur-xl pointer-events-none" />
              </div>

              {/* Countdown Progress Bar (5 seconds) */}
              <div className="w-full mb-5">
                <div className="flex items-center justify-between text-xs font-semibold text-gray-500 mb-1.5 px-1">
                  <span className="flex items-center gap-1.5 text-orange-700">
                    <Clock className="w-3.5 h-3.5 animate-pulse" />
                    Auto-closing in {Math.max(1, Math.ceil(timeLeft))}s
                  </span>
                  <span>{Math.round(progressPercent)}%</span>
                </div>
                <div className="w-full bg-orange-100/80 rounded-full h-2 overflow-hidden border border-orange-200">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 to-amber-500 rounded-full transition-all duration-75 ease-linear"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="w-full flex flex-col sm:flex-row gap-2.5">
                <button
                  onClick={handleClose}
                  className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-sm shadow-md shadow-orange-500/25 transition-all hover:scale-[1.02] active:scale-95"
                >
                  Understood & Close
                </button>
                <button
                  onClick={() => {
                    handleClose();
                    navigate("/contact-us");
                  }}
                  className="py-3 px-5 rounded-xl bg-white hover:bg-orange-50 text-orange-700 border border-orange-300 font-semibold text-sm transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  <span>Contact Us</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/**
 * ============================================================================
 * 2. BookingClosedPage (Dedicated page for /price-list route)
 * Renders NO products, NO product APIs, just the full-fledged message page!
 * ============================================================================
 */
export const BookingClosedPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50/50 via-white to-amber-50/60 text-black flex flex-col">
      {/* Navigation Header */}
      <Navbar />

      {/* Main Notice Hero Container */}
      <main className="flex-1 pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          {/* Breadcrumb / Top Tag */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-100 border border-orange-200 text-orange-800 text-xs font-bold uppercase tracking-wider mb-6 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-orange-600" />
            <span>Madhu Nisha Crackers • Festive Notice</span>
          </div>

          {/* Glowing Animated Diya */}
          <motion.div
            animate={{
              y: [0, -10, 0],
              scale: [1, 1.04, 1],
            }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="inline-block relative mb-6"
          >
            <div className="p-5 sm:p-6 bg-gradient-to-br from-amber-100 via-orange-100 to-amber-200 rounded-3xl shadow-xl border-2 border-orange-300/80">
              <FestiveDiyaIcon className="w-20 h-20 sm:w-24 sm:h-24" />
            </div>
            <div className="absolute -inset-2 bg-gradient-to-r from-orange-400 to-amber-400 rounded-3xl blur-xl opacity-30 -z-10 animate-pulse" />
          </motion.div>

          {/* Main Title */}
          <h1 className="text-3xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-orange-600 to-amber-600 mb-4 tracking-tight">
            Booking Closed for this Season
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-xl text-gray-700 max-w-2xl mx-auto mb-8 font-medium">
            Thank you for your overwhelming love and trust in Madhu Nisha Crackers.
          </p>

          {/* Big Hero Announcement Card */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-orange-50/60 to-amber-50 p-6 sm:p-10 shadow-2xl border-2 border-orange-200/90 mb-10 text-left"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-orange-400/15 to-red-400/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-6">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500 to-orange-500 text-white flex items-center justify-center shadow-lg shadow-orange-500/30 flex-shrink-0">
                <Truck className="w-8 h-8" />
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold text-red-600 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Important Logistics Announcement</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
                  Booking closed due to logistics problem.
                </h2>
                <p className="text-gray-700 text-sm sm:text-base leading-relaxed">
                  Due to unexpected regional transport limitations, carrier bottlenecks, and severe logistics constraints ahead of the festival date, we have officially suspended new orders so that all current orders arrive safely and punctually.
                </p>
              </div>
            </div>

            {/* Festive Diwali Message Card */}
            <div className="mt-6 pt-6 border-t border-orange-200/80 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 rounded-2xl p-5 sm:p-6 text-white text-center shadow-md">
              <p className="text-xl sm:text-3xl font-extrabold tracking-wide mb-2 flex items-center justify-center gap-2 flex-wrap">
                <span>🪔</span>
                <span>See you soon for next Diwali!</span>
                <span>🪔</span>
              </p>
              <p className="text-base sm:text-lg font-semibold text-orange-100">
                Have a safe and lightful Diwali! ✨
              </p>
            </div>
          </motion.div>

          {/* Explanatory Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 text-left">
            {/* Card 1: Existing Orders */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="bg-white rounded-2xl p-6 shadow-lg shadow-orange-500/5 border border-orange-100 hover:border-orange-300 transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 mb-4">
                <PackageCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Existing Orders</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                All pre-booked and confirmed orders are being packed and dispatched without delay. You can check your consignment tracking at any time.
              </p>
            </motion.div>

            {/* Card 2: Logistics & Dispatch */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="bg-white rounded-2xl p-6 shadow-lg shadow-orange-500/5 border border-orange-100 hover:border-orange-300 transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600 mb-4">
                <Truck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Logistics Constraints</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Courier and transport parcel hubs have reached peak capacity. To avoid unfulfilled promises, we do not accept new bookings at this time.
              </p>
            </motion.div>

            {/* Card 3: Next Season */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="bg-white rounded-2xl p-6 shadow-lg shadow-orange-500/5 border border-orange-100 hover:border-orange-300 transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center text-red-600 mb-4">
                <Flame className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Next Diwali 2026</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                We will be back with bigger discounts, brand new pyrotechnic novelties, and advanced booking slots for the upcoming festive season!
              </p>
            </motion.div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 mb-12">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-sm shadow-xl shadow-orange-500/30 transition-all hover:scale-105 active:scale-95"
            >
              <Home className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>

            <Link
              to="/status"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-orange-50 text-orange-700 border-2 border-orange-300 font-bold text-sm shadow-sm transition-all hover:scale-105 active:scale-95"
            >
              <Truck className="w-4 h-4" />
              <span>Track Order Status</span>
            </Link>

            <Link
              to="/safety-tips"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-orange-50 text-gray-700 hover:text-orange-700 border border-gray-200 font-bold text-sm shadow-sm transition-all hover:scale-105 active:scale-95"
            >
              <ShieldCheck className="w-4 h-4 text-orange-600" />
              <span>Diwali Safety Tips</span>
            </Link>

            <Link
              to="/contact-us"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-orange-50 text-gray-700 hover:text-orange-700 border border-gray-200 font-bold text-sm shadow-sm transition-all hover:scale-105 active:scale-95"
            >
              <Phone className="w-4 h-4 text-orange-600" />
              <span>Contact Us</span>
            </Link>
          </div>
        </motion.div>
      </main>

      {/* Footer matching standard website branding */}
      <footer className="bg-gradient-to-b from-orange-50 to-orange-100 border-t border-orange-200 py-12 px-4 sm:px-6 lg:px-8 mt-auto">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="text-xl font-bold text-orange-600 mb-3 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-orange-500" />
                <span>Madhu Nisha Crackers</span>
              </h3>
              <p className="text-gray-600 text-sm mb-4 leading-relaxed max-w-md">
                Direct from Sivakasi — providing high-quality, verified green crackers and festive pyrotechnics. Wishing you a safe and lightful Diwali celebration with your loved ones!
              </p>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-orange-600 flex-shrink-0" />
                  <span>Sivagamipuram Colony, Sivakasi</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-orange-600 flex-shrink-0" />
                  <a href="tel:+919487594689" className="hover:text-orange-600 transition-colors">
                    +91 94875 94689
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-orange-600 flex-shrink-0" />
                  <a href="mailto:madhunishacrackers@gmail.com" className="hover:text-orange-600 transition-colors">
                    madhunishacrackers@gmail.com
                  </a>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xl font-bold text-orange-600 mb-3">Quick Navigation</h3>
              <ul className="space-y-2 text-sm">
                {[
                  { name: "Home", path: "/" },
                  { name: "About Us", path: "/about-us" },
                  { name: "Tracking Status", path: "/status" },
                  { name: "Safety Tips", path: "/safety-tips" },
                  { name: "Contact Us", path: "/contact-us" },
                ].map((item) => (
                  <li key={item.name}>
                    <Link
                      to={item.path}
                      className="text-gray-700 hover:text-orange-600 transition-colors font-medium flex items-center gap-1.5"
                    >
                      <ArrowRight className="w-3.5 h-3.5 text-orange-400" />
                      <span>{item.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-orange-200/80 text-center text-xs text-gray-600 space-y-2">
            <p className="leading-relaxed">
              As per 2018 Supreme Court order, online sale of firecrackers are not permitted! We value our customers and respect jurisdiction.
            </p>
            <p>
              Copyright © 2025 <span className="text-orange-600 font-semibold">Madhu Nisha Crackers</span>. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default BookingClosedPage;
