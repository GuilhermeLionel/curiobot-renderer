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
  musicUrl?: string;
  legendas: BlocoLegenda[];
  cenas:
    | {
        background_clips?: CenaItem[];
        overlays?: CenaItem[];
      }
    | CenaItem[];
}

const FundoAnimado: React.FC<{ src?: string; isVideo?: boolean; index?: number }> = ({
  src,
  isVideo,
  index = 0,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const scale = interpolate(frame, [0, durationInFrames], [1.03, 1.16], {
    extrapolateRight: "clamp",
  });
  const translateX = interpolate(
    frame,
    [0, durationInFrames],
    index % 2 === 0 ? [-15, 15] : [15, -15],
    { extrapolateRight: "clamp" }
  );

  // Paletas cinematográficas caso alguma cena não tenha mídia externa
  const gradientes = [
    "radial-gradient(circle at 30% 25%, #1e3a8a 0%, #090d16 65%, #030508 100%)",
    "radial-gradient(circle at 70% 35%, #312e81 0%, #0b0f19 65%, #030508 100%)",
    "radial-gradient(circle at 50% 20%, #0f766e 0%, #080d14 65%, #030508 100%)",
  ];

  const temUrlValida = Boolean(src && src.startsWith("http"));

  if (!temUrlValida) {
    return (
      <AbsoluteFill
        style={{
          background: gradientes[index % gradientes.length],
          transform: `scale(${scale})`,
        }}
      />
    );
  }

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#070a12" }}>
      {isVideo ? (
        <OffthreadVideo
          src={src!}
          muted
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${scale}) translateX(${translateX}px)`,
            filter: "brightness(0.58) contrast(1.1)",
          }}
        />
      ) : (
        <Img
          src={src!}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${scale}) translateX(${translateX}px)`,
            filter: "brightness(0.58) contrast(1.1)",
          }}
        />
      )}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(5,8,15,0.72) 0%, rgba(5,8,15,0.18) 45%, rgba(5,8,15,0.88) 100%)",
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
    config: { damping: 14, stiffness: 130 },
  });

  const translateY = interpolate(entrada, [0, 1], [70, 0]);
  const opacity = interpolate(entrada, [0, 1], [0, 1]);
  const zoomLeve = interpolate(frame, [0, 150], [1, 1.07], {
    extrapolateRight: "clamp",
  });

  const midiaSrc = item.url && item.url.startsWith("http") ? item.url : null;
  if (!midiaSrc) return null;

  const tituloCard = (item.rotulo || item.termo_busca || "").toUpperCase();

  return (
    <div
      style={{
        position: "absolute",
        top: 290,
        left: "50%",
        transform: `translate(-50%, ${translateY}px)`,
        opacity,
        width: 840,
        borderRadius: 28,
        overflow: "hidden",
        backgroundColor: "#0f172a",
        border: "3px solid rgba(250, 204, 21, 0.55)",
        boxShadow: "0 28px 65px rgba(0, 0, 0, 0.85)",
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
            padding: "12px 24px",
            letterSpacing: 1.5,
            textAlign: "center",
          }}
        >
          {tituloCard}
        </div>
      )}
      <div style={{ width: "100%", height: 580, overflow: "hidden" }}>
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
  musicUrl,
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

  // Mantém a legenda visível mesmo em micro-pausas de respiração (< 0.45s)
  const legendaAtiva = legendas.find(
    (l) => tempoAtualSeg >= l.inicio - 0.05 && tempoAtualSeg <= l.fim + 0.35
  );

  const progresso = (frame / Math.max(durationInFrames, 1)) * 100;

  return (
    <AbsoluteFill style={{ backgroundColor: "#060911" }}>
      {/* Voz principal do Orus */}
      <Audio src={staticFile(audioFile)} volume={1.0} />

      {/* Trilha sonora ambiente de fundo (quando enviada pelo Python) */}
      {musicUrl && musicUrl.startsWith("http") && (
        <Audio src={musicUrl} volume={0.14} loop />
      )}

      {/* Camada 1: Fundo Dinâmico com Troca de Cenas */}
      {bgList.length > 0 ? (
        bgList.map((bg, idx) => {
          const fatia = Math.floor(durationInFrames / bgList.length);
          const from = idx * fatia;
          const dur = idx === bgList.length - 1 ? durationInFrames - from : fatia;
          const src = bg.url || bg.caminho;
          const isVideo = Boolean(src && src.toLowerCase().includes(".mp4"));
          return (
            <Sequence key={idx} from={from} durationInFrames={Math.max(1, dur)}>
              <FundoAnimado src={src} isVideo={isVideo} index={idx} />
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
          backgroundColor: "rgba(15, 23, 42, 0.88)",
          border: "2px solid rgba(250, 204, 21, 0.75)",
          borderRadius: 999,
          padding: "12px 34px",
          color: "#facc15",
          fontFamily: "sans-serif",
          fontWeight: 800,
          fontSize: 30,
          letterSpacing: 1.5,
          textTransform: "uppercase",
          boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
        }}
      >
        {quadroEditorial || "CURIOBOT"}
      </div>

      {/* Camada 3: Cards Explicativos Sincronizados */}
      {overlayList.map((ov, idx) => {
        const inicioFrame = Math.max(0, Math.floor((ov.inicio_seg ?? idx * 5) * fps));
        const fimFrame = Math.min(
          durationInFrames,
          Math.floor((ov.fim_seg ?? (ov.inicio_seg ?? idx * 5) + 4.2) * fps)
        );
        const dur = Math.max(18, fimFrame - inicioFrame);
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
            bottom: 350,
            left: 55,
            right: 55,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(9, 13, 22, 0.90)",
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
