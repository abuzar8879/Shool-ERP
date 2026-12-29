import { MOCK_CLASSES } from "./mockDemoData.js";

export const CLASS_CAPACITY_STORAGE_KEY = "ps_demo_class_capacities_v1";

function normalizeClass(item) {
  return {
    ...item,
    name: item.name || item.className || "",
    className: item.className || item.name || "",
    sections: (item.sections || []).map((section) => ({
      ...section,
      name: section.name || section.sectionName || "",
      sectionName: section.sectionName || section.name || "",
    })),
  };
}

export function getClassCapacityData() {
  try {
    const saved = localStorage.getItem(CLASS_CAPACITY_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed.map(normalizeClass);
    }
  } catch {
    // Fall back to the configured demo classes when storage is unavailable.
  }
  return MOCK_CLASSES.map(normalizeClass);
}

export function saveClassCapacityData(classes) {
  try {
    localStorage.setItem(CLASS_CAPACITY_STORAGE_KEY, JSON.stringify(classes));
  } catch {
    // Ignore storage errors and keep the current screen state usable.
  }
}
