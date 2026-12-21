import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export interface BlocoLegenda {
  texto: string;
  inicio: number;
  fim: number;
}

export interface CenaItem {
  caminho?: string;
  url?: string;
  tipo?: string;
  termo_busca?: string;
  rotulo?: string;
  inicio_seg?: number;
  fim_seg?: number;
}

export interface ShortProps {
  quadroEditorial: string;
  audioFile: string;
  legendas: BlocoLegenda[];
  cenas:
    | {
        background_clips?: CenaItem[];
        overlays?: CenaItem[];
      }
    | CenaItem[];
}

const FundoAnimado: React.FC<{ src?: string; isVideo?: boolean }> = ({
  src,
  isVideo,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const scale = interpolate(frame, [0, durationInFrames], [1.02, 1.14], {
    extrapolateRight: "clamp",
  });

  if (!src) {
    return (
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 30%, #162238 0%, #090d16 70%, #04060a 100%)",
        }}
      />
    );
  }

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#070a12" }}>
      {isVideo ? (
        <OffthreadVideo
          src={src}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${scale})`,
            filter: "brightness(0.55) contrast(1.08)",
          }}
        />
      ) : (
        <Img
          src={src}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${scale})`,
            filter: "brightness(0.55) contrast(1.08)",
          }}
        />
      )}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(5,8,15,0.65) 0%, rgba(5,8,15,0.15) 45%, rgba(5,8,15,0.85) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

const CardOverlay: React.FC<{ item: CenaItem }> = ({ item }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entrada = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  const translateY = interpolate(entrada, [0, 1], [60, 0]);
  const opacity = interpolate(entrada, [0, 1], [0, 1]);
  const zoomLeve = interpolate(frame, [0, 150], [1, 1.06], {
    extrapolateRight: "clamp",
  });

  const midiaSrc = item.url || item.caminho;
  if (!midiaSrc) return null;

  const tituloCard = (item.rotulo || item.termo_busca || "").toUpperCase();

  return (
    <div
      style={{
        position: "absolute",
        top: 310,
        left: "50%",
        transform: `translate(-50%, ${translateY}px)`,
        opacity,
        width: 820,
        borderRadius: 28,
        overflow: "hidden",
        backgroundColor: "#0f172a",
        border: "3px solid rgba(255, 255, 255, 0.22)",
        boxShadow: "0 24px 60px rgba(0, 0, 0, 0.75)",
      }}
    >
      {tituloCard && (
        <div
          style={{
            backgroundColor: "#facc15",
            color: "#090d16",
            fontFamily: "sans-serif",
            fontWeight: 900,
            fontSize: 28,
            padding: "10px 24px",
            letterSpacing: 1.5,
            textAlign: "center",
          }}
        >
          {tituloCard}
        </div>
      )}
      <div style={{ width: "100%", height: 560, overflow: "hidden" }}>
        <Img
          src={midiaSrc}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${zoomLeve})`,
          }}
        />
      </div>
    </div>
  );
};

export const ShortComposition: React.FC<ShortProps> = ({
  quadroEditorial,
  audioFile,
  legendas,
  cenas,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const tempoAtualSeg = frame / fps;

  const bgList: CenaItem[] = Array.isArray(cenas)
    ? cenas
    : cenas?.background_clips || [];
  const overlayList: CenaItem[] = Array.isArray(cenas)
    ? []
    : cenas?.overlays || [];

  const legendaAtiva = legendas.find(
    (l) => tempoAtualSeg >= l.inicio && tempoAtualSeg <= l.fim + 0.08
  );

  const progresso = (frame / Math.max(durationInFrames, 1)) * 100;

  return (
    <AbsoluteFill style={{ backgroundColor: "#060911" }}>
      <Audio src={staticFile(audioFile)} volume={1.0} />

      {/* Camada 1: Fundo Contínuo */}
      {bgList.length > 0 ? (
        bgList.map((bg, idx) => {
          const fatia = Math.floor(durationInFrames / bgList.length);
          const from = idx * fatia;
          const dur = idx === bgList.length - 1 ? durationInFrames - from : fatia;
          const src = bg.url || bg.caminho;
          const isVideo = Boolean(src && src.toLowerCase().includes(".mp4"));
          return (
            <Sequence key={idx} from={from} durationInFrames={Math.max(1, dur)}>
              <FundoAnimado src={src} isVideo={isVideo} />
            </Sequence>
          );
        })
      ) : (
        <FundoAnimado />
      )}

      {/* Camada 2: Badge Editorial no Topo */}
      <div
        style={{
          position: "absolute",
          top: 110,
          left: "50%",
          transform: "translateX(-50%)",
          backgroundColor: "rgba(15, 23, 42, 0.85)",
          border: "2px solid rgba(250, 204, 21, 0.7)",
          borderRadius: 999,
          padding: "12px 34px",
          color: "#facc15",
          fontFamily: "sans-serif",
          fontWeight: 800,
          fontSize: 30,
          letterSpacing: 1.5,
          textTransform: "uppercase",
        }}
      >
        {quadroEditorial || "CURIOBOT"}
      </div>

      {/* Camada 3: Cards Explicativos Sincronizados */}
      {overlayList.map((ov, idx) => {
        const inicioFrame = Math.max(0, Math.floor((ov.inicio_seg ?? idx * 6) * fps));
        const fimFrame = Math.min(
          durationInFrames,
          Math.floor((ov.fim_seg ?? (ov.inicio_seg ?? idx * 6) + 4) * fps)
        );
        const dur = Math.max(15, fimFrame - inicioFrame);
        return (
          <Sequence key={idx} from={inicioFrame} durationInFrames={dur}>
            <CardOverlay item={ov} />
          </Sequence>
        );
      })}

      {/* Camada 4: Legenda Dinâmica Sincronizada */}
      {legendaAtiva && (
        <div
          style={{
            position: "absolute",
            bottom: 360,
            left: 60,
            right: 60,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(9, 13, 22, 0.88)",
              color: "#ffffff",
              fontFamily: "sans-serif",
              fontWeight: 900,
              fontSize: 64,
              lineHeight: 1.15,
              textAlign: "center",
              padding: "18px 34px",
              borderRadius: 22,
              border: "3px solid #facc15",
              textShadow: "0 4px 12px rgba(0,0,0,0.9)",
              textTransform: "uppercase",
            }}
          >
            {legendaAtiva.texto}
          </div>
        </div>
      )}

      {/* Barra de Progresso no Rodapé */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          height: 12,
          width: `${progresso}%`,
          backgroundColor: "#facc15",
        }}
      />
    </AbsoluteFill>
  );
};
