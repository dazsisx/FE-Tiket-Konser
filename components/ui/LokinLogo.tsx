import type { CSSProperties } from "react";

type Props = {
  className?: string;
  /** "light" = untuk latar gelap (mis. footer). */
  variant?: "dark" | "light";
  title?: string;
};

const PALETTE = {
  dark: { ink: "#0A3B2C", pin: "#0B6E4F", pinFg: "#FAF6EA", dot: "#E8B730", accent: "#0B6E4F" },
  light: { ink: "#FAF6EA", pin: "#FAF6EA", pinFg: "#0F3D38", dot: "#E8B730", accent: "#E8B730" },
} as const;

const d = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/**
 * Logo Lok-in (SVG inline). Saat di-hover (logo itu sendiri atau link/tombol
 * pembungkusnya) ikon pin melompat, lalu huruf Lok-in melompat berurutan.
 * Animasi ada di app/globals.css (.lokin-logo).
 */
export default function LokinLogo({ className, variant = "dark", title = "Lok-in" }: Props) {
  const c = PALETTE[variant];
  return (
    <svg
      className={`lokin-logo ${className ?? ""}`}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="14 18 352 98"
      role="img"
      aria-label={title}
      style={{ overflow: "visible" }}
    >
      <title>{title}</title>
      <g transform="translate(18 20) scale(0.78)">
        <g className="lk-pin">
          <path d="M50 118 L15.3 78.2 A46 46 0 1 1 84.7 78.2 Z" fill={c.pin} />
          <polygon points="36,24 48,24 48,56 68,56 68,68 36,68" fill={c.pinFg} />
          <circle cx="62" cy="35" r="6" fill={c.dot} />
        </g>
        <g transform="translate(122 18) scale(0.84)">
          <g fill="none" stroke={c.ink} strokeWidth="18">
            <path className="lk-ch" style={d(90)} d="M9 0 V91 H64" />
            <circle className="lk-ch" style={d(150)} cx="109" cy="69" r="22" />
            <g className="lk-ch" style={d(210)}>
              <path d="M163 0 V100" />
              <path d="M165 80 L212 46" />
              <path d="M182 66 L212 94" />
            </g>
            <path className="lk-ch" style={d(390)} d="M327 100 V69 A22 22 0 0 1 371 69 V100" />
            <rect className="lk-ch" style={d(330)} x="282" y="38" width="18" height="62" fill={c.ink} stroke="none" />
          </g>
          <polygon className="lk-ch" style={d(270)} points="240,58 268,58 258,76 230,76" fill={c.accent} />
          <rect className="lk-ch" style={d(330)} x="282" y="8" width="18" height="18" fill={c.accent} />
        </g>
      </g>
    </svg>
  );
}
