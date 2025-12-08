"use client";

import { create } from "zustand";

type ReportsFilterState = {
  branch: string; // Branch ID or "All Branches"
  year: string;
  month: string;
  day: string;
  type: string; // For transaction type filter
  setBranch: (branch: string) => void;
  setYear: (year: string) => void;
  setMonth: (month: string) => void;
  setDay: (day: string) => void;
  setType: (type: string) => void;
  resetFilters: () => void;
};

export const useReportsFilterStore = create<ReportsFilterState>((set) => ({
  branch: "All Branches",
  year: new Date().getFullYear().toString(),
  month: new Date().toLocaleString("default", { month: "long" }),
  day: new Date().toLocaleString("default", { weekday: "long" }),
  type: "All Types",
  setBranch: (branch) => set({ branch }),
  setYear: (year) => set({ year }),
  setMonth: (month) => set({ month }),
  setDay: (day) => set({ day }),
  setType: (type) => set({ type }),
  resetFilters: () =>
    set({
      branch: "All Branches",
      year: new Date().getFullYear().toString(),
      month: new Date().toLocaleString("default", { month: "long" }),
      day: new Date().toLocaleString("default", { weekday: "long" }),
      type: "All Types",
    }),
}));

