import { describe, expect, it } from 'vitest';
import { ALL_CARDS } from './card-art';
import { portraitIds, sceneIds } from './card-scenes';

describe('card scenes', () => {
  it('gives every card a scene and has no scene without a card', () => {
    const scenes = new Set(sceneIds());
    const cards = new Set(ALL_CARDS.map((card) => card.id));
    expect(ALL_CARDS.filter((card) => !scenes.has(card.id)).map((card) => card.id)).toEqual([]);
    expect([...scenes].filter((id) => !cards.has(id))).toEqual([]);
  });

  it('gives every card a Higgsfield portrait and has no portrait without a card', () => {
    const portraits = new Set(portraitIds());
    const cards = new Set(ALL_CARDS.map((card) => card.id));
    expect(ALL_CARDS.filter((card) => !portraits.has(card.id)).map((card) => card.id)).toEqual([]);
    expect([...portraits].filter((id) => !cards.has(id))).toEqual([]);
  });
});
