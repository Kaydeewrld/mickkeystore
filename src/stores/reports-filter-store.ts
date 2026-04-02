"use client";

import { create } from "zustand";

type ReportsFilterState = {
  branch: string; // Branch ID or "All Branches"
  year: string;
  month: string;
  day: string;
  type: string; // For transaction type filter
  status: string; // For status filter
  category: string; // For category filter
  period: string; // For financial period filter
  startDate: string; // Custom start date
  endDate: string; // Custom end date
  setBranch: (branch: string) => void;
  setYear: (year: string) => void;
  setMonth: (month: string) => void;
  setDay: (day: string) => void;
  setType: (type: string) => void;
  setStatus: (status: string) => void;
  setCategory: (category: string) => void;
  setPeriod: (period: string) => void;
  setStartDate: (date: string) => void;
  setEndDate: (date: string) => void;
  resetFilters: () => void;
};

export const useReportsFilterStore = create<ReportsFilterState>((set) => ({
  branch: "All Branches",
  year: new Date().getFullYear().toString(),
  month: new Date().toLocaleString("default", { month: "long" }),
  day: new Date().toLocaleString("default", { weekday: "long" }),
  type: "All Types",
  status: "All Status",
  category: "All Categories",
  period: "month",
  startDate: "",
  endDate: "",
  setBranch: (branch) => set({ branch }),
  setYear: (year) => set({ year }),
  setMonth: (month) => set({ month }),
  setDay: (day) => set({ day }),
  setType: (type) => set({ type }),
  setStatus: (status) => set({ status }),
  setCategory: (category) => set({ category }),
  setPeriod: (period) => set({ period }),
  setStartDate: (startDate) => set({ startDate }),
  setEndDate: (endDate) => set({ endDate }),
  resetFilters: () =>
    set({
      branch: "All Branches",
      year: new Date().getFullYear().toString(),
      month: new Date().toLocaleString("default", { month: "long" }),
      day: new Date().toLocaleString("default", { weekday: "long" }),
      type: "All Types",
      status: "All Status",
      category: "All Categories",
      period: "month",
      startDate: "",
      endDate: "",
    }),
}));
