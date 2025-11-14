import { Branch } from "@/api/branchesApi";

  // Helper function to get branch name from ID
export const getBranchName = (branchId: string, branches: Branch[]): string => {
  if (branchId === "All Branches") {
    return "All Branches";
  }
  const branch = branches.find((b) => b._id === branchId);
  return branch?.name || branchId; 
};