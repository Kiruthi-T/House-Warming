"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Props = {
  onClose: () => void;
};

const TEMPLATE_SRC = "/invitation-template-clean.jpg";
const EVENT_TIME = "6:00 AM – 10:00 AM";
const VENUE = "Our New Home";

export default function InvitationModal({ onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const templateImageRef = useRef<HTMLImageElement | null>(null);

  const [name, setName] = useState("");
  const [blessing, setBlessing] = useState("");
  const [generated, setGenerated] = useState(false);
  const [error, setError] = useState("");

  const renderCanvas = useCallback(
    async (
      img: HTMLImageElement,
      guestName: string,
      guestBlessing: string,
    ) => {
      if (typeof document !== "undefined" && document.fonts?.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // Continue with fallback fonts if font loading fails
        }
      }

      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const width = img.naturalWidth || 1024;
      const height = img.naturalHeight || 1536;

      canvas.width = width;
      canvas.height = height;

      // Draw clean base template (exact house, lamp, kalash, Ganesha, leaves & colors)
      ctx.drawImage(img, 0, 0, width, height);

      const centerX = width / 2;

      // Top cordials
      ctx.textAlign = "center";
      ctx.fillStyle = "#2b4032";
      ctx.font = '600 20px "DM Sans", sans-serif';
      ctx.fillText("YOU ARE CORDIALLY INVITED TO OUR", centerX, 224);

      // "HOUSE"
      ctx.fillStyle = "#1d3326";
      ctx.font = '500 132px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("HOUSE", centerX, 360);

      // "Warming"
      ctx.fillStyle = "#b68936";
      ctx.font = '400 112px "Great Vibes", "Cormorant Garamond", cursive';
      ctx.fillText("Warming", centerX, 466);

      // "FUNCTION" with leaf flourishes
      ctx.fillStyle = "#1d3326";
      ctx.font = '600 40px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("F U N C T I O N", centerX, 536);

      // Subtle gold lotus ornament line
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

      // Invitation body copy (or personalized greeting when guest name is entered)
      const trimmedName = guestName.trim();
      ctx.fillStyle = "#2b4032";
      ctx.font = '500 23px "Cormorant Garamond", Georgia, serif';
      if (trimmedName) {
        ctx.fillText(
          `Dear ${trimmedName.slice(0, 42)}, with immense joy and gratitude to the Almighty,`,
          centerX,
          632,
        );
      } else {
        ctx.fillText(
          "With immense joy and gratitude to the Almighty,",
          centerX,
          632,
        );
      }
      ctx.fillText(
        "we are delighted to invite you and your family",
        centerX,
        664,
      );
      ctx.fillText("to grace the auspicious occasion of our", centerX, 696);

      // "HOUSE WARMING CEREMONY"
      ctx.fillStyle = "#1d3326";
      ctx.font = '700 28px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("HOUSE WARMING CEREMONY", centerX, 746);

      // Date & Time next to the calendar icon & vertical rule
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

      // Right-side blessing under the house-heart icon (custom or default)
      const blessingText =
        guestBlessing.trim() ||
        "May this home be filled with happiness, prosperity, good health and countless blessings.";

      const words = blessingText.split(/\s+/);
      const lines: string[] = [];
      let currentLine = "";
      ctx.font = '500 22px "Cormorant Garamond", Georgia, serif';

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width > 260 && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);

      const visibleLines = lines.slice(0, 4);
      const lineHeight = 29;
      const blessingStartY =
        1112 - ((visibleLines.length - 1) * lineHeight) / 2;

      ctx.fillStyle = "#1f3326";
      ctx.textAlign = "center";
      visibleLines.forEach((lineText, idx) => {
        ctx.fillText(lineText, 756, blessingStartY + idx * lineHeight);
      });

      // Bottom curved arch: closing line, "Warm Regards" & family names
      ctx.fillStyle = "#2b4032";
      ctx.font = '500 21px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(
        "We look forward to your presence",
        centerX - 10,
        1372,
      );
      ctx.fillText(
        "and blessings on this special occasion.",
        centerX - 10,
        1398,
      );

      ctx.fillStyle = "#b68936";
      ctx.font = '400 48px "Great Vibes", "Cormorant Garamond", cursive';
      ctx.fillText("Warm Regards", centerX - 10, 1456);

      ctx.fillStyle = "#1d3326";
      ctx.font = '600 20px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(
        "C. Thiruneelakandan & T. Selvanayaki  ·  T. Monika & T. Kiruthika",
        centerX - 10,
        1496,
      );

      setGenerated(true);
      setError("");
    },
    [],
  );

  const drawInvitation = useCallback(() => {
    if (templateImageRef.current) {
      void renderCanvas(templateImageRef.current, name, blessing);
      return;
    }

    const img = new Image();
    img.onload = () => {
      templateImageRef.current = img;
      void renderCanvas(img, name, blessing);
    };
    img.onerror = () => {
      setError("Unable to load the invitation template. Please try again.");
    };
    img.src = TEMPLATE_SRC;
  }, [blessing, name, renderCanvas]);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      templateImageRef.current = img;
      void renderCanvas(img, "", "");
    };
    img.onerror = () => {
      setError("Unable to load the invitation template.");
    };
    img.src = TEMPLATE_SRC;
  }, [renderCanvas]);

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
          Leave everything blank to keep the classic card.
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

        {error && (
          <p className="form-status form-status-error" role="alert">
            {error}
          </p>
        )}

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
