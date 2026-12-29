import { useEffect, useState } from "react";

const INITIAL_HOUSES = [
  { id: "house-blue", name: "Blue House", color: "#2563EB", description: "Unity, knowledge, and teamwork.", status: "Active" },
  { id: "house-red", name: "Red House", color: "#DC2626", description: "Courage, energy, and sportsmanship.", status: "Active" },
  { id: "house-yellow", name: "Yellow House", color: "#CA8A04", description: "Creativity, optimism, and leadership.", status: "Active" },
  { id: "house-green", name: "Green House", color: "#16A34A", description: "Growth, harmony, and responsibility.", status: "Active" },
];

const INITIAL_CLUBS = [
  { id: "club-art", name: "Art Club", color: "#9333EA", description: "Drawing, painting, and craft activities.", status: "Active" },
  { id: "club-chess", name: "Chess Club", color: "#1D4ED8", description: "Strategy games and inter-school tournaments.", status: "Active" },
  { id: "club-music", name: "Music Club", color: "#0D9488", description: "Vocal and instrumental training.", status: "Active" },
  { id: "club-dance", name: "Dance Club", color: "#DB2777", description: "Classical, folk, and contemporary dance.", status: "Active" },
  { id: "club-sports", name: "Sports Club", color: "#EA580C", description: "Athletics, football, cricket, and indoor games.", status: "Active" },
];

const CLUB_COLOR_POOL = ["#9333EA", "#1D4ED8", "#0D9488", "#DB2777", "#EA580C", "#4F46E5", "#15803D"];

// Initial allocations matching the SIS Student Directory demo records
const INITIAL_ALLOCATIONS = {
  "sis-stu-001": { houseId: "", clubIds: ["club-art", "club-chess"], updatedAt: "2026-04-20" },
  "sis-stu-002": { houseId: "", clubIds: ["club-music"], updatedAt: "2026-04-20" },
  "sis-stu-003": { houseId: "house-blue", clubIds: ["club-chess"], updatedAt: "2026-04-18" },
  "sis-stu-004": { houseId: "house-red", clubIds: ["club-art", "club-dance"], updatedAt: "2026-04-18" },
  "sis-stu-005": { houseId: "house-yellow", clubIds: [], updatedAt: "2026-04-19" },
  "sis-stu-006": { houseId: "house-green", clubIds: ["club-art"], updatedAt: "2026-04-21" },
  "sis-stu-007": { houseId: "house-blue", clubIds: ["club-sports"], updatedAt: "2026-04-21" },
  "sis-stu-008": { houseId: "house-green", clubIds: ["club-music", "club-dance"], updatedAt: "2026-04-21" },
};

let state = {
  houses: INITIAL_HOUSES.map((h) => ({ ...h })),
  clubs: INITIAL_CLUBS.map((c) => ({ ...c })),
  allocations: Object.fromEntries(
    Object.entries(INITIAL_ALLOCATIONS).map(([k, v]) => [k, { houseId: v.houseId, clubIds: [...v.clubIds], updatedAt: v.updatedAt }])
  ),
};

const listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function useHouseClubStore() {
  const [snapshot, setSnapshot] = useState(state);
  useEffect(() => {
    listeners.add(setSnapshot);
    return () => listeners.delete(setSnapshot);
  }, []);
  return snapshot;
}

export function getStudentHouseAndClubs(studentId) {
  const alloc = state.allocations[String(studentId)] || { houseId: "", clubIds: [], updatedAt: "" };
  const house = state.houses.find((h) => h.id === alloc.houseId) || null;
  const clubs = alloc.clubIds
    .map((id) => state.clubs.find((c) => c.id === id))
    .filter(Boolean);
  return { house, clubs, updatedAt: alloc.updatedAt };
}

export function createHouse({ name, color, description = "", status = "Active" }) {
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new Error("House name is required.");
  if (state.houses.some((h) => h.name.toLowerCase() === cleanName.toLowerCase())) {
    throw new Error(`House "${cleanName}" already exists.`);
  }
  const house = {
    id: `house-${Date.now()}`,
    name: cleanName,
    color: color || "#2563EB",
    description: String(description || "").trim(),
    status: status === "Inactive" ? "Inactive" : "Active",
  };
  state = { ...state, houses: [...state.houses, house] };
  notify();
  return house;
}

export function updateHouse(id, { name, color, description = "", status = "Active" }) {
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new Error("House name is required.");
  if (state.houses.some((h) => h.id !== id && h.name.toLowerCase() === cleanName.toLowerCase())) {
    throw new Error(`House "${cleanName}" already exists.`);
  }
  state = {
    ...state,
    houses: state.houses.map((h) =>
      h.id === id
        ? {
            ...h,
            name: cleanName,
            color: color || h.color,
            description: String(description || "").trim(),
            status: status === "Inactive" ? "Inactive" : "Active",
          }
        : h
    ),
  };
  notify();
}

export function toggleHouseStatus(id) {
  state = {
    ...state,
    houses: state.houses.map((h) =>
      h.id === id ? { ...h, status: h.status === "Active" ? "Inactive" : "Active" } : h
    ),
  };
  notify();
}

export function createClub({ name, description = "", status = "Active" }) {
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new Error("Club name is required.");
  if (state.clubs.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
    throw new Error(`Club "${cleanName}" already exists.`);
  }
  const color = CLUB_COLOR_POOL[state.clubs.length % CLUB_COLOR_POOL.length];
  const club = {
    id: `club-${Date.now()}`,
    name: cleanName,
    color,
    description: String(description || "").trim(),
    status: status === "Inactive" ? "Inactive" : "Active",
  };
  state = { ...state, clubs: [...state.clubs, club] };
  notify();
  return club;
}

export function updateClub(id, { name, description = "", status = "Active" }) {
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new Error("Club name is required.");
  if (state.clubs.some((c) => c.id !== id && c.name.toLowerCase() === cleanName.toLowerCase())) {
    throw new Error(`Club "${cleanName}" already exists.`);
  }
  state = {
    ...state,
    clubs: state.clubs.map((c) =>
      c.id === id
        ? {
            ...c,
            name: cleanName,
            description: String(description || "").trim(),
            status: status === "Inactive" ? "Inactive" : "Active",
          }
        : c
    ),
  };
  notify();
}

export function toggleClubStatus(id) {
  state = {
    ...state,
    clubs: state.clubs.map((c) =>
      c.id === id ? { ...c, status: c.status === "Active" ? "Inactive" : "Active" } : c
    ),
  };
  notify();
}

export function saveHouseClubAllocations(updates = {}) {
  const today = new Date().toISOString().slice(0, 10);
  const nextAllocations = { ...state.allocations };
  Object.entries(updates).forEach(([studentId, val]) => {
    nextAllocations[String(studentId)] = {
      houseId: val.houseId || "",
      clubIds: Array.from(new Set(val.clubIds || [])),
      updatedAt: today,
    };
  });
  state = { ...state, allocations: nextAllocations };
  notify();
}
