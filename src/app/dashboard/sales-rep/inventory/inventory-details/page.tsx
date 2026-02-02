"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { useState, Suspense } from "react";
import { Edit, AlertCircle } from "lucide-react";
import Image from "next/image";
import { format } from "date-fns";
import { useProduct } from "@/hooks/useProduct";
import { ProductDetailsSkeleton } from "@/app/dashboard/accounting/inventory/inventory-details/_components/product-details-skeleton";

const ProductDetailsContent = () => {
  const searchParams = useSearchParams();
  const productId = searchParams?.get("id");
  const [activeTab, setActiveTab] = useState("Overview");

  const tabs = ["Overview", "Purchases", "History"];

  // Fetch product data
  const { product, loading, error } = useProduct(productId);

  // Helper functions
  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "MM/dd/yy");
    } catch {
      return dateString;
    }
  };

  // Calculate stock totals
  const totalOpeningStock =
    product?.stockLocation?.reduce(
      (sum, loc) => sum + (loc.openingQuantity || 0),
      0
    ) || 0;

  const totalClosingStock =
    product?.stockLocation?.reduce(
      (sum, loc) => sum + (loc.closingQuantity || 0),
      0
    ) || 0;

  const pendingStock = totalOpeningStock - totalClosingStock;

  // Loading state
  if (loading) {
    return (
      <div className="bg-card rounded-lg shadow-sm border border-border">
        <ProductDetailsSkeleton />
      </div>
    );
  }

  // Error state
  if (error || !product) {
    return (
      <div className="bg-card rounded-lg shadow-sm border border-border p-8">
        <div className="flex flex-col items-center justify-center text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {error || "Product not found"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {error || "The product you are looking for does not exist."}
          </p>
          <Link
            href="/dashboard/accounting/inventory"
            className="text-[#E866B7] hover:text-pink-600 font-medium"
          >
            ← Back to Inventory
          </Link>
        </div>
      </div>
    );
  }

  // Split IMEI/SKU by comma for display
  const imeiSkuList =
    product.productUnits.length > 0 ? product.productUnits?.map((productUnit) => productUnit.imei) : [];

  const renderTabContent = () => {
    switch (activeTab) {
      case "Overview":
        return (
          <div className="space-y-6">
            {/* Primary Details */}
            <div>
              <h3 className="text-base lg:text-lg font-semibold text-foreground mb-3 lg:mb-4">
                Primary Details
              </h3>
              <div className="space-y-3 lg:space-y-4">
                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <div>
                    <span className="text-muted-foreground text-sm block">
                      Product name
                    </span>
                  </div>
                  <div className="text-foreground capitalize font-medium">
                    {product.itemName}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <span className="text-muted-foreground text-sm block mb-1">
                    IMEI/SKU
                  </span>
                  <div className="text-blue-500 text-sm break-all">
                    {imeiSkuList?.length > 0 ? (
                      <>
                        {imeiSkuList?.slice(0, 4).join(", ")}
                        {imeiSkuList?.length > 4 && (
                          <>
                            <br className="hidden sm:block" />
                            <span className="block sm:inline">
                              {" "}
                              {imeiSkuList?.slice(4).join(", ")}
                            </span>
                          </>
                        )}
                      </>
                    ) : (
                      "N/A"
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <span className="text-muted-foreground text-sm block">
                    Product category
                  </span>
                  <div className="text-foreground font-medium">
                    {product.category?.name || "N/A"}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <span className="text-muted-foreground text-sm block">
                    Input Date
                  </span>
                  <div className="text-foreground font-medium">
                    {formatDate(product.createdAt)}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <span className="text-muted-foreground text-sm block">
                    Quantity
                  </span>
                  <div className="text-foreground font-medium">
                    {totalClosingStock}
                  </div>
                </div>
              </div>
            </div>

            {/* Supplier Details */}
            <div>
              <h3 className="text-base lg:text-lg font-semibold text-foreground mb-3 lg:mb-4">
                Supplier Details
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 lg:gap-4 mb-2">
                <span className="text-muted-foreground text-sm block">
                  Supplier name
                </span>
                <div className="text-muted-foreground font-medium">
                  {product.vendor?.name || "N/A"}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 lg:gap-4">
                <span className="text-muted-foreground text-sm block">
                  Contact Number
                </span>
                <div className="text-muted-foreground font-medium">
                  {product.vendor?.phone_number || "N/A"}
                </div>
              </div>
            </div>

            {/* Stock Locations */}
            <div>
              <h3 className="text-base lg:text-lg font-semibold text-foreground mb-3 lg:mb-4">
                Stock Locations
              </h3>
              <div className="rounded-lg p-3 lg:p-4">
                <div className="grid grid-cols-2 gap-4 mb-3 lg:mb-4 bg-background p-3 pl-0">
                  <span className="text-muted-foreground text-sm font-medium">
                    Store Name
                  </span>
                  <span className="text-muted-foreground text-sm font-medium">
                    Stock in hand
                  </span>
                </div>

                <div className="space-y-2 lg:space-y-3">
                  {product.stockLocation && product.stockLocation.length > 0 ? (
                    product.stockLocation.map((location, index) => (
                      <div key={index} className="grid grid-cols-2 gap-4">
                        <span className="text-muted-foreground text-xs lg:text-base">
                          {location.branch?.name || "Unknown Branch"}
                        </span>
                        <span className="text-orange-500 font-medium text-xs lg:text-base">
                          {location.closingQuantity || 0}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-muted-foreground text-sm py-2">
                      No stock locations available
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case "Purchases":
        return (
          <div className="w-full">
            <div className="text-center py-8 lg:py-12">
              <p className="text-muted-foreground text-sm lg:text-base">
                Purchase history will be displayed here
              </p>
              <p className="text-muted-foreground text-xs mt-2">
                This feature is coming soon
              </p>
            </div>
          </div>
        );

      case "History":
        return (
          <div className="text-center py-8 lg:py-12">
            <p className="text-muted-foreground text-sm lg:text-base">
              History of this particular product
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex-1 bg-background min-h-screen p-4 lg:p-8">
      {/* Main Content */}
      <div className="space-y-6">
        <div className="bg-card rounded-lg shadow-sm border border-border">
          {/* Product Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 lg:mb-2 gap-3 lg:gap-4 p-4">
            <h2 className="text-lg capitalize lg:text-xl font-semibold text-foreground">
              {product.itemName}
            </h2>
            <div className="flex items-center gap-2 lg:gap-3 w-full sm:w-auto">
              <Link
                href={`/dashboard/accounting/inventory/add-product?id=${product._id}`}
                className="bg-[#E866B7] text-white px-4 py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <Edit className="w-4 h-4" />
                Edit Stock
              </Link>
              <button className="flex-1 sm:flex-none bg-muted hover:bg-muted/70 text-muted-foreground px-3 lg:px-4 py-2.5 rounded-lg transition-colors text-sm">
                Download
              </button>
            </div>
          </div>
          {/* Tabs */}
          <div className="border-b border-border overflow-x-auto">
            <nav className="flex space-x-4 lg:space-x-8 px-4 lg:px-6 min-w-max">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-3 lg:py-4 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                    activeTab === tab
                      ? "border-yellow-400 text-foreground"
                      : "border-transparent text-muted-foreground hover:text-muted-foreground hover:border-border"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="flex flex-col xl:flex-row">
            {/* Main Content Area */}
            <div className="flex-1 p-4 lg:p-6 min-w-0">
              {renderTabContent()}
            </div>

            {/* Right Sidebar */}
            <div className="w-full xl:w-80 p-4 lg:p-6">
              {/* Product Image */}
              <div className="border-2 border-dashed border-border rounded-lg p-3 lg:p-4 mb-4 lg:mb-6 bg-card">
                <div className="flex items-center justify-center">
                  {product.productImages && product.productImages.length > 0 ? (
                    <Image
                      src={product.productImages[0]}
                      alt={product.itemName}
                      width={80}
                      height={80}
                      className="object-contain lg:w-[120px] lg:h-[120px]"
                    />
                  ) : (
                    <div className="w-20 h-20 lg:w-[120px] lg:h-[120px] bg-muted rounded flex items-center justify-center">
                      <span className="text-muted-foreground text-xs">
                        No Image
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Stock Information */}
              <div className="space-y-3 lg:space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm lg:text-base">
                    Opening Stock
                  </span>
                  <span className="text-green-500 font-semibold text-sm lg:text-base">
                    {totalOpeningStock}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm lg:text-base">
                    {activeTab === "Overview"
                      ? "Closing Stock"
                      : activeTab === "Purchases"
                      ? "Remaining Stock"
                      : "Remaining Stock"}
                  </span>
                  <span className="text-blue-500 font-semibold text-sm lg:text-base">
                    {totalClosingStock}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm lg:text-base">
                    {activeTab === "Overview" ? "Pending" : "On the way"}
                  </span>
                  <span className="text-pink-500 font-semibold text-sm lg:text-base">
                    {pendingStock}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ProductDetailsPage = () => {
  return (
    <Suspense fallback={<ProductDetailsSkeleton />}>
      <ProductDetailsContent />
    </Suspense>
  );
};

export default ProductDetailsPage;
