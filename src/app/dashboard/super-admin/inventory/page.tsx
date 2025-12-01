import { cookies } from "next/headers";
import { InventoryContainer } from "./_components/inventory-container";
import ProtectedRoute from "../../../../components/ProtectedRoute";
import { superAdminProductsApi } from "@/api";
import { createServerApiService } from "@/api/serverApiService";
import { InventorySalesAnalytics } from "@/api/superAdminApi";

// Server-side data fetching functions
async function getProducts() {
  try {
    const response = await superAdminProductsApi.getProductsServer({
      limit: 20,
      page: 1,
    });

    return response.data;
  } catch (error) {
    console.error("Error fetching products:", error);
    return {
      products: [],
      totalCount: 0,
      currentPage: 1,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    };
  }
}

async function getCategories() {
  try {
    const response = await superAdminProductsApi.getCategoriesServer();
    return response.data.categories || [];
  } catch (error) {
    console.error("Error fetching categories:", error);
    return [];
  }
}

async function getInventoryAnalytics() {
  const cookieStore = await cookies();
  const selectedBranchId = cookieStore.get("selectedBranchId")?.value;

  try {
    const api = await createServerApiService();
    const queryParams = new URLSearchParams();

    if (selectedBranchId) {
      queryParams.append("branch", selectedBranchId);
    }

    // Get current month and year for default analytics
    const now = new Date();
    const currentMonth = String(now.getMonth() + 1);
    const currentYear = String(now.getFullYear());
    queryParams.append("month", currentMonth);
    queryParams.append("year", currentYear);

    const url = `/analytics/inventory-sales${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    
    // Add timeout to prevent hanging requests (10 seconds)
    const response = await Promise.race([
      api.get<{
        success: boolean;
        message: string;
        data: InventorySalesAnalytics;
      }>(url),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Request timeout")), 10000)
      ),
    ]);

      if (response.data.success && response.data.data) {
        const analytics = response.data.data;

        // Transform InventorySalesAnalytics to ProductStats format
        // Calculate out of stock products from low stock items (items with quantity 0)
        const outOfStockCount = analytics.productDetails?.lowStockItems
          ? (
              analytics.productDetails.lowStockItems as Array<{
                quantity?: number;
              }>
            ).filter((item) => item.quantity === 0).length
          : 0;

        return {
          totalProducts: analytics.inventory?.totalStock || 0,
          lowStockProducts: analytics.inventory?.lowStockAlert?.count || 0,
          totalValue: analytics.inventory?.totalStockValue || 0,
          outOfStockProducts: outOfStockCount,
          categoriesCount: 0, // Not available in analytics, keeping 0 for now
          analytics: analytics, // Pass full analytics for other components
        };
      }

      throw new Error("Failed to fetch inventory analytics");
  } catch (error) {
    console.error("Error fetching inventory analytics:", error);
    // Return default values instead of throwing to prevent page from failing to load
    return {
      totalProducts: 0,
      lowStockProducts: 0,
      totalValue: 0,
      outOfStockProducts: 0,
      categoriesCount: 0,
      analytics: null,
    };
  }
}

async function getProductSales() {
  try {
    const response = await superAdminProductsApi.getProductSalesServer({
      page: 1,
      limit: 5,
    });
    return {
      sales: response.data.data || [],
      pagination: response.data.pagination || {
        total_items: 0,
        current_page: 1,
        total_pages: 0,
        items_per_page: 5,
      },
    };
  } catch (error) {
    console.error("Error fetching sales:", error);
    return {
      sales: [],
      pagination: {
        total_items: 0,
        current_page: 1,
        total_pages: 0,
        items_per_page: 5,
      },
    };
  }
}

export default async function InventoryPage() {
  // Fetch all data in parallel on the server with timeout protection
  // Use Promise.allSettled to prevent one failure from blocking the entire page
  const results = await Promise.allSettled([
    getProducts(),
    getCategories(),
    getInventoryAnalytics(),
    getProductSales(),
  ]);

  // Extract results with fallbacks
  const products = results[0].status === 'fulfilled' ? results[0].value : {
    products: [],
    totalCount: 0,
    currentPage: 1,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  };

  const categories = results[1].status === 'fulfilled' ? results[1].value : [];

  const statsData = results[2].status === 'fulfilled' ? results[2].value : {
    totalProducts: 0,
    lowStockProducts: 0,
    totalValue: 0,
    outOfStockProducts: 0,
    categoriesCount: 0,
    analytics: null,
  };

  const salesResult = results[3].status === 'fulfilled' ? results[3].value : {
    sales: [],
    pagination: {
      total_items: 0,
      current_page: 1,
      total_pages: 0,
      items_per_page: 5,
    },
  };

  const { sales, pagination: salesPagination } = salesResult;

  // Extract stats and analytics from the response
  const { analytics, ...stats } = statsData;

  const initialData = {
    products,
    categories,
    stats,
    sales,
    salesPagination,
    analytics, // Pass analytics for components that need it
  };

  return (
    <ProtectedRoute requiredRoles={["admin", "Super Admin"]}>
      <InventoryContainer initialData={initialData} />
    </ProtectedRoute>
  );
}
