import type { IntensityBand, MealIntent, MenuItem, TimeTag, UserSettings } from '@/src/domain/menu-types';
import type { FilterSettings } from '@/src/services/filter-storage';
import { getDerivedIngredientTags, getDerivedTasteTags } from '@/src/domain/menu-tags';

function getIntensityBand(intensityPercent: number): IntensityBand {
  if (intensityPercent <= 30) {
    return 'light';
  }
  if (intensityPercent <= 70) {
    return 'medium';
  }
  return 'heavy';
}

export function getCurrentTimeTag(date = new Date()): TimeTag {
  const hour = date.getHours();

  if (hour < 11) {
    return 'breakfast';
  }
  if (hour < 16) {
    return 'lunch';
  }
  if (hour < 22) {
    return 'dinner';
  }
  return 'late-night';
}

type RecommendMenuInput = {
  intensityPercent: number;
  filters?: FilterSettings;
  menus: MenuItem[];
  settings: UserSettings;
  currentTimeTag: TimeTag;
  random?: () => number;
};

type RecommendMenuByIntentInput = {
  intent: MealIntent;
  menus: MenuItem[];
  settings: UserSettings;
  currentTimeTag: TimeTag;
  filters?: FilterSettings;
  random?: () => number;
};

function chooseRandomMenu(menus: MenuItem[], random = Math.random) {
  const index = Math.floor(random() * menus.length);
  return menus[index];
}

function allowedMenus(menus: MenuItem[], settings: UserSettings, filters?: FilterSettings) {
  return menus.filter((menu) =>
    settings.enabledCategories.includes(menu.category) &&
    !settings.excludedMenuIds.includes(menu.id) &&
    (!filters || (
      filters.priceTiers.includes(menu.priceTier) &&
      !getDerivedIngredientTags(menu).some((tag) => filters.excludedIngredients.includes(tag))
    ))
  );
}

function preferredPool(menus: MenuItem[], settings: UserSettings, time: TimeTag, filters?: FilterSettings) {
  const taste = filters?.preferredTastes.length
    ? menus.filter((menu) => getDerivedTasteTags(menu).some((tag) => filters.preferredTastes.includes(tag)))
    : menus;
  const serving = (pool: MenuItem[]) => pool.filter((menu) => menu.servingTags.includes(settings.partySize));
  const timely = (pool: MenuItem[]) => pool.filter((menu) => menu.timeTags.includes(time));
  return [timely(serving(taste)), serving(taste), taste, timely(serving(menus)), serving(menus), menus]
    .find((pool) => pool.length > 0);
}

export function recommendMenu({
  intensityPercent, menus, settings, currentTimeTag, filters, random = Math.random,
}: RecommendMenuInput): MenuItem | null {
  const allowed = allowedMenus(menus, settings, filters);
  const band = getIntensityBand(intensityPercent);
  const pool = preferredPool(allowed.filter((menu) => menu.intensityBand === band), settings, currentTimeTag, filters)
    ?? preferredPool(allowed, settings, currentTimeTag, filters);
  return pool ? chooseRandomMenu(pool, random) : null;
}

const intentBandPriority: Record<MealIntent, IntensityBand[]> = {
  light: ['light', 'medium', 'heavy'],
  full: ['medium', 'heavy', 'light'],
  treat: ['heavy', 'medium', 'light'],
};

export function recommendMenuByIntent({
  intent, menus, settings, currentTimeTag, filters, random = Math.random,
}: RecommendMenuByIntentInput): MenuItem | null {
  const allowed = allowedMenus(menus, settings, filters);
  for (const band of intentBandPriority[intent]) {
    const pool = preferredPool(allowed.filter((menu) => menu.intensityBand === band), settings, currentTimeTag, filters);
    if (pool) return chooseRandomMenu(pool, random);
  }
  return null;
}

export { getIntensityBand };
