import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { InventoryContainer } from "./_components/inventory-container";
import ProtectedRoute from "../../../../components/ProtectedRoute";
import { superAdminProductsApi } from "@/api";
import { getCookie } from "cookies-next/server";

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

async function getProductStats() {
  const value = (await cookies()).get("selectedBranchId")?.value;
  try {
    const response = await superAdminProductsApi.getProductStatsServer(value);
    return response.data;
  } catch (error) {
    console.error("Error fetching product stats:", error);
    return {
      totalProducts: 0,
      lowStockProducts: 0,
      totalValue: 0,
      outOfStockProducts: 0,
      categoriesCount: 0,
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
  // Fetch all data in parallel on the server
  const [products, categories, stats, { sales, pagination: salesPagination }] =
    await Promise.all([
      getProducts(),
      getCategories(),
      getProductStats(),
      getProductSales(),
    ]);

  const initialData = {
    products,
    categories,
    stats,
    sales,
    salesPagination,
  };

  return (
    <ProtectedRoute requiredRoles={["admin", "Super Admin"]}>
      <InventoryContainer initialData={initialData} />
    </ProtectedRoute>
  );
}
