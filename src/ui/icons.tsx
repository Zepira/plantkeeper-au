import React from 'react';
import { Image, View } from 'react-native';
import { Carrot, Flower, FlowerLotus, FlowerTulip, Leaf, Orange, Pepper, Plant as PlantIcon, Sparkle } from 'phosphor-react-native';
import type { Plant } from '../domain/types';
import { colourOf } from '../domain/plants';
import { type ArtStage, artFor } from '../domain/illustrations';
import { ART } from '../data/illustrations';

/* The plant illustrations (docs/ILLUSTRATIONS.md, ADR 0014): watercolour stickers by plant id, bundled images. */
const artOf = (id: string, variantOf?: string, stage?: ArtStage) => artFor(ART[id] ?? (variantOf ? ART[variantOf] : undefined), stage);

/** Whether a plant (or the plant it's a variety of) has an illustration. */
export const hasArt = (id: string, variantOf?: string) => artOf(id, variantOf) != null;

/**
 * How much bigger to draw a sticker than the line icon it stands in for: a sticker carries its white border and some
 * margin, so at the same box it reads smaller than an icon. It overflows its box, centred, and doesn't move the layout.
 */
export const ART_SCALE = 1.35;

/** A plant's illustration at a stage (the grown plant if that stage has none); null when it has no illustration yet. */
export function PlantArt({ id, variantOf, size, stage }: { id: string; variantOf?: string; size: number; stage?: ArtStage }) {
  const art = artOf(id, variantOf, stage);
  return art ? <Image source={art} style={{ width: size, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors /> : null;
}

/** PlantKeeper's logo: a watercolour tomato, eggplant and carrot (docs/ILLUSTRATIONS.md), cut out like the plants. */
const LOGO = require('../../assets/brand/logo.webp');
export function Logo({ size }: { size: number }) {
  return <Image source={LOGO} style={{ width: size, height: size }} resizeMode="contain" accessibilityLabel="PlantKeeper" accessibilityIgnoresInvertColors />;
}

/* Each plant gets a line icon in a soft tile of its own colour, as in the original's plant list. Phosphor icons (MIT). */
const ICON: Record<string, typeof PlantIcon> = {
  tomato: Orange, capsicum: Pepper, chilli: Pepper, carrot: Carrot, radish: Carrot, lettuce: Leaf, beans: PlantIcon, cucumber: PlantIcon,
  zucchini: PlantIcon, basil: Leaf, coriander: Leaf, mint: Leaf, parsley: Leaf, chives: Sparkle,
  marigold: Flower, zinnia: FlowerLotus, sunflower: Flower, nasturtium: FlowerTulip, cosmos: Flower, lavender: FlowerTulip,
};

/**
 * A plant's small picture wherever the app shows one: its illustration when it has one (ADR 0014), drawn a little larger
 * than the box so it reads at icon sizes; otherwise its line icon (its parent's for a variety, or a generic plant).
 */
export function PlantGlyph({ id, variantOf, size, color, weight = 'regular' }: { id: string; variantOf?: string; size: number; color: string; weight?: 'regular' | 'bold' }) {
  if (hasArt(id, variantOf)) {
    return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><PlantArt id={id} variantOf={variantOf} size={size * ART_SCALE} /></View>;
  }
  const Icon = ICON[id] || (variantOf && ICON[variantOf]) || PlantIcon;
  return <Icon size={size} color={color} weight={weight} />;
}

export function PlantTile({ plant, size = 40 }: { plant: Plant; size?: number }) {
  // Its illustration when there is one; otherwise its line icon in a tile of its colour.
  if (artOf(plant.id, plant.variantOf)) {
    return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><PlantArt id={plant.id} variantOf={plant.variantOf} size={size * 1.15} /></View>;
  }
  const Icon = ICON[plant.id] || (plant.variantOf && ICON[plant.variantOf]) || PlantIcon, colour = colourOf(plant);
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: `${colour}22`, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={size * 0.52} color={colour} weight="regular" />
    </View>
  );
}

/**
 * A plant drawn in its bed on the planner (ADR 0014): its illustration at its stage when it has one; otherwise a sprout
 * while it's a seedling and its own icon once it's grown.
 */
export function PlantSprite({ id, variantOf, size, color, seedling }: { id: string; variantOf?: string; size: number; color: string; seedling: boolean }) {
  if (artOf(id, variantOf, seedling ? 'seedling' : 'full')) return <PlantArt id={id} variantOf={variantOf} size={size} stage={seedling ? 'seedling' : 'full'} />;
  if (seedling) return <PlantIcon size={size} color={color} weight="regular" />;
  return <PlantGlyph id={id} variantOf={variantOf} size={size} color={color} weight="bold" />;
}
