"use client";

import * as React from "react";
import { MIN_ACTIVE_STREAK_DAYS } from "@/lib/office-layout";
import { getWorkstationDeskTier } from "@/lib/workstation-desk";
import type { WorkstationDeskLevel } from "@/types/office";

const INK = "var(--pixel-ink, var(--foreground))";
const WOOD_MAIN = "color-mix(in srgb, var(--warning) 48%, var(--card))";
const WOOD_DARK = "color-mix(in srgb, var(--warning) 62%, var(--background))";
const WOOD_LIGHT = "color-mix(in srgb, var(--amber) 52%, var(--card))";
const LEAF_MAIN = "color-mix(in srgb, var(--success) 75%, var(--card))";
const LEAF_DARK = "color-mix(in srgb, var(--success) 55%, var(--background))";
const LEAF_LIGHT = "color-mix(in srgb, var(--success) 68%, var(--amber))";

export function PixelTree({
  size = 44,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Sombra no gramado */}
      <rect x="4" y="14" width="8" height="2" fill={INK} opacity="0.32" />
      {/* Tronco */}
      <rect x="6" y="11" width="4" height="4" fill={INK} />
      <rect x="7" y="11" width="2" height="3" fill={WOOD_DARK} />
      {/* Copa pixelada 16-bit */}
      <rect x="4" y="2" width="8" height="9" fill={INK} />
      <rect x="2" y="4" width="12" height="6" fill={INK} />
      <rect x="5" y="1" width="6" height="1" fill={INK} />
      <rect x="5" y="2" width="6" height="2" fill={LEAF_LIGHT} />
      <rect x="3" y="4" width="10" height="4" fill={LEAF_MAIN} />
      <rect x="4" y="8" width="8" height="2" fill={LEAF_DARK} />
      <rect x="5" y="4" width="3" height="2" fill={LEAF_LIGHT} />
    </svg>
  );
}

export function PixelPottedPlant({
  size = 28,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Vaso de cerâmica */}
      <rect x="3" y="8" width="6" height="4" fill={INK} />
      <rect x="4" y="9" width="4" height="2" fill="var(--peach)" />
      {/* Folhagem */}
      <rect x="3" y="3" width="6" height="5" fill={INK} />
      <rect x="2" y="4" width="8" height="3" fill={INK} />
      <rect x="4" y="3" width="4" height="2" fill={LEAF_LIGHT} />
      <rect x="3" y="5" width="6" height="2" fill={LEAF_MAIN} />
    </svg>
  );
}

export function PixelParkBench({ className }: { className?: string }) {
  return (
    <svg
      width="52"
      height="24"
      viewBox="0 0 26 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="9" width="22" height="2" fill={INK} opacity="0.25" />
      <rect x="2" y="2" width="22" height="7" fill={INK} />
      <rect x="3" y="3" width="20" height="2" fill={WOOD_LIGHT} />
      <rect x="3" y="6" width="20" height="2" fill={WOOD_MAIN} />
      <rect x="4" y="9" width="2" height="2" fill={INK} />
      <rect x="20" y="9" width="2" height="2" fill={INK} />
    </svg>
  );
}

export function PixelWallBookshelf({ className }: { className?: string }) {
  return (
    <svg
      width="60"
      height="36"
      viewBox="0 0 20 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="0" y="0" width="20" height="12" fill={INK} />
      <rect x="1" y="1" width="18" height="10" fill={WOOD_DARK} />
      {/* Prateleira 1 */}
      <rect x="2" y="2" width="16" height="3" fill={INK} opacity="0.45" />
      <rect x="3" y="2" width="2" height="3" fill="var(--primary)" />
      <rect x="5" y="3" width="2" height="2" fill="var(--amber)" />
      <rect x="8" y="2" width="3" height="3" fill="var(--destructive)" />
      <rect x="12" y="2" width="2" height="3" fill="var(--success)" />
      <rect x="15" y="3" width="2" height="2" fill="var(--purple)" />
      {/* Prateleira 2 */}
      <rect x="2" y="7" width="16" height="3" fill={INK} opacity="0.45" />
      <rect x="3" y="7" width="3" height="3" fill="var(--magenta)" />
      <rect x="7" y="8" width="2" height="2" fill="var(--card)" />
      <rect x="10" y="7" width="2" height="3" fill="var(--warning)" />
      <rect x="13" y="7" width="4" height="3" fill="var(--chart-4)" />
    </svg>
  );
}

export function PixelWallBoard({
  accent = "var(--primary)",
  className,
}: {
  accent?: string;
  className?: string;
}) {
  return (
    <svg
      width="68"
      height="30"
      viewBox="0 0 34 15"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="0" y="0" width="34" height="15" fill={INK} />
      <rect x="1" y="1" width="32" height="13" fill="var(--card)" />
      {/* Colunas Kanban / Gráficos CAD */}
      <rect x="3" y="3" width="8" height="2" fill={accent} />
      <rect x="3" y="6" width="6" height="2" fill="var(--amber)" />
      <rect x="3" y="9" width="7" height="2" fill="var(--success)" />
      <rect x="13" y="3" width="8" height="8" fill="var(--muted)" />
      <rect x="14" y="5" width="6" height="2" fill={accent} opacity="0.8" />
      <rect x="23" y="3" width="8" height="4" fill="var(--peach)" opacity="0.85" />
      <rect x="23" y="8" width="6" height="3" fill="var(--chart-4)" opacity="0.85" />
    </svg>
  );
}

export function PixelFloorLamp({ className }: { className?: string }) {
  return (
    <div className={`pointer-events-none relative flex items-center justify-center ${className ?? ""}`}>
      <div
        className="absolute h-16 w-16 rounded-full opacity-45"
        style={{
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--amber) 55%, transparent) 0%, transparent 72%)",
        }}
      />
      <svg
        width="20"
        height="36"
        viewBox="0 0 10 18"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="relative"
      >
        <rect x="2" y="1" width="6" height="5" fill={INK} />
        <rect x="3" y="2" width="4" height="3" fill="var(--amber)" />
        <rect x="4" y="6" width="2" height="9" fill={INK} />
        <rect x="2" y="15" width="6" height="2" fill={INK} />
      </svg>
    </div>
  );
}

export function PixelWorkstationChair({
  level = 1,
  sectorAccent = "var(--primary)",
  className,
}: {
  level?: WorkstationDeskLevel;
  sectorAccent?: string;
  className?: string;
}) {
  const isRacing = level >= 6;
  const isExecutive = level === 5;
  const isErgonomic = level === 4;

  return (
    <svg
      width="36"
      height="22"
      viewBox="0 0 18 11"
      shapeRendering="crispEdges"
      aria-hidden="true"
      data-chair-level={level}
      className={className}
    >
      {isRacing ? (
        <>
          {/* Cadeira racing com asas laterais e detalhe dourado */}
          <rect x="1" y="0" width="16" height="10" fill={INK} />
          <rect x="2" y="1" width="14" height="8" fill="var(--foreground)" opacity="0.88" />
          <rect x="3" y="1" width="12" height="2" fill="var(--amber)" />
          <rect x="2" y="3" width="2" height="6" fill={sectorAccent} />
          <rect x="14" y="3" width="2" height="6" fill={sectorAccent} />
          <rect x="7" y="4" width="4" height="3" fill="var(--amber)" opacity="0.85" />
        </>
      ) : isExecutive ? (
        <>
          {/* Cadeira executiva alta escura com friso do setor */}
          <rect x="1" y="0" width="16" height="10" fill={INK} />
          <rect x="2" y="1" width="14" height="8" fill="var(--foreground)" opacity="0.8" />
          <rect x="2" y="1" width="14" height="1" fill={sectorAccent} />
          <rect x="4" y="3" width="10" height="5" fill="var(--secondary)" opacity="0.35" />
        </>
      ) : isErgonomic ? (
        <>
          {/* Cadeira ergonômica na cor do setor */}
          <rect x="2" y="1" width="14" height="9" fill={INK} />
          <rect x="3" y="2" width="12" height="7" fill={sectorAccent} opacity="0.88" />
          <rect x="5" y="3" width="8" height="2" fill="var(--card)" opacity="0.35" />
        </>
      ) : (
        <>
          {/* Cadeira básica (Nv. 1 a 3) */}
          <rect x="2" y="1" width="14" height="9" fill={INK} />
          <rect x="3" y="2" width="12" height="7" fill="var(--secondary)" />
        </>
      )}
    </svg>
  );
}

export function PixelWorkstationDesk({
  isActive = false,
  isOverdue = false,
  isCelebrating = false,
  unoccupied = false,
  level = 1,
  sectorAccent = "var(--primary)",
  animationDelayMs = 0,
  className,
}: {
  isActive?: boolean;
  isOverdue?: boolean;
  isCelebrating?: boolean;
  unoccupied?: boolean;
  level?: WorkstationDeskLevel;
  sectorAccent?: string;
  animationDelayMs?: number;
  className?: string;
}) {
  const effectiveLevel: WorkstationDeskLevel = unoccupied ? 1 : level;
  const tier = getWorkstationDeskTier(effectiveLevel);
  const showSoftLed = (isActive || isCelebrating) && !unoccupied;
  const ledFill = isCelebrating
    ? "var(--success)"
    : isOverdue
      ? "var(--destructive)"
      : "var(--primary)";

  const deskSurface =
    effectiveLevel >= 6
      ? "color-mix(in srgb, var(--foreground) 72%, var(--secondary))"
      : effectiveLevel === 5
        ? "color-mix(in srgb, var(--foreground) 55%, var(--secondary))"
        : WOOD_LIGHT;
  const deskFrontEdge =
    effectiveLevel >= 6
      ? "var(--amber)"
      : effectiveLevel === 5
        ? sectorAccent
        : WOOD_DARK;

  return (
    <svg
      width="116"
      height="46"
      viewBox="0 0 29 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      data-desk-level={effectiveLevel}
      data-desk-title={tier.title}
      data-desk-screen={
        isCelebrating
          ? "celebrating"
          : isOverdue
            ? "overdue"
            : isActive
              ? "active"
              : "idle"
      }
      style={{ "--avatar-delay": `${animationDelayMs}ms` } as React.CSSProperties}
      className={className}
    >
      {/* Sombra da bancada no piso */}
      <rect x="1" y="10" width="27" height="2" fill={INK} opacity="0.28" />

      {/* Cadeira quando vazia */}
      {unoccupied && (
        <>
          <rect x="10" y="0" width="9" height="4" fill={INK} />
          <rect x="11" y="1" width="7" height="2" fill="var(--secondary)" />
        </>
      )}

      {/* Tampo 2.5D evoluindo conforme o nível */}
      <rect x="1" y="3" width="27" height="7" fill={INK} />
      <rect x="2" y="4" width="25" height="4" fill={deskSurface} />
      <rect x="2" y="8" width="25" height="1" fill={deskFrontEdge} />

      {/* Filete luminoso discreto na borda da mesa (Nv. 6 e 7) */}
      {effectiveLevel >= 6 && (
        <rect x="2" y="7" width="25" height="1" fill={sectorAccent} opacity="0.75" />
      )}

      {/* Pés laterais da mesa */}
      <rect x="2" y="9" width="2" height="2" fill={INK} />
      <rect x="25" y="9" width="2" height="2" fill={INK} />

      {/* Nível 1 (Calouro): Notebook simples compacto */}
      {effectiveLevel === 1 && (
        <g data-desk-tier-art="level-1">
          <rect x="11" y="2" width="7" height="4" fill={INK} />
          <rect x="12" y="3" width="5" height="2" fill="var(--secondary)" />
          {showSoftLed && (
            <rect x="14" y="4" width="1" height="1" fill={ledFill} opacity="0.7" />
          )}
          <rect x="10" y="6" width="9" height="1" fill={INK} />
        </g>
      )}

      {/* Nível 2 (Colaborador): Monitor widescreen + caderno + caneca */}
      {effectiveLevel === 2 && (
        <g data-desk-tier-art="level-2">
          <rect x="9" y="1" width="11" height="5" fill={INK} />
          <rect x="10" y="2" width="9" height="3" fill="var(--secondary)" />
          <rect x="11" y="3" width="7" height="1" fill="var(--muted-foreground)" opacity="0.25" />
          {showSoftLed && (
            <rect x="14" y="4" width="1" height="1" fill={ledFill} opacity="0.7" />
          )}
          <rect x="13" y="6" width="3" height="1" fill={INK} />
          <rect x="4" y="5" width="4" height="2" fill="var(--card)" opacity="0.85" />
          <rect x="22" y="4" width="3" height="3" fill={INK} />
          <rect x="23" y="5" width="1" height="1" fill="var(--amber)" />
        </g>
      )}

      {/* Nível 3 (Titular): Dual-monitor + mini carrinho da equipe */}
      {effectiveLevel === 3 && (
        <g data-desk-tier-art="level-3">
          {/* Dual monitor (verso estático) */}
          <rect x="7" y="1" width="7" height="5" fill={INK} />
          <rect x="8" y="2" width="5" height="3" fill="var(--secondary)" />
          <rect x="15" y="1" width="7" height="5" fill={INK} />
          <rect x="16" y="2" width="5" height="3" fill="var(--secondary)" />
          {showSoftLed && (
            <rect x="14" y="4" width="1" height="1" fill={ledFill} opacity="0.8" />
          )}
          <rect x="10" y="6" width="9" height="1" fill={INK} />
          {/* Mini carrinho da equipe */}
          <rect x="22" y="5" width="5" height="2" fill={sectorAccent} />
          <rect x="23" y="4" width="3" height="1" fill="var(--card)" opacity="0.9" />
          <rect x="22" y="6" width="1" height="1" fill={INK} />
          <rect x="26" y="6" width="1" height="1" fill={INK} />
          <rect x="3" y="5" width="3" height="2" fill="var(--card)" opacity="0.85" />
        </g>
      )}

      {/* Nível 4 (Especialista): Dual-monitor + plantinha + luminária de mesa */}
      {effectiveLevel === 4 && (
        <g data-desk-tier-art="level-4">
          <rect x="7" y="1" width="7" height="5" fill={INK} />
          <rect x="8" y="2" width="5" height="3" fill="var(--secondary)" />
          <rect x="15" y="1" width="7" height="5" fill={INK} />
          <rect x="16" y="2" width="5" height="3" fill="var(--secondary)" />
          {showSoftLed && (
            <rect x="14" y="4" width="1" height="1" fill={ledFill} opacity="0.8" />
          )}
          <rect x="10" y="6" width="9" height="1" fill={INK} />
          {/* Plantinha pixelada à esquerda */}
          <rect x="3" y="5" width="3" height="2" fill="var(--warning)" />
          <rect x="3" y="3" width="3" height="2" fill="var(--success)" />
          <rect x="4" y="2" width="1" height="1" fill="var(--success)" />
          {/* Luminária de mesa à direita */}
          <rect x="24" y="5" width="2" height="2" fill={INK} />
          <rect x="24" y="2" width="1" height="3" fill={INK} />
          <rect x="22" y="2" width="3" height="1" fill="var(--amber)" />
        </g>
      )}

      {/* Nível 5 (Referência): Mesa executiva escura + dual-monitor + mini troféu prateado */}
      {effectiveLevel === 5 && (
        <g data-desk-tier-art="level-5">
          <rect x="7" y="1" width="7" height="5" fill={INK} />
          <rect x="8" y="2" width="5" height="3" fill="var(--secondary)" />
          <rect x="15" y="1" width="7" height="5" fill={INK} />
          <rect x="16" y="2" width="5" height="3" fill="var(--secondary)" />
          {showSoftLed && (
            <rect x="14" y="4" width="1" height="1" fill={ledFill} opacity="0.8" />
          )}
          <rect x="10" y="6" width="9" height="1" fill={INK} />
          {/* Plantinha compacta */}
          <rect x="3" y="5" width="2" height="2" fill="var(--warning)" />
          <rect x="3" y="3" width="2" height="2" fill="var(--success)" />
          {/* Mini troféu prateado */}
          <rect x="23" y="3" width="3" height="2" fill="var(--card)" />
          <rect x="24" y="5" width="1" height="1" fill="var(--muted-foreground)" />
          <rect x="23" y="6" width="3" height="1" fill={INK} />
        </g>
      )}

      {/* Nível 6 (Lenda da Temporada) e Nível 7 (Mestre Gênesis): Bancada Pit-Wall triplo monitor + troféu dourado */}
      {effectiveLevel >= 6 && (
        <g data-desk-tier-art={effectiveLevel === 7 ? "level-7" : "level-6"}>
          {/* Setup triplo de monitores */}
          <rect x="5" y="2" width="5" height="4" fill={INK} />
          <rect x="6" y="3" width="3" height="2" fill="var(--secondary)" />
          <rect x="10" y="1" width="9" height="5" fill={INK} />
          <rect x="11" y="2" width="7" height="3" fill="var(--secondary)" />
          <rect x="19" y="2" width="5" height="4" fill={INK} />
          <rect x="20" y="3" width="3" height="2" fill="var(--secondary)" />
          {showSoftLed && (
            <rect x="14" y="4" width="1" height="1" fill={ledFill} opacity="0.85" />
          )}
          <rect x="12" y="6" width="5" height="1" fill="var(--amber)" opacity="0.8" />

          {/* Mini troféu dourado (com brilho sutil no Nv. 7) */}
          <g className={effectiveLevel === 7 ? "office-anim-trophy-gleam" : undefined}>
            <rect x="24" y="2" width="3" height="3" fill="var(--amber)" />
            <rect x="25" y="2" width="1" height="1" fill="var(--card)" opacity="0.85" />
            <rect x="25" y="5" width="1" height="1" fill="var(--warning)" />
            <rect x="24" y="6" width="3" height="1" fill={INK} />
          </g>

          {/* Emblema / Flâmula Gênesis exclusivo do Nível 7 (Mestre Gênesis) */}
          {effectiveLevel === 7 ? (
            <g data-desk-genesis-emblem="true">
              <rect x="2" y="1" width="1" height="6" fill="var(--amber)" />
              <rect x="3" y="1" width="2" height="3" fill={sectorAccent} />
              <rect x="3" y="2" width="1" height="1" fill="var(--amber)" />
            </g>
          ) : (
            <rect x="3" y="5" width="2" height="2" fill="var(--amber)" opacity="0.85" />
          )}
        </g>
      )}
    </svg>
  );
}

export function PixelStreakFlame({
  streakDays,
  className,
}: {
  streakDays: number;
  className?: string;
}) {
  if (streakDays < MIN_ACTIVE_STREAK_DAYS) return null;

  const label = `Sequência ativa: ${streakDays} dias`;

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      data-streak-days={streakDays}
      className={`inline-flex shrink-0 items-center justify-center ${className ?? ""}`}
    >
      <svg
        width="12"
        height="14"
        viewBox="0 0 8 10"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="office-anim-flame"
      >
        <rect x="3" y="0" width="2" height="2" fill="var(--destructive)" />
        <rect x="2" y="2" width="4" height="2" fill="var(--warning)" />
        <rect x="1" y="4" width="6" height="4" fill="var(--warning)" />
        <rect x="2" y="8" width="4" height="2" fill="var(--destructive)" />
        <rect x="3" y="4" width="2" height="4" fill="var(--amber)" />
        <rect x="3" y="6" width="2" height="2" fill="var(--card)" opacity="0.85" />
      </svg>
    </span>
  );
}

export function PixelReceptionDecor() {
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-4 top-14 flex flex-col justify-between">
      {/* Balcão de recepção em L + Atendente virtual / terminal */}
      <div className="flex items-center justify-between px-2">
        <svg
          width="136"
          height="58"
          viewBox="0 0 34 15"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          {/* Tapete de entrada */}
          <rect x="1" y="2" width="14" height="10" fill={INK} opacity="0.35" />
          <rect
            x="2"
            y="3"
            width="12"
            height="8"
            fill="color-mix(in srgb, var(--chart-4) 45%, var(--card))"
          />
          {/* Balcão de madeira da recepção */}
          <rect x="17" y="3" width="16" height="10" fill={INK} />
          <rect x="18" y="4" width="14" height="5" fill={WOOD_LIGHT} />
          <rect x="18" y="9" width="14" height="3" fill={WOOD_MAIN} />
          <rect x="21" y="2" width="6" height="3" fill={INK} />
          <rect x="22" y="3" width="4" height="1" fill="var(--primary)" />
          <rect x="29" y="5" width="2" height="2" fill="var(--amber)" />
        </svg>

        {/* Bebedouro pixelado */}
        <svg
          width="28"
          height="52"
          viewBox="0 0 7 13"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="1" y="0" width="5" height="5" fill={INK} />
          <rect x="2" y="1" width="3" height="3" fill="var(--primary)" opacity="0.65" />
          <rect x="1" y="5" width="5" height="7" fill={INK} />
          <rect x="2" y="6" width="3" height="5" fill="var(--card)" />
          <rect x="2" y="7" width="1" height="1" fill="var(--destructive)" />
          <rect x="4" y="7" width="1" height="1" fill="var(--primary)" />
        </svg>
      </div>

      {/* Área de espera com sofá e mesa de centro */}
      <div className="flex items-end justify-between px-3">
        <PixelParkBench />
        <svg
          width="96"
          height="44"
          viewBox="0 0 24 11"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="1" y="1" width="22" height="9" fill={INK} />
          <rect x="2" y="2" width="20" height="7" fill={WOOD_DARK} />
          <rect x="6" y="4" width="12" height="4" fill={WOOD_LIGHT} />
          <rect x="10" y="5" width="4" height="2" fill="var(--amber)" />
        </svg>
      </div>
    </div>
  );
}

export function PixelCopaLoungeDecor({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute inset-x-3 ${
        compact ? "bottom-2 h-14 opacity-75" : "bottom-3 top-12"
      } flex flex-col justify-between`}
    >
      {!compact && (
        <div className="flex items-center justify-between px-2">
          {/* Bancada de café, pia e máquina de espresso */}
          <svg
            width="156"
            height="48"
            viewBox="0 0 39 12"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <rect x="0" y="1" width="28" height="10" fill={INK} />
            <rect x="1" y="2" width="26" height="4" fill="var(--card)" />
            <rect x="1" y="6" width="26" height="4" fill="var(--secondary)" />
            {/* Cafeteira vermelha */}
            <rect x="4" y="1" width="5" height="4" fill="var(--destructive)" />
            <rect x="12" y="2" width="6" height="3" fill="var(--muted-foreground)" opacity="0.4" />
            <rect x="21" y="2" width="4" height="3" fill="var(--amber)" />
            {/* Vending machine / Geladeira */}
            <rect x="30" y="0" width="8" height="11" fill={INK} />
            <rect x="31" y="1" width="6" height="9" fill="var(--destructive)" opacity="0.85" />
            <rect x="32" y="2" width="4" height="4" fill="var(--card)" opacity="0.85" />
          </svg>

          <PixelPottedPlant size={30} />
        </div>
      )}

      {/* Sofá do Lounge + Mesa de Ping-Pong igual à referência */}
      <div className="flex items-end justify-between px-2">
        <svg
          width="112"
          height="42"
          viewBox="0 0 28 11"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="1" y="2" width="24" height="8" fill={INK} />
          <rect x="2" y="3" width="22" height="3" fill="var(--primary)" opacity="0.85" />
          <rect x="2" y="6" width="22" height="3" fill="var(--chart-4)" opacity="0.75" />
        </svg>

        {/* Mesa de Ping-Pong azul */}
        <svg
          width="96"
          height="46"
          viewBox="0 0 24 12"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="1" y="1" width="22" height="9" fill={INK} />
          <rect x="2" y="2" width="20" height="7" fill="var(--primary)" />
          <rect x="2" y="5" width="20" height="1" fill="var(--card)" opacity="0.85" />
          <rect x="11" y="1" width="2" height="9" fill="var(--card)" />
          <rect x="4" y="10" width="2" height="2" fill={INK} />
          <rect x="18" y="10" width="2" height="2" fill={INK} />
        </svg>
      </div>
    </div>
  );
}

export function PixelPitCarPedestal({ className }: { className?: string }) {
  return (
    <svg
      width="108"
      height="40"
      viewBox="0 0 27 10"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Pedestal de exposição */}
      <rect x="1" y="3" width="25" height="6" fill={INK} />
      <rect x="2" y="4" width="23" height="4" fill="var(--secondary)" />
      {/* Miniatura F1 Gênesis Racing */}
      <rect x="6" y="2" width="15" height="3" fill="var(--primary)" />
      <rect x="4" y="3" width="3" height="2" fill="var(--amber)" />
      <rect x="20" y="1" width="3" height="3" fill="var(--magenta)" />
      <rect x="7" y="4" width="3" height="2" fill={INK} />
      <rect x="17" y="4" width="3" height="2" fill={INK} />
    </svg>
  );
}

export function PixelWardrobeDecor({
  canEdit = true,
}: {
  canEdit?: boolean;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-3 top-14 flex flex-col items-center justify-between">
      {/* Armários de vestiário + Espelho central */}
      <div className="flex w-full items-start justify-between px-1">
        {/* Armário esquerdo */}
        <svg
          width="72"
          height="56"
          viewBox="0 0 18 14"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="0" y="0" width="18" height="14" fill={INK} />
          <rect x="1" y="1" width="7" height="12" fill="var(--primary)" opacity="0.85" />
          <rect x="10" y="1" width="7" height="12" fill="var(--chart-4)" opacity="0.85" />
          <rect x="2" y="2" width="5" height="1" fill="var(--card)" opacity="0.7" />
          <rect x="11" y="2" width="5" height="1" fill="var(--card)" opacity="0.7" />
          <rect x="6" y="6" width="1" height="2" fill="var(--amber)" />
          <rect x="15" y="6" width="1" height="2" fill="var(--amber)" />
        </svg>

        {/* Espelho de corpo inteiro com moldura iluminada */}
        <svg
          width="44"
          height="58"
          viewBox="0 0 11 15"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="1" y="0" width="9" height="14" fill={INK} />
          <rect x="2" y="1" width="7" height="12" fill="var(--secondary)" />
          <rect x="3" y="2" width="5" height="10" fill="color-mix(in srgb, var(--primary) 26%, var(--card))" />
          <rect x="4" y="3" width="1" height="4" fill="var(--card)" opacity="0.85" />
          <rect x="5" y="4" width="1" height="3" fill="var(--card)" opacity="0.6" />
          <rect x="0" y="13" width="11" height="2" fill={WOOD_DARK} />
        </svg>

        {/* Arara de uniformes e capacetes */}
        <svg
          width="72"
          height="56"
          viewBox="0 0 18 14"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="1" y="2" width="16" height="1" fill={INK} />
          <rect x="1" y="2" width="1" height="11" fill={INK} />
          <rect x="16" y="2" width="1" height="11" fill={INK} />
          <rect x="0" y="12" width="18" height="2" fill={WOOD_DARK} />
          {/* Uniformes pendurados */}
          <rect x="3" y="4" width="4" height="6" fill="var(--success)" />
          <rect x="8" y="4" width="4" height="6" fill="var(--warning)" />
          <rect x="13" y="4" width="2" height="5" fill="var(--purple)" />
        </svg>
      </div>

      {/* Banco central do vestiário + indicação discreta de clique */}
      <div className="flex flex-col items-center gap-1.5">
        <svg
          width="116"
          height="28"
          viewBox="0 0 29 7"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect x="1" y="1" width="27" height="4" fill={INK} />
          <rect x="2" y="2" width="25" height="2" fill={WOOD_LIGHT} />
          <rect x="3" y="5" width="3" height="2" fill={INK} />
          <rect x="23" y="5" width="3" height="2" fill={INK} />
        </svg>
        {canEdit && (
          <span className="rounded-full border border-primary/40 bg-popover/95 px-2.5 py-0.5 text-[10px] font-bold text-primary shadow-xs">
            Clique para personalizar
          </span>
        )}
      </div>
    </div>
  );
}
