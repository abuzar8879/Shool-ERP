import { MOCK_CLASSES } from "./mockDemoData.js";

export const CLASS_CAPACITY_STORAGE_KEY = "ps_demo_class_capacities_v1";

export function getClassCapacityData() {
  try {
    const saved = localStorage.getItem(CLASS_CAPACITY_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fall back to the configured demo classes when storage is unavailable.
  }
  return MOCK_CLASSES.map((item) => ({ ...item, sections: (item.sections || []).map((section) => ({ ...section })) }));
}

export function saveClassCapacityData(classes) {
  try {
    localStorage.setItem(CLASS_CAPACITY_STORAGE_KEY, JSON.stringify(classes));
  } catch {
    // Ignore storage errors and keep the current screen state usable.
  }
}
