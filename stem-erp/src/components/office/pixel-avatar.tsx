"use client";

import * as React from "react";
import type { DeliveryGroup } from "@prisma/client";
import {
  getAvatarAnimationDelayMs,
  getAvatarTraits,
  type PixelSemanticTone,
} from "@/lib/office-layout";
import type { OfficeMovementDirection } from "@/lib/office-movement";
import type {
  AvatarCustomizationDTO,
  OfficeMemberStatus,
  PixelAvatarHairStyle,
  PixelAvatarHairTone,
  PixelEyewearId,
  PixelHeadgearId,
  PixelSkinTone,
  PixelUniformId,
  PixelWeeklyHighlightId,
} from "@/types/office";

interface PixelAvatarProps {
  seed: string;
  deliveryGroup: DeliveryGroup | null;
  status: OfficeMemberStatus;
  isCelebrating?: boolean;
  isWalking?: boolean;
  facing?: OfficeMovementDirection;
  customConfig?: AvatarCustomizationDTO | null;
  isWeeklyHighlight?: boolean;
  size?: number;
  className?: string;
}

const OUTFIT_VAR_MAP: Record<PixelSemanticTone, string> = {
  primary: "var(--primary)",
  success: "var(--success)",
  warning: "var(--warning)",
  purple: "var(--purple)",
  magenta: "var(--magenta)",
  peach: "var(--peach)",
  "chart-4": "var(--chart-4)",
};

const HAIR_TONE_VAR_MAP: Record<PixelAvatarHairTone, string> = {
  black: "var(--avatar-hair-black)",
  brown: "var(--avatar-hair-brown)",
  blonde: "var(--avatar-hair-blonde)",
  ginger: "var(--avatar-hair-ginger)",
  primary: "var(--primary)",
  purple: "var(--purple)",
  magenta: "var(--magenta)",
  success: "var(--success)",
};

const SKIN_TONE_VAR_MAP: Record<PixelSkinTone, string> = {
  skin_1: "var(--avatar-skin-1)",
  skin_2: "var(--avatar-skin-2)",
  skin_3: "var(--avatar-skin-3)",
  skin_4: "var(--avatar-skin-4)",
  skin_5: "var(--avatar-skin-5)",
  skin_6: "var(--avatar-skin-6)",
};

interface ResolvedVisual {
  skinTone: PixelSkinTone | null;
  hairStyle: PixelAvatarHairStyle | "cap";
  hairFill: string;
  outfitFill: string;
  eyewear: PixelEyewearId;
  headgear: PixelHeadgearId;
  uniform: PixelUniformId;
  weeklyHighlight: PixelWeeklyHighlightId;
  hasBadgePin: boolean;
}

export function PixelAvatar({
  seed,
  deliveryGroup,
  status,
  isCelebrating = false,
  isWalking = false,
  facing = "down",
  customConfig = null,
  isWeeklyHighlight = false,
  size = 48,
  className,
}: PixelAvatarProps) {
  const seedTraits = React.useMemo(
    () => getAvatarTraits(seed, deliveryGroup),
    [seed, deliveryGroup]
  );
  const animationDelayMs = React.useMemo(
    () => getAvatarAnimationDelayMs(seed),
    [seed]
  );

  const visual: ResolvedVisual = React.useMemo(() => {
    if (customConfig) {
      return {
        skinTone: customConfig.skinTone,
        hairStyle: customConfig.hairStyle,
        hairFill: HAIR_TONE_VAR_MAP[customConfig.hairTone],
        outfitFill: OUTFIT_VAR_MAP[customConfig.outfitTone],
        eyewear: customConfig.eyewear,
        headgear: customConfig.headgear,
        uniform: customConfig.uniform,
        weeklyHighlight: isWeeklyHighlight
          ? customConfig.weeklyHighlight
          : "none",
        hasBadgePin: customConfig.uniform === "standard" && seedTraits.hasBadgePin,
      };
    }

    return {
      skinTone: null,
      hairStyle: seedTraits.hairStyle,
      hairFill: OUTFIT_VAR_MAP[seedTraits.hairTone],
      outfitFill: OUTFIT_VAR_MAP[seedTraits.outfitTone],
      eyewear: seedTraits.hasGlasses ? "safety_shades" : "none",
      headgear:
        seedTraits.hairStyle === "cap"
          ? "team_cap"
          : seedTraits.hasHeadset
            ? "pit_headset"
            : "none",
      uniform: "standard",
      weeklyHighlight: "none",
      hasBadgePin: seedTraits.hasBadgePin,
    };
  }, [customConfig, isWeeklyHighlight, seedTraits]);

  const ink = "var(--pixel-ink, var(--foreground))";
  const eyeWhite = "var(--card)";
  const hairShade = `color-mix(in srgb, ${visual.hairFill} 72%, ${ink})`;
  const outfitShade = `color-mix(in srgb, ${visual.outfitFill} 70%, ${ink})`;
  const skinBase = visual.skinTone
    ? SKIN_TONE_VAR_MAP[visual.skinTone]
    : `color-mix(in srgb, var(--peach) 55%, var(--amber) 45%)`;
  const skinShade = visual.skinTone
    ? `color-mix(in srgb, ${skinBase} 78%, ${ink})`
    : `color-mix(in srgb, var(--peach) 72%, var(--warning) 28%)`;

  const isActive = status === "WORKING" || status === "OVERDUE";
  const avatarState = isCelebrating ? "CELEBRATING" : status;
  const hasFullHelmet =
    visual.headgear === "racing_helmet" ||
    visual.headgear === "champion_helmet";
  const effectiveHairStyle = hasFullHelmet ? "bald" : visual.hairStyle;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
      data-avatar-state={avatarState}
      data-avatar-walking={isWalking ? "true" : "false"}
      data-avatar-facing={facing}
      data-avatar-skin={visual.skinTone ?? "default"}
      data-avatar-hair={visual.hairStyle}
      data-avatar-eyewear={hasFullHelmet ? "covered" : visual.eyewear}
      data-avatar-headgear={visual.headgear}
      data-avatar-uniform={visual.uniform}
      data-avatar-highlight={visual.weeklyHighlight}
      style={{ "--avatar-delay": `${animationDelayMs}ms` } as React.CSSProperties}
      className={`[--pixel-ink:var(--foreground)] dark:[--pixel-ink:var(--background)] ${
        isCelebrating ? "office-anim-celebrate " : ""
      }${isWalking ? "office-anim-walk " : ""}${
        facing === "left" ? "-scale-x-100 " : ""
      }${className ?? ""}`}
    >
      {/* Sombra ovalada no piso */}
      <rect x="6" y="21" width="12" height="2" fill={ink} opacity="0.28" />
      <rect x="7" y="22" width="10" height="1" fill={ink} opacity="0.18" />

      {/* Cabelo longo traseiro */}
      {(effectiveHairStyle === "bob" || effectiveHairStyle === "curly") && (
        <>
          <rect x="5" y="6" width="14" height="9" fill={ink} />
          <rect x="6" y="7" width="12" height="7" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "ponytail" && (
        <>
          <rect x="16" y="6" width="4" height="7" fill={ink} />
          <rect x="17" y="7" width="2" height="5" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "long_straight" && (
        <>
          <rect x="4" y="5" width="16" height="15" fill={ink} />
          <rect x="5" y="6" width="14" height="13" fill={hairShade} />
          <rect x="6" y="15" width="12" height="3" fill={visual.hairFill} opacity="0.6" />
        </>
      )}
      {effectiveHairStyle === "long_wavy" && (
        <>
          <rect x="4" y="5" width="16" height="14" fill={ink} />
          <rect x="3" y="9" width="18" height="4" fill={ink} />
          <rect x="3" y="15" width="18" height="4" fill={ink} />
          <rect x="5" y="6" width="14" height="12" fill={hairShade} />
          <rect x="4" y="10" width="16" height="2" fill={hairShade} />
          <rect x="4" y="16" width="16" height="2" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "long_curly" && (
        <>
          <rect x="3" y="4" width="18" height="15" fill={ink} />
          <rect x="4" y="5" width="16" height="13" fill={hairShade} />
          <rect x="3" y="7" width="1" height="3" fill={ink} />
          <rect x="20" y="7" width="1" height="3" fill={ink} />
          <rect x="3" y="13" width="1" height="4" fill={ink} />
          <rect x="20" y="13" width="1" height="4" fill={ink} />
        </>
      )}
      {effectiveHairStyle === "twin_tails" && (
        <>
          <rect x="2" y="6" width="4" height="12" fill={ink} />
          <rect x="3" y="7" width="2" height="10" fill={hairShade} />
          <rect x="18" y="6" width="4" height="12" fill={ink} />
          <rect x="19" y="7" width="2" height="10" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "braids" && (
        <>
          <rect x="5" y="6" width="14" height="8" fill={ink} />
          <rect x="6" y="7" width="12" height="6" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "bun" && (
        <>
          <rect x="9" y="0" width="6" height="4" fill={ink} />
          <rect x="10" y="1" width="4" height="2" fill={visual.hairFill} />
          <rect x="10" y="3" width="4" height="1" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "side_swept" && (
        <>
          <rect x="5" y="6" width="14" height="10" fill={ink} />
          <rect x="6" y="7" width="12" height="8" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "afro" && (
        <>
          <rect x="3" y="1" width="18" height="13" fill={ink} />
          <rect x="2" y="3" width="20" height="9" fill={ink} />
          <rect x="4" y="2" width="16" height="11" fill={hairShade} />
          <rect x="3" y="4" width="18" height="7" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "long_ponytail" && (
        <>
          <rect x="16" y="6" width="5" height="13" fill={ink} />
          <rect x="17" y="7" width="3" height="11" fill={hairShade} />
          <rect x="18" y="9" width="2" height="8" fill={visual.hairFill} />
          <rect x="17" y="7" width="2" height="1" fill={visual.outfitFill} />
        </>
      )}
      {effectiveHairStyle === "half_up" && (
        <>
          <rect x="9" y="0" width="6" height="4" fill={ink} />
          <rect x="10" y="1" width="4" height="2" fill={visual.hairFill} />
          <rect x="4" y="5" width="16" height="15" fill={ink} />
          <rect x="5" y="6" width="14" height="13" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "dreads" && (
        <>
          <rect x="4" y="5" width="16" height="15" fill={ink} />
          <rect x="5" y="6" width="2" height="13" fill={hairShade} />
          <rect x="8" y="6" width="2" height="13" fill={hairShade} />
          <rect x="11" y="6" width="2" height="13" fill={hairShade} />
          <rect x="14" y="6" width="2" height="13" fill={hairShade} />
          <rect x="17" y="6" width="2" height="13" fill={hairShade} />
        </>
      )}

      {/* Contorno do tronco / ombros */}
      <rect x="5" y="14" width="14" height="7" fill={ink} />
      <rect x="6" y="15" width="12" height="5" fill={visual.outfitFill} />
      <rect x="6" y="18" width="12" height="2" fill={outfitShade} />
      <rect x="5" y="15" width="2" height="4" fill={outfitShade} />
      <rect x="17" y="15" width="2" height="4" fill={outfitShade} />

      {/* Detalhes específicos por modelo de Uniforme */}
      {visual.uniform === "standard" && (
        <>
          <rect x="10" y="15" width="4" height="1" fill={eyeWhite} />
          <rect x="11" y="16" width="2" height="3" fill={eyeWhite} opacity="0.75" />
          {visual.hasBadgePin && (
            <rect x="14" y="16" width="2" height="2" fill="var(--amber)" />
          )}
        </>
      )}
      {visual.uniform === "engineering_shirt" && (
        <g data-avatar-uniform-detail="engineering_shirt">
          <rect x="9" y="15" width="6" height="1" fill={eyeWhite} />
          <rect x="11" y="15" width="2" height="5" fill={eyeWhite} opacity="0.85" />
          <rect x="7" y="16" width="3" height="2" fill={ink} opacity="0.45" />
          <rect x="8" y="16" width="1" height="1" fill="var(--amber)" />
          <rect x="14" y="16" width="3" height="2" fill="var(--primary)" opacity="0.9" />
        </g>
      )}
      {visual.uniform === "team_hoodie" && (
        <g data-avatar-uniform-detail="team_hoodie">
          <rect x="8" y="14" width="8" height="2" fill={outfitShade} />
          <rect x="10" y="16" width="1" height="3" fill={eyeWhite} opacity="0.85" />
          <rect x="13" y="16" width="1" height="3" fill={eyeWhite} opacity="0.85" />
          <rect x="8" y="18" width="8" height="2" fill={ink} opacity="0.25" />
        </g>
      )}
      {visual.uniform === "pilot_suit" && (
        <g data-avatar-uniform-detail="pilot_suit">
          <rect x="6" y="16" width="12" height="1" fill={eyeWhite} opacity="0.9" />
          <rect x="6" y="17" width="12" height="1" fill="var(--amber)" />
          <rect x="11" y="15" width="2" height="5" fill={ink} opacity="0.55" />
          <rect x="7" y="15" width="2" height="1" fill="var(--destructive)" />
          <rect x="15" y="15" width="2" height="1" fill="var(--destructive)" />
        </g>
      )}
      {visual.uniform === "sponsor_polo" && (
        <g data-avatar-uniform-detail="sponsor_polo">
          <rect x="9" y="15" width="6" height="1" fill={eyeWhite} />
          <rect x="11" y="16" width="2" height="2" fill={eyeWhite} opacity="0.9" />
          <rect x="7" y="17" width="2" height="1" fill="var(--amber)" />
          <rect x="15" y="17" width="2" height="1" fill="var(--primary)" />
          <rect x="6" y="19" width="12" height="1" fill={eyeWhite} opacity="0.4" />
        </g>
      )}
      {visual.uniform === "mechanic_vest" && (
        <g data-avatar-uniform-detail="mechanic_vest">
          <rect x="6" y="15" width="4" height="5" fill={ink} opacity="0.45" />
          <rect x="14" y="15" width="4" height="5" fill={ink} opacity="0.45" />
          <rect x="11" y="15" width="2" height="5" fill={ink} opacity="0.7" />
          <rect x="7" y="17" width="2" height="2" fill="var(--warning)" opacity="0.85" />
          <rect x="15" y="17" width="2" height="2" fill="var(--amber)" opacity="0.85" />
        </g>
      )}
      {visual.uniform === "lab_coat" && (
        <g data-avatar-uniform-detail="lab_coat">
          <rect x="6" y="15" width="4" height="5" fill={eyeWhite} />
          <rect x="14" y="15" width="4" height="5" fill={eyeWhite} />
          <rect x="9" y="15" width="1" height="5" fill={ink} opacity="0.2" />
          <rect x="14" y="15" width="1" height="5" fill={ink} opacity="0.2" />
          <rect x="15" y="17" width="2" height="1" fill="var(--primary)" />
          <rect x="15" y="16" width="1" height="1" fill="var(--destructive)" />
        </g>
      )}
      {visual.uniform === "bomber_jacket" && (
        <g data-avatar-uniform-detail="bomber_jacket">
          <rect x="6" y="15" width="2" height="4" fill={eyeWhite} opacity="0.9" />
          <rect x="16" y="15" width="2" height="4" fill={eyeWhite} opacity="0.9" />
          <rect x="11" y="15" width="2" height="5" fill={eyeWhite} opacity="0.75" />
          <rect x="6" y="19" width="12" height="1" fill={ink} opacity="0.55" />
          <rect x="14" y="16" width="2" height="2" fill="var(--amber)" />
        </g>
      )}
      {visual.uniform === "pitch_blazer" && (
        <g data-avatar-uniform-detail="pitch_blazer">
          <rect x="6" y="15" width="12" height="5" fill={ink} opacity="0.55" />
          <rect x="10" y="15" width="4" height="4" fill={eyeWhite} />
          <rect x="11" y="15" width="2" height="4" fill={visual.outfitFill} />
          <rect x="11" y="15" width="2" height="1" fill="var(--amber)" />
          <rect x="7" y="17" width="2" height="1" fill={eyeWhite} opacity="0.7" />
        </g>
      )}
      {visual.uniform === "retro_racing" && (
        <g data-avatar-uniform-detail="retro_racing">
          <rect x="10" y="15" width="4" height="5" fill={eyeWhite} />
          <rect x="10" y="15" width="2" height="1" fill={ink} />
          <rect x="12" y="16" width="2" height="1" fill={ink} />
          <rect x="10" y="17" width="2" height="1" fill={ink} />
          <rect x="12" y="18" width="2" height="1" fill={ink} />
          <rect x="10" y="19" width="2" height="1" fill={ink} />
          <rect x="6" y="15" width="3" height="1" fill="var(--destructive)" />
          <rect x="15" y="15" width="3" height="1" fill="var(--destructive)" />
        </g>
      )}
      {visual.uniform === "paddock_jacket" && (
        <g data-avatar-uniform-detail="paddock_jacket">
          <rect x="6" y="15" width="12" height="1" fill={ink} opacity="0.35" />
          <rect x="7" y="15" width="2" height="1" fill={eyeWhite} opacity="0.9" />
          <rect x="15" y="15" width="2" height="1" fill={eyeWhite} opacity="0.9" />
          <rect x="6" y="16" width="4" height="1" fill="var(--amber)" />
          <rect x="10" y="17" width="4" height="1" fill="var(--amber)" />
          <rect x="14" y="18" width="4" height="1" fill="var(--amber)" />
          <rect x="11" y="15" width="2" height="5" fill={ink} opacity="0.5" />
        </g>
      )}

      {/* Braços / Mãos */}
      {isCelebrating ? (
        <g data-avatar-pose="celebrating-arms">
          <rect x="2" y="10" width="3" height="6" fill={ink} />
          <rect x="3" y="11" width="2" height="4" fill={visual.outfitFill} />
          <rect x="3" y="9" width="2" height="2" fill={skinBase} />
          <rect x="19" y="10" width="3" height="6" fill={ink} />
          <rect x="19" y="11" width="2" height="4" fill={visual.outfitFill} />
          <rect x="19" y="9" width="2" height="2" fill={skinBase} />
          <rect
            x="2"
            y="4"
            width="2"
            height="2"
            fill="var(--amber)"
            className="office-anim-sparkle"
          />
          <rect
            x="20"
            y="3"
            width="2"
            height="2"
            fill="var(--success)"
            className="office-anim-sparkle"
          />
        </g>
      ) : isActive ? (
        <>
          <g className={status === "WORKING" ? "office-anim-type-left" : undefined}>
            <rect x="5" y="18" width="3" height="2" fill={skinBase} />
          </g>
          <g className={status === "WORKING" ? "office-anim-type-right" : undefined}>
            <rect x="16" y="18" width="3" height="2" fill={skinBase} />
          </g>
        </>
      ) : (
        <>
          <rect x="5" y="19" width="2" height="2" fill={skinBase} />
          <rect x="17" y="19" width="2" height="2" fill={skinBase} />
        </>
      )}

      {/* Contorno da cabeça */}
      <rect x="6" y="4" width="12" height="11" fill={ink} />
      <rect x="5" y="6" width="14" height="7" fill={ink} />

      {/* Rosto + Sombra do queixo */}
      <rect x="7" y="6" width="10" height="8" fill={skinBase} />
      <rect x="6" y="7" width="12" height="5" fill={skinBase} />
      <rect x="7" y="13" width="10" height="1" fill={skinShade} />
      {!hasFullHelmet && (
        <>
          <rect x="7" y="11" width="2" height="1" fill="var(--peach)" opacity="0.45" />
          <rect x="15" y="11" width="2" height="1" fill="var(--peach)" opacity="0.45" />
        </>
      )}
      {/* Reflexo suave de luz azul do monitor no rosto quando em atividade */}
      {!isCelebrating && isActive && !hasFullHelmet && (
        <g
          data-avatar-face-glow="blue"
          className="office-anim-face-glow"
        >
          <rect x="7" y="8" width="10" height="5" fill="var(--primary)" opacity="0.65" />
          <rect x="9" y="9" width="6" height="3" fill="var(--primary)" opacity="0.85" />
        </g>
      )}

      {/* Cabelo frontal (quando não coberto por capacete) */}
      {effectiveHairStyle === "short" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="7" y="6" width="3" height="1" fill={hairShade} />
          <rect x="6" y="6" width="1" height="3" fill={hairShade} />
          <rect x="17" y="6" width="1" height="3" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "spiky" && (
        <>
          <rect x="7" y="2" width="3" height="2" fill={ink} />
          <rect x="11" y="1" width="3" height="3" fill={ink} />
          <rect x="15" y="2" width="2" height="2" fill={ink} />
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="8" y="3" width="2" height="1" fill={visual.hairFill} />
          <rect x="12" y="2" width="2" height="2" fill={visual.hairFill} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="10" y="6" width="2" height="1" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "bob" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="6" y="6" width="2" height="6" fill={visual.hairFill} />
          <rect x="16" y="6" width="2" height="6" fill={visual.hairFill} />
        </>
      )}
      {effectiveHairStyle === "ponytail" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="7" y="6" width="4" height="1" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "curly" && (
        <>
          <rect x="6" y="2" width="12" height="5" fill={ink} />
          <rect x="7" y="3" width="10" height="4" fill={visual.hairFill} />
          <rect x="6" y="5" width="2" height="5" fill={visual.hairFill} />
          <rect x="16" y="5" width="2" height="5" fill={visual.hairFill} />
          <rect x="9" y="4" width="2" height="1" fill={hairShade} />
          <rect x="13" y="4" width="2" height="1" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "long_straight" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="5" y="6" width="2" height="13" fill={visual.hairFill} />
          <rect x="17" y="6" width="2" height="13" fill={visual.hairFill} />
          <rect x="5" y="17" width="2" height="2" fill={hairShade} />
          <rect x="17" y="17" width="2" height="2" fill={hairShade} />
          <rect x="8" y="6" width="3" height="1" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "long_wavy" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="5" y="6" width="2" height="5" fill={visual.hairFill} />
          <rect x="4" y="10" width="2" height="4" fill={visual.hairFill} />
          <rect x="5" y="14" width="2" height="5" fill={visual.hairFill} />
          <rect x="17" y="6" width="2" height="5" fill={visual.hairFill} />
          <rect x="18" y="10" width="2" height="4" fill={visual.hairFill} />
          <rect x="17" y="14" width="2" height="5" fill={visual.hairFill} />
          <rect x="9" y="6" width="6" height="1" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "long_curly" && (
        <>
          <rect x="5" y="2" width="14" height="5" fill={ink} />
          <rect x="6" y="3" width="12" height="4" fill={visual.hairFill} />
          <rect x="4" y="5" width="3" height="13" fill={visual.hairFill} />
          <rect x="17" y="5" width="3" height="13" fill={visual.hairFill} />
          <rect x="8" y="4" width="2" height="1" fill={hairShade} />
          <rect x="14" y="4" width="2" height="1" fill={hairShade} />
          <rect x="5" y="9" width="1" height="2" fill={hairShade} />
          <rect x="5" y="14" width="1" height="2" fill={hairShade} />
          <rect x="18" y="9" width="1" height="2" fill={hairShade} />
          <rect x="18" y="14" width="1" height="2" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "twin_tails" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="6" y="6" width="1" height="4" fill={visual.hairFill} />
          <rect x="17" y="6" width="1" height="4" fill={visual.hairFill} />
          <rect x="4" y="7" width="1" height="1" fill={visual.outfitFill} />
          <rect x="19" y="7" width="1" height="1" fill={visual.outfitFill} />
          <rect x="3" y="9" width="2" height="7" fill={visual.hairFill} />
          <rect x="19" y="9" width="2" height="7" fill={visual.hairFill} />
        </>
      )}
      {effectiveHairStyle === "braids" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="5" y="6" width="2" height="13" fill={ink} />
          <rect x="17" y="6" width="2" height="13" fill={ink} />
          <rect x="5" y="7" width="2" height="2" fill={visual.hairFill} />
          <rect x="5" y="10" width="2" height="2" fill={visual.hairFill} />
          <rect x="5" y="13" width="2" height="2" fill={visual.hairFill} />
          <rect x="5" y="16" width="2" height="2" fill={visual.hairFill} />
          <rect x="5" y="9" width="2" height="1" fill={hairShade} />
          <rect x="5" y="12" width="2" height="1" fill={hairShade} />
          <rect x="5" y="15" width="2" height="1" fill={hairShade} />
          <rect x="5" y="18" width="2" height="1" fill={visual.outfitFill} />
          <rect x="17" y="7" width="2" height="2" fill={visual.hairFill} />
          <rect x="17" y="10" width="2" height="2" fill={visual.hairFill} />
          <rect x="17" y="13" width="2" height="2" fill={visual.hairFill} />
          <rect x="17" y="16" width="2" height="2" fill={visual.hairFill} />
          <rect x="17" y="9" width="2" height="1" fill={hairShade} />
          <rect x="17" y="12" width="2" height="1" fill={hairShade} />
          <rect x="17" y="15" width="2" height="1" fill={hairShade} />
          <rect x="17" y="18" width="2" height="1" fill={visual.outfitFill} />
        </>
      )}
      {effectiveHairStyle === "bun" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="6" y="6" width="1" height="3" fill={visual.hairFill} />
          <rect x="17" y="6" width="1" height="3" fill={visual.hairFill} />
          <rect x="9" y="6" width="6" height="1" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "side_swept" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="7" y="6" width="6" height="2" fill={visual.hairFill} />
          <rect x="7" y="7" width="3" height="1" fill={hairShade} />
          <rect x="6" y="6" width="1" height="7" fill={visual.hairFill} />
          <rect x="17" y="6" width="1" height="6" fill={visual.hairFill} />
        </>
      )}
      {effectiveHairStyle === "undercut" && (
        <>
          <rect x="7" y="1" width="10" height="5" fill={ink} />
          <rect x="8" y="2" width="8" height="4" fill={visual.hairFill} />
          <rect x="8" y="2" width="4" height="1" fill={hairShade} />
          <rect x="6" y="5" width="1" height="3" fill={hairShade} />
          <rect x="17" y="5" width="1" height="3" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "afro" && (
        <>
          <rect x="5" y="2" width="14" height="5" fill={visual.hairFill} />
          <rect x="4" y="4" width="3" height="6" fill={visual.hairFill} />
          <rect x="17" y="4" width="3" height="6" fill={visual.hairFill} />
          <rect x="8" y="3" width="2" height="1" fill={hairShade} />
          <rect x="14" y="3" width="2" height="1" fill={hairShade} />
          <rect x="5" y="6" width="1" height="2" fill={hairShade} />
          <rect x="18" y="6" width="1" height="2" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "long_ponytail" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="6" y="6" width="1" height="4" fill={visual.hairFill} />
          <rect x="7" y="6" width="4" height="1" fill={hairShade} />
        </>
      )}
      {effectiveHairStyle === "half_up" && (
        <>
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="3" fill={visual.hairFill} />
          <rect x="5" y="6" width="2" height="12" fill={visual.hairFill} />
          <rect x="17" y="6" width="2" height="12" fill={visual.hairFill} />
          <rect x="10" y="3" width="4" height="1" fill={visual.outfitFill} />
        </>
      )}
      {effectiveHairStyle === "dreads" && (
        <>
          <rect x="6" y="2" width="12" height="5" fill={ink} />
          <rect x="7" y="3" width="2" height="4" fill={visual.hairFill} />
          <rect x="10" y="3" width="2" height="4" fill={visual.hairFill} />
          <rect x="13" y="3" width="2" height="4" fill={visual.hairFill} />
          <rect x="16" y="3" width="1" height="4" fill={visual.hairFill} />
          <rect x="5" y="6" width="2" height="13" fill={visual.hairFill} />
          <rect x="17" y="6" width="2" height="13" fill={visual.hairFill} />
          <rect x="5" y="9" width="2" height="1" fill={hairShade} />
          <rect x="5" y="13" width="2" height="1" fill={hairShade} />
          <rect x="5" y="17" width="2" height="1" fill={hairShade} />
          <rect x="17" y="9" width="2" height="1" fill={hairShade} />
          <rect x="17" y="13" width="2" height="1" fill={hairShade} />
          <rect x="17" y="17" width="2" height="1" fill={hairShade} />
        </>
      )}

      {/* Olhos estilo RPG 16-bit (visíveis quando não usa capacete fechado) */}
      {!hasFullHelmet && (
        <g
          className={
            !isCelebrating && status === "IDLE" ? "office-anim-blink" : undefined
          }
        >
          <rect x="8" y="9" width="2" height="2" fill={ink} />
          <rect x="14" y="9" width="2" height="2" fill={ink} />
          <rect x="8" y="9" width="1" height="1" fill={eyeWhite} />
          <rect x="14" y="9" width="1" height="1" fill={eyeWhite} />
        </g>
      )}

      {/* Slot independente de Óculos (sobreposto apenas pelo capacete) */}
      {!hasFullHelmet && visual.eyewear === "round_glasses" && (
        <g data-avatar-eyewear-layer="round_glasses">
          <rect x="7" y="8" width="4" height="1" fill={ink} />
          <rect x="7" y="11" width="4" height="1" fill={ink} />
          <rect x="7" y="9" width="1" height="2" fill={ink} />
          <rect x="10" y="9" width="1" height="2" fill={ink} />
          <rect x="13" y="8" width="4" height="1" fill={ink} />
          <rect x="13" y="11" width="4" height="1" fill={ink} />
          <rect x="13" y="9" width="1" height="2" fill={ink} />
          <rect x="16" y="9" width="1" height="2" fill={ink} />
          <rect x="11" y="9" width="2" height="1" fill={ink} />
          <rect x="8" y="9" width="2" height="2" fill={eyeWhite} opacity="0.25" />
          <rect x="14" y="9" width="2" height="2" fill={eyeWhite} opacity="0.25" />
        </g>
      )}
      {!hasFullHelmet && visual.eyewear === "square_glasses" && (
        <g data-avatar-eyewear-layer="square_glasses">
          <rect x="6" y="8" width="5" height="1" fill={ink} />
          <rect x="6" y="11" width="5" height="1" fill={ink} />
          <rect x="6" y="9" width="1" height="2" fill={ink} />
          <rect x="10" y="9" width="1" height="2" fill={ink} />
          <rect x="13" y="8" width="5" height="1" fill={ink} />
          <rect x="13" y="11" width="5" height="1" fill={ink} />
          <rect x="13" y="9" width="1" height="2" fill={ink} />
          <rect x="17" y="9" width="1" height="2" fill={ink} />
          <rect x="11" y="8" width="2" height="1" fill={ink} />
          <rect x="7" y="9" width="1" height="1" fill={eyeWhite} opacity="0.45" />
          <rect x="14" y="9" width="1" height="1" fill={eyeWhite} opacity="0.45" />
        </g>
      )}
      {!hasFullHelmet && visual.eyewear === "safety_shades" && (
        <g data-avatar-eyewear-layer="safety_shades">
          <rect x="7" y="8" width="4" height="3" fill={ink} opacity="0.88" />
          <rect x="13" y="8" width="4" height="3" fill={ink} opacity="0.88" />
          <rect x="8" y="9" width="2" height="1" fill="var(--primary)" opacity="0.7" />
          <rect x="14" y="9" width="2" height="1" fill="var(--primary)" opacity="0.7" />
          <rect x="11" y="9" width="2" height="1" fill={ink} />
        </g>
      )}
      {!hasFullHelmet && visual.eyewear === "aviator_shades" && (
        <g data-avatar-eyewear-layer="aviator_shades">
          <rect x="7" y="8" width="10" height="1" fill="var(--amber)" />
          <rect x="7" y="9" width="4" height="3" fill={ink} />
          <rect x="13" y="9" width="4" height="3" fill={ink} />
          <rect x="8" y="9" width="1" height="1" fill={eyeWhite} opacity="0.6" />
          <rect x="9" y="10" width="1" height="1" fill={eyeWhite} opacity="0.35" />
          <rect x="14" y="9" width="1" height="1" fill={eyeWhite} opacity="0.6" />
          <rect x="15" y="10" width="1" height="1" fill={eyeWhite} opacity="0.35" />
        </g>
      )}
      {!hasFullHelmet && visual.eyewear === "welding_goggles" && (
        <g data-avatar-eyewear-layer="welding_goggles">
          <rect x="6" y="8" width="5" height="4" fill="var(--amber)" />
          <rect x="13" y="8" width="5" height="4" fill="var(--amber)" />
          <rect x="7" y="9" width="3" height="2" fill="var(--warning)" />
          <rect x="14" y="9" width="3" height="2" fill="var(--warning)" />
          <rect x="8" y="9" width="1" height="1" fill={eyeWhite} opacity="0.85" />
          <rect x="15" y="9" width="1" height="1" fill={eyeWhite} opacity="0.85" />
          <rect x="11" y="9" width="2" height="2" fill={ink} />
        </g>
      )}
      {!hasFullHelmet && visual.eyewear === "vr_visor" && (
        <g data-avatar-eyewear-layer="vr_visor">
          <rect x="6" y="8" width="12" height="4" fill={ink} />
          <rect x="7" y="9" width="10" height="2" fill="var(--primary)" />
          <rect x="8" y="9" width="4" height="1" fill={eyeWhite} opacity="0.8" />
          <rect x="6" y="9" width="1" height="2" fill="var(--magenta)" />
          <rect x="17" y="9" width="1" height="2" fill="var(--magenta)" />
        </g>
      )}

      {/* Slot independente de Cabeça: Gorro / Touca */}
      {visual.headgear === "beanie" && (
        <g data-avatar-headgear-layer="beanie">
          <rect x="6" y="2" width="12" height="5" fill={ink} />
          <rect x="7" y="3" width="10" height="3" fill={visual.outfitFill} />
          <rect x="6" y="5" width="12" height="2" fill={outfitShade} />
          <rect x="8" y="5" width="1" height="2" fill={ink} opacity="0.35" />
          <rect x="11" y="5" width="1" height="2" fill={ink} opacity="0.35" />
          <rect x="14" y="5" width="1" height="2" fill={ink} opacity="0.35" />
        </g>
      )}

      {/* Slot independente de Cabeça: Viseira Esportiva */}
      {visual.headgear === "sport_visor" && (
        <g data-avatar-headgear-layer="sport_visor">
          <rect x="6" y="5" width="12" height="2" fill={ink} />
          <rect x="7" y="5" width="10" height="1" fill={visual.outfitFill} />
          <rect x="5" y="6" width="15" height="2" fill={ink} />
          <rect x="6" y="6" width="13" height="1" fill={eyeWhite} opacity="0.9" />
        </g>
      )}

      {/* Slot independente de Cabeça: Tiara / Laço */}
      {visual.headgear === "hair_bow" && (
        <g data-avatar-headgear-layer="hair_bow">
          <rect x="7" y="2" width="4" height="3" fill={ink} />
          <rect x="13" y="2" width="4" height="3" fill={ink} />
          <rect x="8" y="3" width="3" height="1" fill="var(--magenta)" />
          <rect x="13" y="3" width="3" height="1" fill="var(--magenta)" />
          <rect x="11" y="2" width="2" height="3" fill={eyeWhite} />
        </g>
      )}

      {/* Slot independente de Cabeça: Bandana Esportiva */}
      {visual.headgear === "headband" && (
        <g data-avatar-headgear-layer="headband">
          <rect x="6" y="5" width="12" height="2" fill={ink} />
          <rect x="7" y="6" width="10" height="1" fill={visual.outfitFill} />
          <rect x="18" y="6" width="2" height="2" fill={visual.outfitFill} />
          <rect x="19" y="8" width="2" height="1" fill={outfitShade} />
        </g>
      )}

      {/* Slot independente de Cabeça: Óculos na Testa */}
      {visual.headgear === "forehead_goggles" && (
        <g data-avatar-headgear-layer="forehead_goggles">
          <rect x="6" y="4" width="12" height="3" fill={ink} />
          <rect x="7" y="5" width="4" height="2" fill="var(--primary)" />
          <rect x="13" y="5" width="4" height="2" fill="var(--primary)" />
          <rect x="8" y="5" width="1" height="1" fill={eyeWhite} opacity="0.85" />
          <rect x="14" y="5" width="1" height="1" fill={eyeWhite} opacity="0.85" />
          <rect x="11" y="5" width="2" height="1" fill="var(--amber)" />
        </g>
      )}

      {/* Slot independente de Cabeça: Fone Over-Ear */}
      {visual.headgear === "studio_headphones" && (
        <g data-avatar-headgear-layer="studio_headphones">
          <rect x="6" y="2" width="12" height="2" fill={ink} />
          <rect x="7" y="3" width="10" height="1" fill="var(--purple)" />
          <rect x="4" y="7" width="2" height="5" fill={ink} />
          <rect x="4" y="8" width="2" height="3" fill="var(--magenta)" />
          <rect x="18" y="7" width="2" height="5" fill={ink} />
          <rect x="18" y="8" width="2" height="3" fill="var(--magenta)" />
        </g>
      )}

      {/* Slot independente de Cabeça: Boné da Equipe */}
      {visual.headgear === "team_cap" && (
        <g data-avatar-headgear-layer="team_cap">
          <rect x="6" y="3" width="12" height="4" fill={ink} />
          <rect x="7" y="4" width="10" height="2" fill={visual.outfitFill} />
          <rect x="10" y="4" width="3" height="1" fill={eyeWhite} opacity="0.9" />
          <rect x="5" y="6" width="15" height="2" fill={ink} />
          <rect x="6" y="6" width="13" height="1" fill={outfitShade} />
        </g>
      )}

      {/* Slot independente de Cabeça: Fone Headset de Pit-Wall */}
      {visual.headgear === "pit_headset" && (
        <g data-avatar-headgear-layer="pit_headset">
          <rect x="6" y="3" width="12" height="1" fill={ink} />
          <rect x="7" y="3" width="10" height="1" fill="var(--primary)" />
          <rect x="4" y="7" width="2" height="5" fill={ink} />
          <rect x="5" y="8" width="1" height="3" fill="var(--primary)" />
          <rect x="18" y="7" width="2" height="5" fill={ink} />
          <rect x="18" y="8" width="1" height="3" fill="var(--primary)" />
          <rect x="5" y="12" width="4" height="1" fill={ink} />
          <rect x="8" y="12" width="1" height="1" fill="var(--amber)" />
        </g>
      )}

      {/* Slot independente de Cabeça: Capacete de Corrida (sobrepõe cabelo e óculos) */}
      {visual.headgear === "racing_helmet" && (
        <g data-avatar-headgear-layer="racing_helmet">
          <rect x="5" y="3" width="14" height="11" fill={ink} />
          <rect x="6" y="4" width="12" height="9" fill={visual.outfitFill} />
          <rect x="11" y="4" width="2" height="3" fill={eyeWhite} opacity="0.9" />
          <rect x="6" y="7" width="12" height="4" fill={ink} />
          <rect x="7" y="8" width="10" height="2" fill="var(--primary)" opacity="0.85" />
          <rect x="8" y="8" width="3" height="1" fill={eyeWhite} opacity="0.8" />
          <rect x="7" y="12" width="10" height="1" fill={outfitShade} />
        </g>
      )}

      {/* Slot independente de Cabeça: Capacete Campeão Dourado (sobrepõe cabelo e óculos) */}
      {visual.headgear === "champion_helmet" && (
        <g data-avatar-headgear-layer="champion_helmet">
          <rect x="5" y="3" width="14" height="11" fill={ink} />
          <rect x="6" y="4" width="12" height="9" fill="var(--amber)" />
          <rect x="11" y="4" width="2" height="3" fill={eyeWhite} />
          <rect x="6" y="7" width="12" height="4" fill={ink} />
          <rect x="7" y="8" width="10" height="2" fill="var(--primary)" />
          <rect x="8" y="8" width="4" height="1" fill={eyeWhite} opacity="0.9" />
          <rect x="7" y="12" width="10" height="1" fill="var(--warning)" />
          <rect x="11" y="2" width="2" height="1" fill="var(--amber)" />
        </g>
      )}

      {/* Boca / Expressão (quando não usa capacete fechado) */}
      {!hasFullHelmet &&
        (isCelebrating ? (
          <>
            <rect x="9" y="11" width="1" height="1" fill={ink} />
            <rect x="10" y="12" width="4" height="1" fill={ink} />
            <rect x="14" y="11" width="1" height="1" fill={ink} />
            <rect x="11" y="11" width="2" height="1" fill="var(--success)" />
          </>
        ) : status === "OVERDUE" ? (
          <>
            <rect x="10" y="12" width="4" height="1" fill="var(--destructive)" />
            <g className="office-anim-sweat">
              <rect x="16" y="7" width="2" height="3" fill="var(--primary)" />
              <rect x="16" y="7" width="1" height="1" fill={eyeWhite} opacity="0.85" />
            </g>
          </>
        ) : status === "WORKING" ? (
          <rect x="11" y="12" width="2" height="1" fill={ink} opacity="0.75" />
        ) : (
          <>
            <rect x="10" y="11" width="1" height="1" fill={ink} opacity="0.7" />
            <rect x="11" y="12" width="2" height="1" fill={ink} opacity="0.7" />
            <rect x="13" y="11" width="1" height="1" fill={ink} opacity="0.7" />
          </>
        ))}

      {/* Destaque Especial (Destaque da Semana): Coroa ou Estrela discreta */}
      {visual.weeklyHighlight === "crown" && (
        <g data-avatar-highlight-layer="crown">
          <rect x="8" y="0" width="1" height="2" fill="var(--amber)" />
          <rect x="11" y="0" width="2" height="2" fill="var(--amber)" />
          <rect x="15" y="0" width="1" height="2" fill="var(--amber)" />
          <rect x="8" y="1" width="8" height="2" fill="var(--warning)" />
          <rect x="9" y="2" width="6" height="1" fill="var(--amber)" />
        </g>
      )}
      {visual.weeklyHighlight === "star" && (
        <g data-avatar-highlight-layer="star">
          <rect x="11" y="0" width="2" height="3" fill="var(--amber)" />
          <rect x="10" y="1" width="4" height="1" fill="var(--amber)" />
          <rect x="11" y="1" width="2" height="1" fill={eyeWhite} opacity="0.8" />
        </g>
      )}

      {/* Caneca de café na mão quando disponível (IDLE) */}
      {!isCelebrating && status === "IDLE" && (
        <>
          <rect x="18" y="16" width="4" height="4" fill={ink} />
          <rect x="19" y="17" width="2" height="2" fill="var(--amber)" />
          <g className="office-anim-steam">
            <rect x="19" y="14" width="1" height="2" fill={eyeWhite} opacity="0.7" />
            <rect x="20" y="13" width="1" height="1" fill={eyeWhite} opacity="0.55" />
          </g>
        </>
      )}
    </svg>
  );
}
