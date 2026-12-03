"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

const EVENT_DATE = "2026-12-13T06:00:00+05:30";
const EVENT_TIME = "6:00 AM – 10:00 AM";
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
  const [downloadingCard, setDownloadingCard] = useState(false);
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
    const shareMessage = [
      "✨ A little dream, a new address, and a beautiful beginning! 🏡❤️",
      "",
      "We're opening the doors to our new home and would love to have you be part of this special moment.",
      "",
      "📅 December 13, 2026",
      `⏰ ${EVENT_TIME} (Any preferred time)`,
      "",
      `📍 Find your way to us: ${GOOGLE_MAPS_LOCATION_URL}`,
      "",
      "💌 We've created something special to share our celebration with you!",
      "",
      "Step into our little celebration: https://house-warming-sandy.vercel.app/ ✨",
      "",
      "Your presence will make our new beginning even more beautiful! ❤️",
    ].join("\n");

    const shareData = {
      title: "Housewarming Invitation – Thiruneelakandan & Family",
      text: shareMessage,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareMessage);
        setStatus("Invitation message copied!");
        setStatusType("success");
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        setStatus("Unable to share right now. Please copy the website link.");
        setStatusType("error");
      }
    }
  }

  async function downloadInvitationCard() {
    if (downloadingCard) return;
    setDownloadingCard(true);

    try {
      if (typeof document !== "undefined" && document.fonts?.ready) {
        await document.fonts.ready.catch(() => {});
      }

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Could not load invitation card."));
        image.src = "/invitation-template-clean.jpg";
      });

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");

      const width = img.naturalWidth || 1024;
      const height = img.naturalHeight || 1536;
      canvas.width = width;
      canvas.height = height;

      ctx.drawImage(img, 0, 0, width, height);

      const centerX = width / 2;
      ctx.textAlign = "center";

      ctx.fillStyle = "#2b4032";
      ctx.font = '600 20px "DM Sans", sans-serif';
      ctx.fillText("YOU ARE CORDIALLY INVITED TO OUR", centerX, 224);

      ctx.fillStyle = "#1d3326";
      ctx.font = '500 132px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("HOUSE", centerX, 360);

      ctx.fillStyle = "#b68936";
      ctx.font = '400 112px "Great Vibes", "Cormorant Garamond", cursive';
      ctx.fillText("Warming", centerX, 466);

      ctx.fillStyle = "#1d3326";
      ctx.font = '600 40px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("F U N C T I O N", centerX, 536);

      ctx.strokeStyle = "#b68936";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(315, 574);
      ctx.lineTo(468, 574);
      ctx.moveTo(556, 574);
      ctx.lineTo(709, 574);
      ctx.stroke();

      ctx.fillStyle = "#b68936";
      ctx.font = '26px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("❋", centerX, 583);

      ctx.fillStyle = "#2b4032";
      ctx.font = '500 23px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("With immense joy and gratitude to the Almighty,", centerX, 632);
      ctx.fillText("we are delighted to invite you and your family", centerX, 664);
      ctx.fillText("to grace the auspicious occasion of our", centerX, 696);

      ctx.fillStyle = "#1d3326";
      ctx.font = '700 28px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("HOUSE WARMING CEREMONY", centerX, 746);

      const dateCenterX = 590;
      ctx.fillStyle = "#1d3326";
      ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("13.12.2026", dateCenterX, 855);

      ctx.fillStyle = "#b68936";
      ctx.font = '400 44px "Great Vibes", "Cormorant Garamond", cursive';
      ctx.fillText("Sunday", dateCenterX, 906);

      ctx.fillStyle = "#2b4032";
      ctx.font = '600 18px "DM Sans", sans-serif';
      ctx.fillText(`${EVENT_TIME}  ·  ${VENUE}`, dateCenterX, 934);

      const blessingLines = [
        "May this home be filled",
        "with happiness, prosperity,",
        "good health and",
        "countless blessings.",
      ];
      ctx.fillStyle = "#1f3326";
      ctx.font = '500 22px "Cormorant Garamond", Georgia, serif';
      blessingLines.forEach((lineText, idx) => {
        ctx.fillText(lineText, 756, 1068 + idx * 29);
      });

      ctx.fillStyle = "#2b4032";
      ctx.font = '500 21px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("We look forward to your presence", centerX - 10, 1372);
      ctx.fillText("and blessings on this special occasion.", centerX - 10, 1398);

      ctx.fillStyle = "#b68936";
      ctx.font = '400 48px "Great Vibes", "Cormorant Garamond", cursive';
      ctx.fillText("Warm Regards", centerX - 10, 1456);

      ctx.fillStyle = "#1d3326";
      ctx.font = '600 20px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(
        "C. Thiruneelakandan & T. Selvanayaki",
        centerX - 10,
        1488,
      );

      ctx.font = '600 18px "Cormorant Garamond", Georgia, serif';
      const prefixText = "T. Monika, T. Kiruthika & ";
      const babyText = "Baby";
      const pawSize = 14;
      const pawGap = 4;
      const prefixW = ctx.measureText(prefixText).width;
      const babyW = ctx.measureText(babyText).width;
      const totalLineW = prefixW + pawSize + pawGap + babyW;
      const lineStartX = centerX - 10 - totalLineW / 2;

      ctx.textAlign = "left";
      ctx.fillText(prefixText, lineStartX, 1514);

      // Draw crisp single-paw icon before "Baby"
      const pawX = lineStartX + prefixW;
      const pawY = 1514 - 12.5;
      const s = pawSize / 24;
      ctx.save();
      ctx.translate(pawX, pawY);
      ctx.scale(s, s);
      ctx.fillStyle = "#8c6728";

      const drawToe = (cx: number, cy: number, rx: number, ry: number, deg: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((deg * Math.PI) / 180);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawToe(6.2, 9.5, 1.75, 2.2, -14);
      drawToe(10.1, 6.6, 1.8, 2.3, -4);
      drawToe(14.3, 6.6, 1.8, 2.3, 4);
      drawToe(18.1, 9.6, 1.75, 2.2, 14);

      ctx.beginPath();
      ctx.moveTo(12.1, 11.4);
      ctx.bezierCurveTo(9.2, 11.4, 7.0, 13.6, 7.0, 16.2);
      ctx.bezierCurveTo(7.0, 17.85, 8.2, 18.9, 9.8, 18.9);
      ctx.bezierCurveTo(10.75, 18.9, 11.4, 18.5, 12.1, 18.5);
      ctx.bezierCurveTo(12.8, 18.5, 13.45, 18.9, 14.4, 18.9);
      ctx.bezierCurveTo(16.0, 18.9, 17.2, 17.85, 17.2, 16.2);
      ctx.bezierCurveTo(17.2, 13.6, 15.0, 11.4, 12.1, 11.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#1d3326";
      ctx.fillText(babyText, pawX + pawSize + pawGap, 1514);

      const link = document.createElement("a");
      link.download = "housewarming-invitation.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      setStatus("Unable to download the invitation card right now. Please try again.");
      setStatusType("error");
    } finally {
      setDownloadingCard(false);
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
      `DESCRIPTION:Join Thiruneelakandan, Selvanayaki, Monika, Kiruthika & Baby as we celebrate our new home.\\nDate: Sunday, December 13, 2026 from 6:00 AM – 10:00 AM (Any preferred time)\\nLocation: Our New Home\\nGoogle Maps: ${GOOGLE_MAPS_LOCATION_URL}`,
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
        {/* Soft Doorway Atmosphere Continuity Layer */}
        <div className="hero-doorway-veil" aria-hidden="true" />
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
              <span className="family-person-sub">T. Monika,</span>
              <span className="family-person-sub">T. Kiruthika</span>
              <span className="family-connector-sub">&amp;</span>
              <span className="family-person-sub family-baby-wrap">
                <svg
                  className="single-paw-icon"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <ellipse cx="6.2" cy="9.5" rx="1.75" ry="2.2" transform="rotate(-14 6.2 9.5)" />
                  <ellipse cx="10.1" cy="6.6" rx="1.8" ry="2.3" transform="rotate(-4 10.1 6.6)" />
                  <ellipse cx="14.3" cy="6.6" rx="1.8" ry="2.3" transform="rotate(4 14.3 6.6)" />
                  <ellipse cx="18.1" cy="9.6" rx="1.75" ry="2.2" transform="rotate(14 18.1 9.6)" />
                  <path d="M12.1 11.4c-2.9 0-5.1 2.2-5.1 4.8 0 1.65 1.2 2.7 2.8 2.7.95 0 1.6-.4 2.3-.4s1.35.4 2.3.4c1.6 0 2.8-1.05 2.8-2.7 0-2.6-2.2-4.8-5.1-4.8Z" />
                </svg>
                <span>Baby</span>
              </span>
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
              onClick={downloadInvitationCard}
              disabled={downloadingCard}
            >
              <span className="btn-icon">↓</span>
              <span>{downloadingCard ? "Preparing Card..." : "Download Invitation Card"}</span>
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
              <p className="detail-card-sub">Join us at any preferred time</p>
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
            <div className="signature-names signature-names-stacked">
              <div className="signature-names-row">
                <span className="sig-name">C. Thiruneelakandan</span>
                <span className="sig-bullet">·</span>
                <span className="sig-name">T. Selvanayaki</span>
              </div>
              <div className="signature-names-row">
                <span className="sig-name">T. Monika</span>
                <span className="sig-bullet">·</span>
                <span className="sig-name">T. Kiruthika</span>
                <span className="sig-bullet">·</span>
                <span className="sig-name family-baby-wrap">
                  <svg
                    className="single-paw-icon"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <ellipse cx="6.2" cy="9.5" rx="1.75" ry="2.2" transform="rotate(-14 6.2 9.5)" />
                    <ellipse cx="10.1" cy="6.6" rx="1.8" ry="2.3" transform="rotate(-4 10.1 6.6)" />
                    <ellipse cx="14.3" cy="6.6" rx="1.8" ry="2.3" transform="rotate(4 14.3 6.6)" />
                    <ellipse cx="18.1" cy="9.6" rx="1.75" ry="2.2" transform="rotate(14 18.1 9.6)" />
                    <path d="M12.1 11.4c-2.9 0-5.1 2.2-5.1 4.8 0 1.65 1.2 2.7 2.8 2.7.95 0 1.6-.4 2.3-.4s1.35.4 2.3.4c1.6 0 2.8-1.05 2.8-2.7 0-2.6-2.2-4.8-5.1-4.8Z" />
                  </svg>
                  <span>Baby</span>
                </span>
              </div>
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
    </main>
  );
}
