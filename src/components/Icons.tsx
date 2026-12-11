import type { SVGProps } from "react";

const base = (p: SVGProps<SVGSVGElement>) => ({
  width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, ...p,
});

export const IconNow = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9 2h6" /></svg>);
export const IconThreads = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M6 3h12v18l-6-4-6 4z" /></svg>);
export const IconProgress = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M4 19h16M7 15l4-4 3 3 5-6" /></svg>);
export const IconGear = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>);
export const IconPark = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>);
export const IconMic = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v4" /></svg>);
export const IconClose = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M18 6 6 18M6 6l12 12" /></svg>);
export const IconPlay = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="m7 4 13 8-13 8z" fill="currentColor" /></svg>);
export const IconShuffle = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg>);

/** The bookmark ribbon: Pickup's mark, coloured by how warm the thread is. */
export function Ribbon({ color = "var(--rib)", className = "", drop = false }: { color?: string; className?: string; drop?: boolean }) {
  return (
    <svg className={`ribbon ${drop ? "drop" : ""} ${className}`} viewBox="0 0 24 64" aria-hidden="true" preserveAspectRatio="none">
      <path d="M0 0h24v64l-12-12L0 64z" fill={color} />
      <path d="M0 0h6v58L0 64z" fill="rgba(0,0,0,.12)" />
    </svg>
  );
}

export function Logo() {
  return (
    <svg width="18" height="26" viewBox="0 0 18 26" aria-hidden="true">
      <path d="M0 0h18v26l-9-7-9 7z" fill="#ff6a52" />
    </svg>
  );
}
