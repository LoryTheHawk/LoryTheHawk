import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const RED = "#AA1717";
export const RED_2 = "#E03131";
export const INK = "#111111";
export const MUTED = "#6B6B6B";
export const FONT = "Inter, sans-serif";

// Meta Reels safe area for 1080x1920: keep key content between y=270 and y=1250.
export const SAFE_TOP = 270;
export const SAFE_BOTTOM = 1250;

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

export const useSpringIn = (delay: number, damping = 200) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping } });
};

/** Light SaaS backdrop: off-white, dot grid and two slowly drifting brand-colour glows. */
export const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#F7F4F4", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          backgroundImage:
            "radial-gradient(rgba(170,23,23,0.13) 2px, transparent 2px)",
          backgroundSize: "44px 44px",
          translate: `0px ${-(frame * 0.6) % 44}px`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          borderRadius: "50%",
          background: "radial-gradient(rgba(224,49,49,0.30), rgba(224,49,49,0))",
          left: -300 + Math.sin(frame / 60) * 80,
          top: 100 + Math.cos(frame / 70) * 60,
          filter: "blur(40px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 1000,
          height: 1000,
          borderRadius: "50%",
          background: "radial-gradient(rgba(170,23,23,0.22), rgba(170,23,23,0))",
          right: -420 + Math.cos(frame / 55) * 80,
          top: 900 + Math.sin(frame / 65) * 80,
          filter: "blur(50px)",
        }}
      />
    </AbsoluteFill>
  );
};

export const Pill: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ children, style }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 14,
      background: "rgba(255,255,255,0.92)",
      border: "1.5px solid rgba(17,17,17,0.08)",
      borderRadius: 999,
      padding: "14px 28px",
      fontFamily: FONT,
      fontSize: 30,
      fontWeight: 700,
      color: INK,
      boxShadow: "0 14px 30px rgba(17,17,17,0.10)",
      ...style,
    }}
  >
    {children}
  </div>
);

export const Title: React.FC<{
  children: React.ReactNode;
  delay?: number;
  top?: number;
  size?: number;
}> = ({ children, delay = 0, top = SAFE_TOP + 20, size = 92 }) => {
  const s = useSpringIn(delay);
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        top,
        textAlign: "center",
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.02,
        letterSpacing: -3,
        color: INK,
        opacity: s,
        translate: `0px ${interpolate(s, [0, 1], [50, 0])}px`,
      }}
    >
      {children}
    </div>
  );
};

export const Cursor: React.FC<{ x: number; y: number; press?: number }> = ({
  x,
  y,
  press = 0,
}) => (
  <svg
    viewBox="0 0 24 24"
    width={84}
    height={84}
    style={{
      position: "absolute",
      left: x - 12,
      top: y - 8,
      scale: String(1 - press * 0.2),
      filter: "drop-shadow(0 8px 10px rgba(0,0,0,0.35))",
      zIndex: 50,
    }}
  >
    <path
      d="M3 2l7.5 19 2.6-7.6L21 10.8z"
      fill="#111"
      stroke="#fff"
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  </svg>
);

const S = {
  fill: "none",
  strokeWidth: 3.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const Icon: React.FC<{
  name: "car" | "home" | "med" | "biz" | "heart" | "doc" | "hand";
  size?: number;
  color?: string;
}> = ({ name, size = 56, color = RED }) => {
  const p = { ...S, stroke: color };
  return (
    <svg viewBox="0 0 64 64" width={size} height={size}>
      {name === "car" && (
        <g {...p}>
          <path d="M10 38l5-13a6 6 0 0 1 5.6-4h22.8a6 6 0 0 1 5.6 4l5 13" />
          <rect x="6" y="36" width="52" height="14" rx="4" />
          <circle cx="18" cy="50" r="5" />
          <circle cx="46" cy="50" r="5" />
        </g>
      )}
      {name === "home" && (
        <g {...p}>
          <path d="M8 30L32 10l24 20" />
          <path d="M14 26v28h36V26" />
          <path d="M27 54V40h10v14" />
        </g>
      )}
      {name === "med" && (
        <g {...p}>
          <rect x="8" y="8" width="48" height="48" rx="12" />
          <path d="M32 20v24M20 32h24" />
        </g>
      )}
      {name === "biz" && (
        <g {...p}>
          <rect x="8" y="20" width="48" height="34" rx="5" />
          <path d="M24 20v-6a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6M8 34h48" />
        </g>
      )}
      {name === "heart" && (
        <g {...p}>
          <path d="M32 54S8 40 8 24a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 16-24 30-24 30z" />
        </g>
      )}
      {name === "doc" && (
        <g {...p}>
          <path d="M16 6h22l12 12v40H16z" />
          <path d="M38 6v12h12M24 32h18M24 40h18M24 48h10" />
        </g>
      )}
      {name === "hand" && (
        <g {...p}>
          <path d="M32 8L52 15v14c0 13-8 21-20 27C20 50 12 42 12 29V15z" />
          <path d="M23 31l7 7 12-13" />
        </g>
      )}
    </svg>
  );
};

export const Check: React.FC<{ size?: number; bg?: string }> = ({
  size = 44,
  bg = "#1F9D55",
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      background: bg,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flex: "none",
    }}
  >
    <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6}>
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        fill="none"
        stroke="#fff"
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </div>
);
