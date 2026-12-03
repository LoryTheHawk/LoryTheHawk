import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  Check,
  clamp,
  Cursor,
  FONT,
  Icon,
  INK,
  MUTED,
  Pill,
  RED,
  RED_2,
  SAFE_TOP,
  Title,
  useSpringIn,
} from "./ui";

const card: React.CSSProperties = {
  background: "#fff",
  borderRadius: 44,
  border: "1.5px solid rgba(17,17,17,0.07)",
  boxShadow: "0 40px 80px rgba(17,17,17,0.14)",
  fontFamily: FONT,
  color: INK,
};

/* ------------------------------------------------------------------ */
/* 1. HOOK — "Assicurazione complicata?" → "semplice."                 */
/* ------------------------------------------------------------------ */
export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const l1 = "Assicurazione";
  const l2 = "complicata?";
  const n1 = Math.floor(interpolate(frame, [4, 20], [0, l1.length], clamp));
  const n2 = Math.floor(interpolate(frame, [20, 32], [0, l2.length], clamp));
  const strike = interpolate(frame, [38, 46], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.65, 0, 0.35, 1),
  });
  const swap = spring({ frame: frame - 48, fps, config: { damping: 14 } });
  const marker = interpolate(frame, [54, 64], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const badge = useSpringIn(2);
  const caretOn = Math.floor(frame / 8) % 2 === 0;
  const text: React.CSSProperties = {
    fontFamily: FONT,
    fontWeight: 800,
    fontSize: 128,
    letterSpacing: -5,
    lineHeight: 1,
    color: INK,
    whiteSpace: "nowrap",
  };
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: SAFE_TOP + 20,
          left: 0,
          right: 0,
          textAlign: "center",
          opacity: badge,
          translate: `0px ${interpolate(badge, [0, 1], [-40, 0])}px`,
        }}
      >
        <Pill>
          <Img
            src={staticFile("logo.png")}
            style={{ width: 52, height: 52, borderRadius: 12 }}
          />
          R.G.E. Assicurazioni ·{" "}
          <span style={{ color: RED }}>Angri</span>
        </Pill>
      </div>
      <div
        style={{
          position: "absolute",
          top: 600,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 26,
        }}
      >
        <div style={text}>
          {l1.slice(0, n1)}
          {n1 < l1.length && caretOn ? (
            <span style={{ color: RED }}>|</span>
          ) : null}
        </div>
        <div style={{ position: "relative", height: 140, width: 1000 }}>
          {/* "complicata?" gets struck through and pushed away */}
          <div
            style={{
              ...text,
              position: "absolute",
              left: 0,
              right: 0,
              textAlign: "center",
              color: interpolate(strike, [0, 1], [0, 1]) > 0.5 ? "#9b9b9b" : INK,
              opacity: 1 - swap,
              translate: `0px ${-swap * 90}px`,
            }}
          >
            <span style={{ position: "relative" }}>
              {l2.slice(0, n2)}
              {n1 >= l1.length && n2 < l2.length && caretOn ? (
                <span style={{ color: RED }}>|</span>
              ) : null}
              <span
                style={{
                  position: "absolute",
                  left: -8,
                  top: "52%",
                  height: 12,
                  borderRadius: 6,
                  background: RED,
                  width: `calc(${strike * 100}% + 16px)`,
                  opacity: strike > 0 ? 1 : 0,
                }}
              />
            </span>
          </div>
          {/* "semplice." */}
          <div
            style={{
              ...text,
              position: "absolute",
              left: 0,
              right: 0,
              textAlign: "center",
              color: "#fff",
              opacity: swap,
              translate: `0px ${(1 - swap) * 90}px`,
            }}
          >
            <span style={{ position: "relative", padding: "0 26px" }}>
              <span
                style={{
                  position: "absolute",
                  inset: "-10px 0",
                  borderRadius: 28,
                  background: `linear-gradient(135deg, ${RED_2}, ${RED})`,
                  scale: `${marker} 1`,
                  transformOrigin: "left center",
                  zIndex: 0,
                  boxShadow: "0 20px 40px rgba(170,23,23,0.35)",
                }}
              />
              <span style={{ position: "relative" }}>semplice.</span>
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 2. PRODUCT — quote builder card with cursor selecting coverages     */
/* ------------------------------------------------------------------ */
const CARD_X = 90;
const CARD_Y = 560;
const CARD_W = 900;
const CHIP_W = 390;
const CHIP_H = 120;
const CHIP_TOP = 210; // inside card
const chipCenter = (i: number) => [
  CARD_X + 48 + (i % 2) * (CHIP_W + 24) + CHIP_W / 2,
  CARD_Y + CHIP_TOP + Math.floor(i / 2) * (CHIP_H + 24) + CHIP_H / 2,
];
const CHIPS = [
  { icon: "car", label: "Auto e Moto" },
  { icon: "home", label: "Casa" },
  { icon: "med", label: "Salute" },
  { icon: "biz", label: "Aziende" },
] as const;
const CLICKS = [34, 50, 66]; // Auto, Casa, Salute

export const ProductScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 4, fps, config: { damping: 18 } });
  const selected = CLICKS.filter((c) => frame >= c).length;
  const progress = spring({
    frame: frame - (CLICKS[selected - 1] ?? 9999),
    fps,
    config: { damping: 200 },
  });
  const barW = ((Math.max(0, selected - 1) + (selected ? progress : 0)) / 3) * 100;

  // cursor path: off-screen → chip 0 → chip 1 → chip 2 → button
  const pts = [
    [1100, 1500],
    chipCenter(0),
    chipCenter(1),
    chipCenter(2),
    [CARD_X + CARD_W / 2 + 60, CARD_Y + 600],
  ];
  const times = [16, 32, 48, 64, 92];
  let cx = pts[0][0];
  let cy = pts[0][1];
  for (let i = 0; i < times.length - 1; i++) {
    if (frame >= times[i]) {
      const k = interpolate(frame, [times[i], times[i + 1] - 4], [0, 1], {
        ...clamp,
        easing: Easing.bezier(0.65, 0, 0.35, 1),
      });
      cx = interpolate(k, [0, 1], [pts[i][0], pts[i + 1][0]]);
      cy = interpolate(k, [0, 1], [pts[i][1], pts[i + 1][1]]);
    }
  }
  const press = Math.max(
    0,
    ...CLICKS.map((c) => 1 - Math.abs(frame - c) / 3),
  );
  const done = spring({ frame: frame - 74, fps, config: { damping: 15 } });

  return (
    <AbsoluteFill>
      <Title delay={0}>
        Il tuo preventivo,
        <br />
        <span style={{ color: RED }}>in pochi clic.</span>
      </Title>

      {/* floating company chips */}
      <div
        style={{
          position: "absolute",
          left: 70,
          top: 500 + Math.sin(frame / 12) * 8,
          opacity: useSpringIn(20),
          zIndex: 5,
          rotate: "-4deg",
        }}
      >
        <Pill>🛡️ Allianz</Pill>
      </div>
      <div
        style={{
          position: "absolute",
          right: 70,
          top: 1190 + Math.cos(frame / 12) * 8,
          opacity: useSpringIn(26),
          zIndex: 5,
          rotate: "4deg",
        }}
      >
        <Pill>🛡️ Nobis</Pill>
      </div>

      <div
        style={{
          ...card,
          position: "absolute",
          left: CARD_X,
          top: CARD_Y,
          width: CARD_W,
          height: 680,
          padding: 48,
          opacity: enter,
          translate: `0px ${interpolate(enter, [0, 1], [260, 0])}px`,
          transform: `perspective(1600px) rotateX(${interpolate(enter, [0, 1], [22, 0])}deg)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Img
            src={staticFile("logo.png")}
            style={{ width: 64, height: 64, borderRadius: 14 }}
          />
          <div>
            <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: -1 }}>
              Nuovo preventivo
            </div>
            <div style={{ fontSize: 26, color: MUTED, fontWeight: 600 }}>
              Gratuito · ti richiama un agente
            </div>
          </div>
        </div>
        {/* progress */}
        <div
          style={{
            marginTop: 30,
            height: 14,
            borderRadius: 7,
            background: "#F0E9E9",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${barW}%`,
              borderRadius: 7,
              background: `linear-gradient(90deg, ${RED_2}, ${RED})`,
            }}
          />
        </div>
        {CHIPS.map((c, i) => {
          const at = CLICKS[i];
          const on = at !== undefined && frame >= at;
          const pop = at === undefined ? 0 : Math.max(0, 1 - Math.abs(frame - at - 2) / 5);
          const inS = spring({ frame: frame - 10 - i * 4, fps, config: { damping: 16 } });
          return (
            <div
              key={c.label}
              style={{
                position: "absolute",
                left: 48 + (i % 2) * (CHIP_W + 24),
                top: CHIP_TOP + Math.floor(i / 2) * (CHIP_H + 24),
                width: CHIP_W,
                height: CHIP_H,
                borderRadius: 30,
                display: "flex",
                alignItems: "center",
                gap: 20,
                padding: "0 28px",
                fontSize: 34,
                fontWeight: 700,
                background: on ? `linear-gradient(135deg, ${RED_2}, ${RED})` : "#FBF8F8",
                color: on ? "#fff" : INK,
                border: on ? "none" : "2px solid #EEE6E6",
                boxShadow: on ? "0 16px 30px rgba(170,23,23,0.35)" : "none",
                scale: String(inS * (1 - pop * 0.06)),
              }}
            >
              <Icon name={c.icon} size={52} color={on ? "#fff" : RED} />
              <span style={{ flex: 1 }}>{c.label}</span>
              {on ? <Check size={42} bg="rgba(255,255,255,0.25)" /> : null}
            </div>
          );
        })}
        {/* summary + continue */}
        <div
          style={{
            position: "absolute",
            left: 48,
            right: 48,
            bottom: 48,
            display: "flex",
            alignItems: "center",
            gap: 16,
            opacity: done,
            translate: `0px ${interpolate(done, [0, 1], [30, 0])}px`,
          }}
        >
          <Check size={48} />
          <div style={{ fontSize: 32, fontWeight: 700, flex: 1 }}>
            3 coperture selezionate
          </div>
          <div
            style={{
              background: INK,
              color: "#fff",
              fontSize: 30,
              fontWeight: 800,
              borderRadius: 999,
              padding: "20px 34px",
              scale: String(1 + 0.04 * Math.sin(frame / 3) * done),
            }}
          >
            Continua →
          </div>
        </div>
      </div>
      <Cursor x={cx} y={cy} press={press} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 3. BENTO — why choose R.G.E.                                        */
/* ------------------------------------------------------------------ */
const Bento: React.FC<{
  delay: number;
  style: React.CSSProperties;
  children: React.ReactNode;
  dark?: boolean;
}> = ({ delay, style, children, dark }) => {
  const s = useSpringIn(delay, 16);
  return (
    <div
      style={{
        ...card,
        position: "absolute",
        padding: 40,
        overflow: "hidden",
        background: dark ? `linear-gradient(140deg, ${RED_2}, ${RED} 60%, #7A0E0E)` : "#fff",
        color: dark ? "#fff" : INK,
        opacity: s,
        scale: String(interpolate(s, [0, 1], [0.85, 1])),
        translate: `0px ${interpolate(s, [0, 1], [80, 0])}px`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const BentoScene: React.FC = () => {
  const frame = useCurrentFrame();
  const years = Math.round(
    interpolate(frame, [14, 50], [0, 35], {
      ...clamp,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    }),
  );
  const hl = interpolate(frame, [62, 84], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.65, 0, 0.35, 1),
  });
  const G = 24;
  const L = 80;
  const W = 920;
  const half = (W - G) / 2;
  return (
    <AbsoluteFill>
      <Title delay={0}>
        Perché <span style={{ color: RED }}>R.G.E.</span>
      </Title>
      <Bento delay={8} dark style={{ left: L, top: 440, width: W, height: 250 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <div style={{ fontSize: 170, fontWeight: 800, letterSpacing: -8, lineHeight: 0.9 }}>
            {years}+
          </div>
          <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.15 }}>
            anni di esperienza
            <div style={{ fontSize: 30, fontWeight: 600, opacity: 0.85, marginTop: 6 }}>
              ad Angri, dal 1989
            </div>
          </div>
        </div>
      </Bento>
      <Bento delay={16} style={{ left: L, top: 440 + 250 + G, width: half, height: 300 }}>
        <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -4, color: RED, lineHeight: 1 }}>2</div>
        <div style={{ fontSize: 36, fontWeight: 800, marginTop: 4 }}>compagnie</div>
        <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
          {["Allianz", "Nobis"].map((n) => (
            <div
              key={n}
              style={{
                fontSize: 24,
                fontWeight: 700,
                borderRadius: 999,
                padding: "8px 18px",
                background: "#FBF1F1",
                color: RED,
              }}
            >
              {n}
            </div>
          ))}
        </div>
      </Bento>
      <Bento
        delay={22}
        style={{ left: L + half + G, top: 440 + 250 + G, width: half, height: 300 }}
      >
        <Icon name="hand" size={92} />
        <div style={{ fontSize: 36, fontWeight: 800, marginTop: 16, lineHeight: 1.1 }}>
          Sinistri
        </div>
        <div style={{ fontSize: 28, fontWeight: 600, color: MUTED, marginTop: 6, lineHeight: 1.2 }}>
          ti seguiamo noi, di persona
        </div>
      </Bento>
      <Bento
        delay={28}
        style={{ left: L, top: 440 + 250 + 300 + 2 * G, width: W, height: 230 }}
      >
        <div style={{ display: "flex", gap: 30, alignItems: "center" }}>
          <Icon name="doc" size={96} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: -1 }}>
              Contratti spiegati{" "}
              <span style={{ position: "relative" }}>
                <span
                  style={{
                    position: "absolute",
                    left: -6,
                    right: -6,
                    bottom: 2,
                    height: 22,
                    background: "#FFD23F",
                    borderRadius: 6,
                    scale: `${hl} 1`,
                    transformOrigin: "left center",
                  }}
                />
                <span style={{ position: "relative" }}>in italiano</span>
              </span>
            </div>
            <div style={{ fontSize: 28, color: MUTED, fontWeight: 600, marginTop: 8 }}>
              Prima di firmare, senza sorprese
            </div>
          </div>
        </div>
      </Bento>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 4. CTA — the one-click moment                                        */
/* ------------------------------------------------------------------ */
export const CtaScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const CLICK = 40;
  const BX = 540;
  const BY = 820;
  const btn = spring({ frame: frame - 2, fps, config: { damping: 14 } });
  const k = interpolate(frame, [8, 34], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.65, 0, 0.35, 1),
  });
  const cx = interpolate(k, [0, 1], [1050, BX + 140]);
  const cy = interpolate(k, [0, 1], [1450, BY + 30]) - Math.sin(k * Math.PI) * 80;
  const press = Math.max(0, 1 - Math.abs(frame - CLICK) / 3);
  const hover = interpolate(frame, [28, 36], [0, 1], clamp);
  const ripple = interpolate(frame, [CLICK, CLICK + 18], [0, 1], clamp);
  const toast = spring({ frame: frame - CLICK - 6, fps, config: { damping: 15 } });
  const sub = useSpringIn(10);
  return (
    <AbsoluteFill>
      <Title delay={0} top={560} size={96}>
        Basta <span style={{ color: RED }}>un clic.</span>
      </Title>
      {/* toast */}
      <div
        style={{
          ...card,
          position: "absolute",
          left: 90,
          right: 90,
          top: SAFE_TOP + 30,
          borderRadius: 36,
          padding: "30px 36px",
          display: "flex",
          alignItems: "center",
          gap: 26,
          opacity: toast,
          translate: `0px ${interpolate(toast, [0, 1], [-200, 0])}px`,
          zIndex: 10,
        }}
      >
        <Check size={78} />
        <div>
          <div style={{ fontSize: 42, fontWeight: 800, letterSpacing: -1 }}>
            Richiesta inviata
          </div>
          <div style={{ fontSize: 30, color: MUTED, fontWeight: 600 }}>
            Un agente ti richiama a breve
          </div>
        </div>
      </div>

      {/* burst */}
      {new Array(18).fill(0).map((_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const d = interpolate(frame, [CLICK, CLICK + 22], [0, 1], {
          ...clamp,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: BX + Math.cos(a) * (220 + 260 * d) * 1.6 - 9,
              top: BY + Math.sin(a) * (120 + 220 * d) - 9,
              width: 18,
              height: 18,
              borderRadius: i % 3 === 0 ? 4 : "50%",
              background: i % 2 ? RED : "#FFD23F",
              opacity: frame >= CLICK ? 1 - d : 0,
              rotate: `${d * 180}deg`,
            }}
          />
        );
      })}

      {/* button */}
      <div
        style={{
          position: "absolute",
          left: BX - 450,
          top: BY - 95,
          width: 900,
          height: 190,
          borderRadius: 95,
          background: `linear-gradient(135deg, ${RED_2}, ${RED})`,
          color: "#fff",
          fontFamily: FONT,
          fontSize: 56,
          fontWeight: 800,
          letterSpacing: -1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          boxShadow: `0 ${30 + hover * 20}px ${60 + hover * 30}px rgba(170,23,23,${0.35 + hover * 0.2})`,
          scale: String(btn * (1 + hover * 0.04 - press * 0.06)),
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 1400 * ripple,
            height: 1400 * ripple,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.35)",
            left: 590 - 700 * ripple,
            top: 125 - 700 * ripple,
            opacity: ripple > 0 && ripple < 1 ? 1 - ripple : 0,
          }}
        />
        <span style={{ position: "relative" }}>Richiedi preventivo →</span>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: BY + 150,
          textAlign: "center",
          fontFamily: FONT,
          fontSize: 44,
          fontWeight: 700,
          color: MUTED,
          opacity: sub,
        }}
      >
        Gratuito e <span style={{ color: INK }}>senza impegno</span>
      </div>
      <Cursor x={cx} y={cy} press={press} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 5. LOCATION — mini map card                                          */
/* ------------------------------------------------------------------ */
export const LocationScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 4, fps, config: { damping: 16 } });
  const route = interpolate(frame, [14, 40], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.65, 0, 0.35, 1),
  });
  const pin = spring({ frame: frame - 38, fps, config: { damping: 9 } });
  const ring = ((frame - 44) % 30) / 30;
  const routeLen = 1500;
  const PX = 560;
  const PY = 300;
  return (
    <AbsoluteFill>
      <Title delay={0}>
        Oppure passa
        <br />
        <span style={{ color: RED }}>in agenzia</span>
      </Title>
      <div
        style={{
          ...card,
          position: "absolute",
          left: 80,
          top: 560,
          width: 920,
          height: 680,
          overflow: "hidden",
          opacity: enter,
          translate: `0px ${interpolate(enter, [0, 1], [200, 0])}px`,
        }}
      >
        <svg width={920} height={500} viewBox="0 0 920 500" style={{ display: "block" }}>
          <rect width={920} height={500} fill="#F3EEE7" />
          {new Array(7).fill(0).map((_, i) => (
            <rect key={`v${i}`} x={i * 150 - 20} y={0} width={18} height={500} fill="#fff" />
          ))}
          {new Array(5).fill(0).map((_, i) => (
            <rect key={`h${i}`} x={0} y={i * 120 - 10} width={920} height={18} fill="#fff" />
          ))}
          <rect x={155} y={135} width={115} height={85} rx={10} fill="#CFE5C3" />
          <rect x={605} y={375} width={115} height={85} rx={10} fill="#CFE5C3" />
          {/* Corso Italia */}
          <line x1={-20} y1={400} x2={940} y2={220} stroke="#F3C7C7" strokeWidth={40} />
          <line x1={-20} y1={400} x2={940} y2={220} stroke="#fff" strokeWidth={30} />
          <text x={640} y={238} fontFamily="Inter" fontSize={22} fontWeight={700} fill="#9A8F84" transform="rotate(-10.6 640 238)" letterSpacing={3}>
            CORSO ITALIA
          </text>
          <path
            d={`M130 520 L130 ${400 - (130 + 20) * 0.1875} L${PX} ${400 - (PX + 20) * 0.1875}`}
            fill="none"
            stroke={RED_2}
            strokeWidth={12}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={routeLen}
            strokeDashoffset={routeLen * (1 - route)}
          />
          <ellipse
            cx={PX}
            cy={PY}
            rx={30 + ring * 90}
            ry={12 + ring * 36}
            fill="none"
            stroke={RED_2}
            strokeWidth={4}
            opacity={frame > 44 ? 1 - ring : 0}
          />
        </svg>
        {/* pin */}
        <div
          style={{
            position: "absolute",
            left: PX - 48,
            top: PY - 124 - (1 - pin) * 300,
            width: 96,
            height: 124,
            opacity: frame >= 38 ? 1 : 0,
            filter: "drop-shadow(0 12px 12px rgba(0,0,0,0.3))",
          }}
        >
          <svg viewBox="0 0 84 108" width={96} height={124}>
            <path
              d="M42 106C42 106 4 64 4 40a38 38 0 0 1 76 0c0 24-38 66-38 66z"
              fill={RED}
              stroke="#fff"
              strokeWidth={3}
            />
            <circle cx={42} cy={40} r={28} fill="#fff" />
          </svg>
          <Img
            src={staticFile("logo.png")}
            style={{ position: "absolute", left: 21, top: 19, width: 54, height: 54, borderRadius: 27 }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 22, padding: "36px 40px" }}>
          <Img src={staticFile("logo.png")} style={{ width: 96, height: 96, borderRadius: 20, border: "1.5px solid #eee" }} />
          <div>
            <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: -1 }}>R.G.E. Associated</div>
            <div style={{ fontSize: 32, fontWeight: 600, color: MUTED }}>Corso Italia 117, Angri (SA)</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* 6. OUTRO — CTA towards Meta's button + IVASS disclaimer             */
/* ------------------------------------------------------------------ */
export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame: frame - 2, fps, config: { damping: 12 } });
  const head = useSpringIn(10, 14);
  const l1 = useSpringIn(18);
  const l2 = useSpringIn(24);
  const cta = spring({ frame: frame - 30, fps, config: { damping: 12 } });
  const disc = useSpringIn(38);
  const shine = interpolate(frame, [20, 40], [-150, 460], clamp);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: INK, textAlign: "center" }}>
      <div
        style={{
          position: "absolute",
          left: 540 - 150,
          top: SAFE_TOP + 10,
          width: 300,
          height: 300,
          scale: String(logo),
          overflow: "hidden",
          borderRadius: 8,
          filter: "drop-shadow(0 24px 30px rgba(0,0,0,0.18))",
        }}
      >
        <Img src={staticFile("logo.png")} style={{ width: 300, height: 300 }} />
        <div
          style={{
            position: "absolute",
            top: -60,
            left: shine,
            width: 80,
            height: 420,
            rotate: "20deg",
            background:
              "linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent)",
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          top: 610,
          fontSize: 100,
          fontWeight: 800,
          letterSpacing: -4,
          lineHeight: 1,
          scale: String(head),
        }}
      >
        Preventivo <span style={{ color: RED }}>gratuito</span>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 740, fontSize: 36, fontWeight: 700, color: MUTED, opacity: l1 }}>
        Agenti Allianz &amp; Nobis · ad Angri dal 1989
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 800, fontSize: 40, fontWeight: 800, opacity: l2 }}>
        📞 081 513 2871 · rgeassociated.it
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 900 }}>
        <div
          style={{
            display: "inline-block",
            background: `linear-gradient(135deg, ${RED_2}, ${RED})`,
            color: "#fff",
            fontSize: 44,
            fontWeight: 800,
            borderRadius: 999,
            padding: "26px 48px",
            boxShadow: "0 20px 40px rgba(170,23,23,0.35)",
            scale: String(cta * (1 + 0.03 * Math.sin(frame / 3) * (frame > 40 ? 1 : 0))),
          }}
        >
          Tocca «Richiedi preventivo»
        </div>
        <svg
          viewBox="0 0 24 24"
          width={80}
          height={80}
          style={{
            display: "block",
            margin: "10px auto 0",
            opacity: cta,
            translate: `0px ${Math.abs(Math.sin(frame / 5)) * 22}px`,
          }}
        >
          <path d="M12 3v15M5 12l7 7 7-7" fill="none" stroke={RED} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div
        style={{
          position: "absolute",
          left: 70,
          right: 70,
          top: 1118,
          fontSize: 17.5,
          lineHeight: 1.38,
          color: "#6E6E6E",
          fontWeight: 500,
          opacity: disc,
        }}
      >
        Messaggio pubblicitario con finalità promozionale. Prima della sottoscrizione leggere il Set
        Informativo disponibile in agenzia e sui siti internet delle Compagnie. Informazioni su
        prodotti, condizioni e costi presso l&apos;agenzia. R.G.E. Associated S.n.c. – Agenzia Generale
        Allianz S.p.A. e Nobis Assicurazioni S.p.A. – Iscritta al RUI Sez. A n. A000244712 – Soggetta
        al controllo IVASS – Corso Italia 117, 84012 Angri (SA) – P.IVA 04544030655
      </div>
    </AbsoluteFill>
  );
};
