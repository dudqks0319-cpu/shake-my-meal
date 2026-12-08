import AsyncStorage from '@react-native-async-storage/async-storage';

import type { MenuCategory, UserSettings } from '@/src/domain/menu-types';

export const SETTINGS_STORAGE_KEY = 'shakeMyMeal:settings';
export const HISTORY_STORAGE_KEY = 'shakeMyMeal:history';
export const ONBOARDING_STORAGE_KEY = 'shakeMyMeal:onboarding';

export const DEFAULT_SETTINGS: UserSettings = {
  excludedMenuIds: [],
  enabledCategories: ['korean', 'chinese', 'japanese', 'western', 'snack', 'asian', 'dessert'],
  partySize: 'solo',
  autoTimeDetection: true,
  soundEnabled: true,
  hapticsEnabled: true,
  premiumUnlocked: false,
};

export function toggleCategory(categories: MenuCategory[], category: MenuCategory) {
  return categories.includes(category)
    ? categories.filter((item) => item !== category)
    : [...categories, category];
}

export function toggleExcludedMenuId(menuIds: string[], menuId: string) {
  return menuIds.includes(menuId)
    ? menuIds.filter((item) => item !== menuId)
    : [...menuIds, menuId];
}

export function shouldShowOnboarding(value: string | null) {
  return value !== 'done';
}

export async function loadSettings(requireRead = false) {
  let raw: string | null = null;

  try {
    raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
  } catch (error) {
    if (requireRead) throw error;
    return DEFAULT_SETTINGS;
  }

  if (!raw) {
    return DEFAULT_SETTINGS;
  }

  try {
    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(raw),
    } as UserSettings;
  } catch (error) {
    if (requireRead) throw error;
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: UserSettings) {
  try {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export async function readOnboardingState() {
  try {
    return await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function completeOnboarding() {
  try {
    await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'done');
    return true;
  } catch {
    return false;
  }
}
