"use client";

import { create } from "zustand";

type BranchState = {
  selectedBranch: string;
  setSelectedBranch: (branch: string) => void;
  selectedBranchId: string;
  setSelectedBranchId: (branchId: string) => void;
};

export const useBranchStore = create<BranchState>((set) => ({
  selectedBranch: "All Branches",
  setSelectedBranch: (branch) => set({ selectedBranch: branch }),
  selectedBranchId: "",
  setSelectedBranchId: (branchId) => set({ selectedBranchId: branchId }),
}));

