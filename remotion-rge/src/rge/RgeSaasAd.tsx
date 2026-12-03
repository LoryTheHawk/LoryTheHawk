import React from "react";
import { AbsoluteFill, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { linearTiming, springTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { Backdrop } from "./ui";
import {
  BentoScene,
  CtaScene,
  HookScene,
  LocationScene,
  OutroScene,
  ProductScene,
} from "./scenes";

// Scene lengths (frames @30fps) and the 12-frame transitions between them.
// Total = 90+120+120+90+75+135 - 5*12 = 570 frames (19s).
export const RGE_DURATION = 570;

export const RgeSaasAd: React.FC = () => {
  const { fps } = useVideoConfig();
  const t = springTiming({ config: { damping: 200 }, durationInFrames: 12 });
  return (
    <AbsoluteFill>
      <Backdrop />
      <TransitionSeries>
        <TransitionSeries.Sequence name="Hook" durationInFrames={3 * fps}>
          <HookScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={t} />
        <TransitionSeries.Sequence name="Preventivo" durationInFrames={4 * fps}>
          <ProductScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={t} />
        <TransitionSeries.Sequence name="Perché noi" durationInFrames={4 * fps}>
          <BentoScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-bottom" })} timing={t} />
        <TransitionSeries.Sequence name="Click" durationInFrames={3 * fps}>
          <CtaScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={t} />
        <TransitionSeries.Sequence name="Agenzia" durationInFrames={2.5 * fps}>
          <LocationScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 12 })} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={4.5 * fps}>
          <OutroScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <Audio src={staticFile("music.wav")} />
    </AbsoluteFill>
  );
};
