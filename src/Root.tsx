import React from "react";
import { Composition } from "remotion";
import { ShortComposition, ShortProps } from "./ShortComposition";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="CurioShort"
      component={ShortComposition}
      durationInFrames={1500}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{
        quadroEditorial: "CurioBot",
        audioFile: "narration.wav",
        legendas: [],
        cenas: { background_clips: [], overlays: [] },
      }}
      calculateMetadata={({ props }: { props: ShortProps }) => {
        const fimUltimaLegenda =
          props.legendas && props.legendas.length > 0
            ? Math.max(...props.legendas.map((l) => l.fim))
            : 45;
        const duracaoSegundos = Math.max(15, Math.ceil(fimUltimaLegenda + 1.2));
        return {
          durationInFrames: duracaoSegundos * 30,
        };
      }}
    />
  );
};
