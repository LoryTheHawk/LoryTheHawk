import { Composition } from "remotion";
import { RGE_DURATION, RgeSaasAd } from "./rge/RgeSaasAd";

export const MyComposition = () => {
  return (
    <Composition
      id="RgeSaasAd"
      component={RgeSaasAd}
      durationInFrames={RGE_DURATION}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
