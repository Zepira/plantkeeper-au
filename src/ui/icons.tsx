import React from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Carrot, Flower, FlowerLotus, FlowerTulip, Leaf, Orange, Pepper, Plant as PlantIcon, Sparkle } from 'phosphor-react-native';
import type { Plant } from '../domain/types';
import { colourOf } from '../domain/plants';
import { type ArtSet, type ArtStage, artFor } from '../domain/illustrations';
import artJson from '../data/illustrations.json';

/** The plant illustrations (docs/ILLUSTRATIONS.md), by plant id; empty until they're made. */
const ART = artJson as Record<string, ArtSet>;
const artOf = (id: string, variantOf?: string, stage?: ArtStage) => artFor(ART[id] ?? (variantOf ? ART[variantOf] : undefined), stage);

/** A plant's illustration at a stage (the grown plant if that stage has none); null when it has no illustration yet. */
export function PlantArt({ id, variantOf, size, stage }: { id: string; variantOf?: string; size: number; stage?: ArtStage }) {
  const xml = artOf(id, variantOf, stage);
  return xml ? <SvgXml xml={xml} width={size} height={size} /> : null;
}

/* Each plant gets a line icon in a soft tile of its own colour, as in the original's plant list. Phosphor icons (MIT). */
const ICON: Record<string, typeof PlantIcon> = {
  tomato: Orange, capsicum: Pepper, chilli: Pepper, carrot: Carrot, radish: Carrot, lettuce: Leaf, beans: PlantIcon, cucumber: PlantIcon,
  zucchini: PlantIcon, basil: Leaf, coriander: Leaf, mint: Leaf, parsley: Leaf, chives: Sparkle,
  marigold: Flower, zinnia: FlowerLotus, sunflower: Flower, nasturtium: FlowerTulip, cosmos: Flower, lavender: FlowerTulip,
};

/** A plant's line icon on its own (its parent's for a variety, or a generic plant). */
export function PlantGlyph({ id, variantOf, size, color, weight = 'regular' }: { id: string; variantOf?: string; size: number; color: string; weight?: 'regular' | 'bold' }) {
  const Icon = ICON[id] || (variantOf && ICON[variantOf]) || PlantIcon;
  return <Icon size={size} color={color} weight={weight} />;
}

export function PlantTile({ plant, size = 40 }: { plant: Plant; size?: number }) {
  // Its illustration when there is one; otherwise its line icon in a tile of its colour.
  if (artOf(plant.id, plant.variantOf)) {
    return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}><PlantArt id={plant.id} variantOf={plant.variantOf} size={size} /></View>;
  }
  const Icon = ICON[plant.id] || (plant.variantOf && ICON[plant.variantOf]) || PlantIcon, colour = colourOf(plant);
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: `${colour}22`, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={size * 0.52} color={colour} weight="regular" />
    </View>
  );
}

/**
 * A plant drawn in its bed on the planner (ADR 0013): its illustration at its stage when it has one; otherwise a sprout
 * while it's a seedling and its own icon once it's grown.
 */
export function PlantSprite({ id, variantOf, size, color, seedling }: { id: string; variantOf?: string; size: number; color: string; seedling: boolean }) {
  if (artOf(id, variantOf, seedling ? 'seedling' : 'full')) return <PlantArt id={id} variantOf={variantOf} size={size} stage={seedling ? 'seedling' : 'full'} />;
  if (seedling) return <PlantIcon size={size} color={color} weight="regular" />;
  return <PlantGlyph id={id} variantOf={variantOf} size={size} color={color} weight="bold" />;
}
