"use client";

import { Suspense } from "react";
import { InventoryContainer } from "./_components/inventory-container";
import ProtectedRoute from "../../../../components/ProtectedRoute";
import { Skeleton } from "@/components/ui/skeleton";

// Loading skeleton for the entire page
function InventoryPageSkeleton() {
  return (
    <div className="min-h-screen bg-background space-y-6 p-6">
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}

export default function InventoryPage() {
  return (
    <ProtectedRoute requiredRoles={["admin", "Super Admin"]}>
      <Suspense fallback={<InventoryPageSkeleton />}>
        <InventoryContainer />
      </Suspense>
    </ProtectedRoute>
  );
}
