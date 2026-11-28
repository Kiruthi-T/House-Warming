"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import InvitationModal from "@/components/InvitationModal";

const EVENT_DATE = "2026-12-13T09:00:00+05:30";
const EVENT_TIME = "9:00 AM";
const VENUE = "Our New Home";

// Exact Google Maps location for 10.9772343, 77.2697852
const GOOGLE_MAPS_LOCATION_URL =
  "https://www.google.com/maps/search/?api=1&query=10.9772343%2C77.2697852";

type Blessing = {
  id: string;
  name: string;
  message: string;
  createdAt?: string;
};

type Countdown = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function getCountdown(): Countdown {
  const difference = Math.max(0, new Date(EVENT_DATE).getTime() - Date.now());

  return {
    days: Math.floor(difference / 86400000),
    hours: Math.floor((difference % 86400000) / 3600000),
    minutes: Math.floor((difference % 3600000) / 60000),
    seconds: Math.floor((difference % 60000) / 1000),
  };
}

const INITIAL_COUNTDOWN: Countdown = {
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
};

export default function HomePage() {
  const [countdown, setCountdown] = useState<Countdown>(INITIAL_COUNTDOWN);
  const [blessings, setBlessings] = useState<Blessing[]>([]);
  const [guestName, setGuestName] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [statusType, setStatusType] = useState<"success" | "error" | "">("");
  const [submitting, setSubmitting] = useState(false);
  const [invitationOpen, setInvitationOpen] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);

  // Intersection observer for smooth scroll reveals
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-visible");
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    const elements = document.querySelectorAll(".reveal-on-scroll");
    elements.forEach((el) => observer.observe(el));

    const handleScroll = () => {
      if (window.scrollY > 40) {
        setHasScrolled(true);
      } else {
        setHasScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      elements.forEach((el) => observer.unobserve(el));
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const loadBlessings = useCallback(async () => {
    try {
      const response = await fetch("/api/blessings", { cache: "no-store" });
      if (!response.ok) return;

      const data = await response.json();
      if (Array.isArray(data)) setBlessings(data);
    } catch (error) {
      console.error("Could not load blessings:", error);
    }
  }, []);

  useEffect(() => {
    setCountdown(getCountdown());
    const timer = window.setInterval(() => {
      setCountdown(getCountdown());
    }, 1000);

    void loadBlessings();

    return () => window.clearInterval(timer);
  }, [loadBlessings]);

  async function submitBlessing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!message.trim()) {
      setStatus("Please write a blessing before sending.");
      setStatusType("error");
      return;
    }

    setSubmitting(true);
    setStatus("");
    setStatusType("");

    try {
      const response = await fetch("/api/blessings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: guestName.trim(),
          message: message.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to submit your blessing.");
      }

      setBlessings((current) => [data, ...current]);
      setGuestName("");
      setMessage("");
      setStatus("Your warm blessing has been received with gratitude! ✨");
      setStatusType("success");
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
      setStatusType("error");
    } finally {
      setSubmitting(false);
    }
  }

  async function shareWebsite() {
    const shareData = {
      title: "Housewarming Invitation – Thiruneelakandan & Family",
      text: "With joy in our hearts, our family warmly invites you to celebrate our housewarming on Sunday, December 13, 2026.",
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        setStatus("Invitation website link copied!");
        setStatusType("success");
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        setStatus("Unable to share right now. Please copy the website link.");
        setStatusType("error");
      }
    }
  }

  function addToCalendar() {
    const start = new Date(EVENT_DATE);
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
    const formatDate = (date: Date) =>
      date
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}/, "");

    const calendar = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Thiruneelakandan Family Housewarming Invitation//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:housewarming-20261213@ournewhome`,
      `DTSTAMP:${formatDate(new Date())}`,
      `DTSTART:${formatDate(start)}`,
      `DTEND:${formatDate(end)}`,
      "SUMMARY:Housewarming Celebration – Thiruneelakandan & Family",
      `LOCATION:${VENUE}`,
      `DESCRIPTION:Join Thiruneelakandan, Selvanayaki, Monika & Kiruthika as we celebrate our new home.\\nDate: Sunday, December 13, 2026 at 9:00 AM\\nLocation: Our New Home\\nGoogle Maps: ${GOOGLE_MAPS_LOCATION_URL}`,
      "STATUS:CONFIRMED",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([calendar], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "housewarming-invitation.ics";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="invitation-app">
      {/* Decorative Traditional Jasmine & Gold Petals Floating */}
      <div className="floating-petals-container" aria-hidden="true">
        <span className="petal petal-1">🌸</span>
        <span className="petal petal-2">✧</span>
        <span className="petal petal-3">✦</span>
        <span className="petal petal-4">🌸</span>
        <span className="petal petal-5">✧</span>
        <span className="petal petal-6">✦</span>
        <span className="petal petal-7">🌸</span>
        <span className="petal petal-8">✧</span>
      </div>

      {/* Sticky Premium Navigation Header */}
      <header className={`site-header ${hasScrolled ? "scrolled" : ""}`}>
        <a className="brand" href="#home">
          <span className="brand-symbol">🪔</span>
          <span className="brand-text">A New Beginning</span>
        </a>
        <button
          type="button"
          className="header-share"
          onClick={shareWebsite}
          aria-label="Share invitation"
        >
          <span>Share</span>
          <span className="share-arrow">↗</span>
        </button>
      </header>

      {/* SECTION 1: WELCOME & HERO */}
      <section className="hero" id="home">
        {/* Subtle Background Radial Gold Glow */}
        <div className="hero-glow-layer" aria-hidden="true" />

        <div className="hero-content">
          {/* Top Traditional Auspicious Blessing Tag */}
          <div className="hero-kicker-wrap animate-fade-in-up">
            <span className="kicker-ornament">✧</span>
            <p className="eyebrow">With joy in our hearts</p>
            <span className="kicker-ornament">✧</span>
          </div>

          {/* Traditional South Indian Ornate Diya (Kuthu Vilakku) */}
          <div className="diya-sanctum animate-fade-in-up delay-1" aria-hidden="true">
            <div className="diya-aura" />
            <div className="diya-arch">
              {/* Bespoke Traditional Brass Diya SVG */}
              <svg
                className="diya-svg"
                viewBox="0 0 120 150"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <radialGradient id="flameInner" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fff7d6" />
                    <stop offset="40%" stopColor="#ffc107" />
                    <stop offset="85%" stopColor="#ff6f00" />
                    <stop offset="100%" stopColor="#d84315" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="flameGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffe082" stopOpacity="0.8" />
                    <stop offset="50%" stopColor="#ffb300" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#ff8f00" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="brassGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fdf0cd" />
                    <stop offset="35%" stopColor="#e2c274" />
                    <stop offset="70%" stopColor="#b68936" />
                    <stop offset="100%" stopColor="#875e18" />
                  </linearGradient>
                </defs>

                {/* Aura behind flame */}
                <circle cx="60" cy="38" r="28" fill="url(#flameGlow)" className="diya-aura-circle" />

                {/* Diya Flame */}
                <path
                  d="M60 16 C63 26 71 34 71 42 C71 50 65 56 60 56 C55 56 49 50 49 42 C49 34 57 26 60 16 Z"
                  fill="url(#flameInner)"
                  className="diya-flame"
                />

                {/* Inner Wick Core */}
                <ellipse cx="60" cy="44" rx="4" ry="7" fill="#ffffff" opacity="0.9" className="diya-core" />

                {/* Diya Oil Vessel (Agal / Brass Plate) */}
                <path
                  d="M30 68 C35 84 85 84 90 68 C80 72 40 72 30 68 Z"
                  fill="url(#brassGold)"
                  stroke="#f4dfa1"
                  strokeWidth="1"
                />

                {/* Diya Lip & Rim */}
                <ellipse cx="60" cy="68" rx="32" ry="5.5" fill="url(#brassGold)" stroke="#fdf0cd" strokeWidth="0.8" />
                <ellipse cx="60" cy="67" rx="28" ry="3.5" fill="#5c3f10" />

                {/* Pillar / Stem */}
                <path d="M57 74 L55 106 L65 106 L63 74 Z" fill="url(#brassGold)" />
                <circle cx="60" cy="88" r="6" fill="url(#brassGold)" stroke="#fdf0cd" strokeWidth="0.6" />

                {/* Decorative Tier Plates */}
                <ellipse cx="60" cy="106" rx="16" ry="3" fill="url(#brassGold)" stroke="#fdf0cd" strokeWidth="0.6" />

                {/* Base Pedestal */}
                <path
                  d="M42 124 C45 114 75 114 78 124 L82 128 C82 130 38 130 38 128 Z"
                  fill="url(#brassGold)"
                  stroke="#fdf0cd"
                  strokeWidth="0.8"
                />
                <ellipse cx="60" cy="129" rx="24" ry="4" fill="url(#brassGold)" />
              </svg>
            </div>
          </div>

          {/* Date Badge */}
          <div className="hero-date-badge animate-fade-in-up delay-2">
            <span className="badge-sparkle">✦</span>
            <span className="hero-date-text">Sunday, December 13, 2026</span>
            <span className="badge-sparkle">✦</span>
          </div>

          {/* Main Invitation Title */}
          <h1 className="hero-title animate-fade-in-up delay-2">
            A New Home,
            <span className="hero-title-italic">A New Beginning</span>
          </h1>

          {/* FAMILY NAMES INVITATION CARD (Prominent & Elegant) */}
          <div className="family-invitation-card animate-fade-in-up delay-3">
            <div className="family-card-border-ornament top-left" aria-hidden="true" />
            <div className="family-card-border-ornament top-right" aria-hidden="true" />
            <div className="family-card-border-ornament bottom-left" aria-hidden="true" />
            <div className="family-card-border-ornament bottom-right" aria-hidden="true" />

            <p className="family-pretitle">
              ✦ With the love and blessings of our family ✦
            </p>

            <div className="family-names-primary">
              <span className="family-person">C. Thiruneelakandan</span>
              <span className="family-connector">&amp;</span>
              <span className="family-person">T. Selvanayaki</span>
            </div>

            <div className="family-together-row">
              <span className="family-divider-line" />
              <span className="family-together-text">Together with</span>
              <span className="family-divider-line" />
            </div>

            <div className="family-names-secondary">
              <span className="family-person-sub">T. Monika</span>
              <span className="family-connector-sub">&amp;</span>
              <span className="family-person-sub">T. Kiruthika</span>
            </div>

            <p className="family-warm-invitation">
              Warmly invite you to celebrate the beginning of our new journey.
            </p>
          </div>

          {/* Hero Action Buttons */}
          <div className="hero-actions animate-fade-in-up delay-4">
            <button
              type="button"
              className="btn-primary"
              onClick={() => setInvitationOpen(true)}
            >
              <span className="btn-icon">↓</span>
              <span>Personalize &amp; Download Card</span>
            </button>

            <a className="btn-secondary" href="#save-date">
              <span>View Celebration Details</span>
              <span className="btn-icon">↓</span>
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 2: SAVE THE DATE & LOCATION */}
      <section className="section section-paper" id="save-date">
        <div className="section-inner">
          <div className="section-heading reveal-on-scroll">
            <p className="section-kicker">✦ Save the date ✦</p>
            <h2 className="section-title">Sunday, December 13, 2026</h2>
            <div className="gold-ornament-divider" aria-hidden="true">
              <span>✦</span>
              <span className="divider-line" />
              <span>❖</span>
              <span className="divider-line" />
              <span>✦</span>
            </div>
            <p className="section-subtitle">
              Counting down to joyful moments, warm memories, and a home filled with love.
            </p>
          </div>

          {/* Animated Countdown Timer */}
          <div
            className="countdown-grid reveal-on-scroll"
            aria-label="Countdown to December 13, 2026"
          >
            {[
              ["Days", countdown.days],
              ["Hours", countdown.hours],
              ["Minutes", countdown.minutes],
              ["Seconds", countdown.seconds],
            ].map(([label, value]) => (
              <div className="countdown-card" key={label}>
                <div className="countdown-card-inner">
                  <span className="countdown-sparkle" aria-hidden="true">✧</span>
                  <span className="countdown-number">
                    {String(value).padStart(2, "0")}
                  </span>
                  <span className="countdown-label">{label}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Event Details Cards */}
          <div className="event-details-grid reveal-on-scroll">
            <article className="luxury-detail-card">
              <div className="detail-icon-wrap" aria-hidden="true">
                <span className="detail-icon">✧</span>
              </div>
              <h3 className="detail-card-title">The Auspicious Day</h3>
              <p className="detail-card-main">Sunday, December 13, 2026</p>
              <p className="detail-card-sub">Mark your calendar for this blessed day</p>
            </article>

            <article className="luxury-detail-card">
              <div className="detail-icon-wrap" aria-hidden="true">
                <span className="detail-icon">◷</span>
              </div>
              <h3 className="detail-card-title">The Sacred Time</h3>
              <p className="detail-card-main">{EVENT_TIME}</p>
              <p className="detail-card-sub">Morning Muhurtham &amp; Housewarming</p>
            </article>

            <article className="luxury-detail-card">
              <div className="detail-icon-wrap" aria-hidden="true">
                <span className="detail-icon">⌂</span>
              </div>
              <h3 className="detail-card-title">The Sanctuary</h3>
              <p className="detail-card-main">{VENUE}</p>
              <p className="detail-card-sub">Coordinates: 10.9772343, 77.2697852</p>
            </article>
          </div>

          {/* Action Buttons: Google Maps (View Our Home) & Add to Calendar */}
          <div className="event-actions-wrapper reveal-on-scroll">
            <a
              className="btn-primary btn-gold-luxury"
              href={GOOGLE_MAPS_LOCATION_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View our home location on Google Maps"
            >
              <svg
                className="btn-svg-icon"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>View Our Home (Get Directions)</span>
            </a>

            <button
              type="button"
              className="btn-outline btn-outline-luxury"
              onClick={addToCalendar}
              aria-label="Add housewarming to calendar"
            >
              <svg
                className="btn-svg-icon"
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>Add to Calendar</span>
            </button>
          </div>

          <p className="location-hint reveal-on-scroll">
            Tapping <strong>&ldquo;View Our Home&rdquo;</strong> pins our exact location on Google Maps so you can get directions from anywhere.
          </p>
        </div>
      </section>

      {/* SECTION 3: LEAVE YOUR BLESSINGS */}
      <section className="section section-paper" id="blessings">
        <div className="section-inner">
          <div className="section-heading reveal-on-scroll">
            <p className="section-kicker">✦ A little love goes a long way ✦</p>
            <h2 className="section-title">Your blessings mean the world</h2>
            <div className="gold-ornament-divider" aria-hidden="true">
              <span>✦</span>
              <span className="divider-line" />
              <span>❖</span>
              <span className="divider-line" />
              <span>✦</span>
            </div>
            <p className="section-subtitle">
              Leave us a wish for our new abode. Every kind word becomes a cherished part of our family story.
            </p>
          </div>

          {/* Compact, Luxury Blessing Form */}
          <form className="blessing-form reveal-on-scroll" onSubmit={submitBlessing}>
            <div className="form-header">
              <span className="form-heart-icon">♡</span>
              <h3>Leave a little blessing</h3>
              <p>Your name is optional. Your warm wishes are always deeply cherished.</p>
            </div>

            <label className="form-field">
              <span className="form-label-title">Your name (optional)</span>
              <input
                value={guestName}
                onChange={(event) => setGuestName(event.target.value)}
                maxLength={60}
                placeholder="e.g. Anand &amp; Family, A Well-Wisher"
                disabled={submitting}
              />
            </label>

            <label className="form-field">
              <span className="form-label-title">
                Your blessing <span className="text-gold">*</span>
              </span>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={500}
                required
                placeholder="May your new home always radiate peace, happiness, good health and prosperity..."
                disabled={submitting}
              />
            </label>

            <div className="form-footer">
              <span className="char-count">{message.length}/500</span>
              <button
                className="btn-primary"
                type="submit"
                disabled={submitting || !message.trim()}
              >
                {submitting ? "Sending your blessing..." : "Send your blessing ✨"}
              </button>
            </div>

            {status && (
              <div
                className={`form-status ${
                  statusType === "error" ? "form-status-error" : "form-status-success"
                }`}
                role="status"
              >
                {status}
              </div>
            )}
          </form>

          {/* Blessing Wall / Cards Carousel */}
          <div
            className={`blessing-carousel-wrapper reveal-on-scroll ${
              blessings.length === 0 ? "justify-center" : ""
            }`}
          >
            {blessings.length === 0 ? (
              <div className="blessing-empty-card">
                <span className="empty-icon" aria-hidden="true">♡</span>
                <h3>Be the first to leave a blessing</h3>
                <p>
                  Your words will be the first golden wish in our new guestbook.
                </p>
              </div>
            ) : (
              <div className="blessing-cards-container">
                {blessings.map((blessing) => (
                  <article key={blessing.id} className="blessing-guest-card">
                    <span className="card-sparkle" aria-hidden="true">✧</span>

                    <div className="card-header">
                      <span className="card-avatar" aria-hidden="true">
                        {(blessing.name || "A").trim().charAt(0).toUpperCase()}
                      </span>
                      <div className="card-author-meta">
                        <h4 className="card-author-name">
                          {blessing.name || "A Well-Wisher"}
                        </h4>
                        <span className="card-tag">A wish for your new home</span>
                      </div>
                    </div>

                    <div className="card-divider" />

                    <div className="card-body">
                      <p className="card-message">{blessing.message}</p>
                    </div>

                    <div className="card-footer">
                      <span className="card-heart" aria-hidden="true">♡</span>
                      <span className="card-floral" aria-hidden="true">✿</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {blessings.length > 0 && (
            <p className="carousel-hint reveal-on-scroll">
              <span>←</span> Swipe or scroll to read more blessings <span>→</span>
            </p>
          )}
        </div>
      </section>

      {/* SECTION 4: CLOSING & FAMILY SIGN-OFF */}
      <section className="closing reveal-on-scroll">
        <div className="closing-inner">
          <div className="closing-diya-glow" aria-hidden="true">
            <span className="closing-diya-emoji">🪔</span>
          </div>

          <p className="eyebrow">✦ A new home · A new beginning ✦</p>

          <h2 className="closing-title">May love live here, always.</h2>

          <p className="closing-message">
            Our door is open, our home is blessed, and our hearts are full.
          </p>

          {/* Family Sign-Off */}
          <div className="closing-family-signature">
            <p className="signature-intro">Looking forward to welcoming you with warmth,</p>
            <div className="signature-names">
              <span className="sig-name">C. Thiruneelakandan</span>
              <span className="sig-bullet">·</span>
              <span className="sig-name">T. Selvanayaki</span>
              <span className="sig-bullet">·</span>
              <span className="sig-name">T. Monika</span>
              <span className="sig-bullet">·</span>
              <span className="sig-name">T. Kiruthika</span>
            </div>
          </div>

          <button
            type="button"
            className="btn-primary btn-closing-share"
            onClick={shareWebsite}
            aria-label="Share invitation website"
          >
            <span>Share the joy ↗</span>
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-content">
          <p className="footer-title">C. THIRUNEELAKANDAN &amp; FAMILY</p>
          <p className="footer-sub">A NEW HOME, A NEW BEGINNING · DECEMBER 13, 2026</p>
        </div>
      </footer>

      {/* Personalized Invitation Card Canvas Modal */}
      {invitationOpen && (
        <InvitationModal onClose={() => setInvitationOpen(false)} />
      )}
    </main>
  );
}
