import { describe, expect, it } from 'vitest';
import type { MenuItem, UserSettings } from '@/src/domain/menu-types';
import type { FilterSettings } from '@/src/services/filter-storage';

import { recommendMenu, recommendMenuByIntent } from '@/src/domain/menu-recommender';

describe('recommendMenuByIntent', () => {
  it('picks light menus for light intent first', () => {
    const result = recommendMenuByIntent({
      intent: 'light',
      menus: [
        { id: '1', name: '김밥', emoji: '🍙', intensityBand: 'light', category: 'korean', priceTier: 'budget', calories: 450, servingTags: ['solo'], timeTags: ['lunch'] },
        { id: '2', name: '삼겹살', emoji: '🥓', intensityBand: 'heavy', category: 'korean', priceTier: 'premium', calories: 900, servingTags: ['group'], timeTags: ['dinner'] },
      ],
      settings: {
        excludedMenuIds: [],
        enabledCategories: ['korean'],
        partySize: 'solo',
        autoTimeDetection: false,
        soundEnabled: true,
        hapticsEnabled: true,
        premiumUnlocked: false,
      },
      currentTimeTag: 'lunch',
      random: () => 0,
    });

    expect(result?.name).toBe('김밥');
  });

  it('falls back to the next available pool when the preferred band is empty', () => {
    const result = recommendMenuByIntent({
      intent: 'treat',
      menus: [
        { id: '1', name: '파스타', emoji: '🍝', intensityBand: 'medium', category: 'western', priceTier: 'standard', calories: 650, servingTags: ['solo'], timeTags: ['dinner'] },
      ],
      settings: {
        excludedMenuIds: [],
        enabledCategories: ['western'],
        partySize: 'solo',
        autoTimeDetection: false,
        soundEnabled: true,
        hapticsEnabled: true,
        premiumUnlocked: false,
      },
      currentTimeTag: 'lunch',
      random: () => 0,
    });

    expect(result?.name).toBe('파스타');
  });
});

describe('hard recommendation filters', () => {
  const base: MenuItem = {
    id: 'safe', name: '채소죽', emoji: '🥣', intensityBand: 'medium', category: 'korean',
    priceTier: 'budget', calories: 250, servingTags: ['duo'], timeTags: ['dinner'],
  };
  const settings: UserSettings = {
    excludedMenuIds: ['hidden'], enabledCategories: ['korean'], partySize: 'solo',
    autoTimeDetection: false, soundEnabled: true, hapticsEnabled: true, premiumUnlocked: false,
  };
  const filters: FilterSettings = {
    excludedIngredients: ['seafood'], preferredTastes: ['sweet'], priceTiers: ['budget'],
  };
  const excluded: MenuItem[] = [
    { ...base, id: 'seafood', name: '해물죽', intensityBand: 'light' },
    { ...base, id: 'premium', priceTier: 'premium', intensityBand: 'light' },
    { ...base, id: 'hidden', intensityBand: 'light' },
    { ...base, id: 'category', category: 'western', intensityBand: 'light' },
  ];
  const inputs = { settings, filters, currentTimeTag: 'lunch' as const, random: () => 0 };

  it('keeps all hard filters when changing bands and relaxing taste, time or serving preferences', () => {
    const menus = [...excluded, base];
    expect(recommendMenuByIntent({ ...inputs, intent: 'light', menus })?.id).toBe('safe');
    expect(recommendMenu({ ...inputs, intensityPercent: 10, menus })?.id).toBe('safe');
  });

  it('returns no recommendation if every candidate is excluded', () => {
    expect(recommendMenuByIntent({ ...inputs, intent: 'light', menus: excluded })).toBeNull();
    expect(recommendMenu({ ...inputs, intensityPercent: 10, menus: excluded })).toBeNull();
  });
});
