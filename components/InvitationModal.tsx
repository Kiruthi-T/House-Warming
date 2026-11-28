
"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  onClose: () => void;
};

const EVENT_DATE = "2026-12-13T09:00:00+05:30";
const EVENT_TIME = "9:00 AM";
const VENUE = "Our New Home";
const VENUE_ADDRESS = "";

export default function InvitationModal({ onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [name, setName] = useState("");
  const [blessing, setBlessing] = useState("");
  const [generated, setGenerated] = useState(false);
  const [error, setError] = useState("");

  function drawInvitation() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = 900;
    const height = 1200;

    canvas.width = width;
    canvas.height = height;

    // Warm paper background
    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, "#fff8e9");
    background.addColorStop(0.5, "#f8edda");
    background.addColorStop(1, "#fffaf0");

    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    // Green ornamental frame
    ctx.strokeStyle = "#174534";
    ctx.lineWidth = 5;
    ctx.strokeRect(38, 38, width - 76, height - 76);

    ctx.strokeStyle = "#c59a53";
    ctx.lineWidth = 2;
    ctx.strokeRect(53, 53, width - 106, height - 106);

    // Decorative arch
    ctx.beginPath();
    ctx.moveTo(190, 410);
    ctx.lineTo(190, 270);
    ctx.arc(width / 2, 270, 260, Math.PI, 0);
    ctx.lineTo(710, 410);
    ctx.strokeStyle = "#c59a53";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(215, 410);
    ctx.lineTo(215, 278);
    ctx.arc(width / 2, 278, 235, Math.PI, 0);
    ctx.lineTo(685, 410);
    ctx.strokeStyle = "#dfc28a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Small decorative elements
    ctx.textAlign = "center";
    ctx.fillStyle = "#b58a47";
    ctx.font = "32px Georgia";
    ctx.fillText("✦  ❋  ✦", width / 2, 115);

    ctx.fillStyle = "#174534";
    ctx.font = "bold 23px Georgia";
    ctx.fillText("WITH JOY IN OUR HEARTS", width / 2, 180);

    ctx.font = "100px Georgia";
    ctx.fillText("🪔", width / 2, 335);

    ctx.fillStyle = "#9b763d";
    ctx.font = "italic 27px Georgia";
    ctx.fillText("A special invitation", width / 2, 455);

    ctx.fillStyle = "#174534";
    ctx.font = "58px Georgia";
    ctx.fillText("A New Home,", width / 2, 535);

    ctx.fillStyle = "#9b763d";
    ctx.font = "italic 62px Georgia";
    ctx.fillText("A New Beginning", width / 2, 605);

    // Family Invitation Heading
    ctx.fillStyle = "#9b763d";
    ctx.font = "italic 19px Georgia";
    ctx.fillText("✦ With the love and blessings of our family ✦", width / 2, 660);

    ctx.fillStyle = "#174534";
    ctx.font = "bold 24px Georgia";
    ctx.fillText("C. Thiruneelakandan & T. Selvanayaki", width / 2, 695);

    ctx.fillStyle = "#9b763d";
    ctx.font = "italic 17px Georgia";
    ctx.fillText("together with", width / 2, 725);

    ctx.fillStyle = "#174534";
    ctx.font = "bold 21px Georgia";
    ctx.fillText("T. Monika & T. Kiruthika", width / 2, 755);

    // Event details divider
    ctx.strokeStyle = "#d9bd84";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(180, 785);
    ctx.lineTo(720, 785);
    ctx.stroke();

    const eventDate = new Date(EVENT_DATE).toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });

    ctx.fillStyle = "#174534";
    ctx.font = "bold 26px Georgia";
    ctx.fillText(eventDate, width / 2, 825);

    ctx.fillStyle = "#6f6b5e";
    ctx.font = "22px Georgia";
    ctx.fillText(`${EVENT_TIME}  ·  ${VENUE}`, width / 2, 865);

    let nextY = 915;

    if (name.trim()) {
      ctx.fillStyle = "#9b763d";
      ctx.font = "italic 21px Georgia";
      ctx.fillText("With love for", width / 2, nextY);
      nextY += 34;

      ctx.fillStyle = "#174534";
      ctx.font = "bold 28px Georgia";
      ctx.fillText(name.trim().slice(0, 60), width / 2, nextY);
      nextY += 44;
    }

    if (blessing.trim()) {
      const words = blessing.trim().split(/\s+/);
      const lines: string[] = [];
      let line = "";

      for (const word of words) {
        const testLine = line ? `${line} ${word}` : word;

        ctx.font = "italic 19px Georgia";

        if (ctx.measureText(testLine).width > 620 && line) {
          lines.push(line);
          line = word;
        } else {
          line = testLine;
        }
      }

      if (line) lines.push(line);

      ctx.fillStyle = "#6f6b5e";
      ctx.font = "italic 18px Georgia";

      lines.slice(0, 3).forEach((text, index) => {
        ctx.fillText(text, width / 2, nextY + index * 26);
      });
    }

    ctx.fillStyle = "#9b763d";
    ctx.font = "24px Georgia";
    ctx.fillText("✦  We look forward to welcoming you  ✦", width / 2, 1115);

    setGenerated(true);
    setError("");
  }

  useEffect(() => {
    drawInvitation();
    // Draw the initial invitation when the modal opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function downloadInvitation() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const link = document.createElement("a");
      link.download = "housewarming-invitation.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      setError("Unable to download the invitation. Please try again.");
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invitation-title"
      >
        <button
          type="button"
          className="modal-close"
          aria-label="Close invitation"
          onClick={onClose}
        >
          ×
        </button>

        <p className="section-kicker">✦ Made with love ✦</p>
        <h2 id="invitation-title">Your invitation</h2>
        <p>
          Add your name or a little blessing to personalize your invitation.
          Leave everything blank to keep it simple.
        </p>

        <label className="form-field">
          <span>Your name (optional)</span>
          <input
            value={name}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
          />
        </label>

        <label className="form-field">
          <span>A blessing (optional)</span>
          <textarea
            value={blessing}
            maxLength={180}
            onChange={(event) => setBlessing(event.target.value)}
            placeholder="May your home be filled with happiness..."
          />
        </label>

        <button
          type="button"
          className="btn-outline"
          onClick={drawInvitation}
        >
          Preview my invitation
        </button>

        <canvas
          ref={canvasRef}
          className="invitation-preview"
          aria-label="Personalized housewarming invitation preview"
        />

        {error && <p className="form-status" role="alert">{error}</p>}

        <div className="modal-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={downloadInvitation}
            disabled={!generated}
          >
            ↓ Download PNG
          </button>

          <button
            type="button"
            className="btn-outline"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </section>
    </div>
  );
}
