import React from 'react';
import { View } from 'react-native';
import { Carrot, Flower, FlowerLotus, FlowerTulip, Leaf, Orange, Pepper, Plant as PlantIcon, Sparkle } from 'phosphor-react-native';
import type { Plant } from '../domain/types';
import { colourOf } from '../domain/plants';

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
  const Icon = ICON[plant.id] || (plant.variantOf && ICON[plant.variantOf]) || PlantIcon, colour = colourOf(plant);
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: `${colour}22`, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={size * 0.52} color={colour} weight="regular" />
    </View>
  );
}
