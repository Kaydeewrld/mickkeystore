"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { useState, Suspense } from "react";
import { Edit, AlertCircle, Download } from "lucide-react";
import { format } from "date-fns";
import { useProduct } from "@/hooks/useProduct";
import { ProductDetailsSkeleton } from "./_components/product-details-skeleton";
import { jsPDF } from "jspdf";
import { toast } from "sonner";

const ProductDetailsContent = () => {
  const searchParams = useSearchParams();
  const productId = searchParams?.get("id");
  const [activeTab, setActiveTab] = useState("Overview");

  const tabs = ["Overview", "History"];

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

  // Generate PDF for product
  const generatePDF = () => {
    if (!product) return;

    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPos = margin;

      // Helper function to add a new page if needed
      const checkPageBreak = (requiredSpace: number) => {
        if (yPos + requiredSpace > doc.internal.pageSize.getHeight() - margin) {
          doc.addPage();
          yPos = margin;
        }
      };

      // Header
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("PRODUCT DETAILS", pageWidth / 2, yPos, { align: "center" });
      yPos += 10;

      // Product Name
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(product.itemName.toUpperCase(), pageWidth / 2, yPos, { align: "center" });
      yPos += 10;

      // Primary Details
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Product ID: ${product._id}`, margin, yPos);
      doc.text(
        `Date Added: ${formatDate(product.createdAt)}`,
        pageWidth - margin,
        yPos,
        {
          align: "right",
        }
      );
      yPos += 6;

      doc.text(`Category: ${product.category?.name || "N/A"}`, margin, yPos);
      doc.text(`Quantity: ${totalClosingStock}`, pageWidth - margin, yPos, {
        align: "right",
      });
      yPos += 6;

      // IMEI/SKU
      if (product.productUnits && product.productUnits.length > 0) {
        yPos += 3;
        doc.setFont("helvetica", "bold");
        doc.text("IMEI/SKU:", margin, yPos);
        yPos += 6;
        doc.setFont("helvetica", "normal");
        const imeiText = product.productUnits.map((productUnit) => productUnit.imei).join(", ");
        const imeiLines = doc.splitTextToSize(imeiText, pageWidth - 2 * margin);
        imeiLines.forEach((line: string) => {
          checkPageBreak(8);
          doc.text(line, margin, yPos);
          yPos += 6;
        });
      }

      yPos += 5;

      // Pricing Information
      checkPageBreak(25);
      doc.setFont("helvetica", "bold");
      doc.text("Pricing Information", margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      doc.text(
        `Cost Price: ₦${product.costPrice.toLocaleString()}`,
        margin,
        yPos
      );
      yPos += 6;
      doc.text(
        `Selling Price: ₦${product.sellingPrice.toLocaleString()}`,
        margin,
        yPos
      );
      yPos += 6;
      doc.text(`Profit: ${product.profit || "N/A"}`, margin, yPos);
      yPos += 6;
      doc.text(`Tax: ${product.tax}%`, margin, yPos);
      yPos += 8;

      // Supplier Details
      checkPageBreak(25);
      doc.setFont("helvetica", "bold");
      doc.text("Supplier Details", margin, yPos);
      yPos += 8;

      doc.setFont("helvetica", "normal");
      if (product.vendor) {
        doc.text(`Supplier: ${product.vendor.name || "N/A"}`, margin, yPos);
        yPos += 6;
        if (product.vendor.phone_number) {
          doc.text(`Phone: ${product.vendor.phone_number}`, margin, yPos);
          yPos += 6;
        }
        if (product.vendor.email) {
          doc.text(`Email: ${product.vendor.email}`, margin, yPos);
          yPos += 6;
        }
      }
      yPos += 5;

      // Descriptions
      checkPageBreak(30);
      doc.setFont("helvetica", "bold");
      doc.text("Purchase Description", margin, yPos);
      yPos += 6;

      doc.setFont("helvetica", "normal");
      const purchaseDescLines = doc.splitTextToSize(
        product.purchaseDescription || "N/A",
        pageWidth - 2 * margin
      );
      purchaseDescLines.forEach((line: string) => {
        checkPageBreak(8);
        doc.text(line, margin, yPos);
        yPos += 6;
      });

      yPos += 5;

      checkPageBreak(30);
      doc.setFont("helvetica", "bold");
      doc.text("Sales Description", margin, yPos);
      yPos += 6;

      doc.setFont("helvetica", "normal");
      const salesDescLines = doc.splitTextToSize(
        product.sellingDescription || "N/A",
        pageWidth - 2 * margin
      );
      salesDescLines.forEach((line: string) => {
        checkPageBreak(8);
        doc.text(line, margin, yPos);
        yPos += 6;
      });

      yPos += 5;

      // Stock Locations
      if (product.stockLocation && product.stockLocation.length > 0) {
        checkPageBreak(30);
        doc.setFont("helvetica", "bold");
        doc.text("Stock Locations", margin, yPos);
        yPos += 8;

        doc.setFont("helvetica", "normal");
        product.stockLocation.forEach((location) => {
          checkPageBreak(12);
          doc.text(`Branch: ${location.branch?.name || "N/A"}`, margin, yPos);
          yPos += 6;
          doc.text(
            `Opening Stock: ${location.openingQuantity || 0}`,
            margin + 10,
            yPos
          );
          yPos += 6;
          doc.text(
            `Closing Stock: ${location.closingQuantity || 0}`,
            margin + 10,
            yPos
          );
          yPos += 8;
        });
      }

      // Footer
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont("helvetica", "italic");
        doc.text(
          `Page ${i} of ${pageCount}`,
          pageWidth / 2,
          doc.internal.pageSize.getHeight() - 10,
          { align: "center" }
        );
      }

      // Save PDF
      const filename = `Product_${product.itemName.replace(
        /[^a-z0-9]/gi,
        "_"
      )}_${formatDate(product.createdAt).replace(/\//g, "_")}.pdf`;
      doc.save(filename);
      toast.success("PDF downloaded successfully!");
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Failed to generate PDF. Please try again.");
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
          <AlertCircle className="w-12 h-12 text-destructive mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {error || "Product not found"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {error || "The product you are looking for does not exist."}
          </p>
          <Link
            href="/dashboard/accounting/inventory"
            className="text-primary hover:text-primary/80 font-medium"
          >
            ← Back to Inventory
          </Link>
        </div>
      </div>
    );
  }

  // Split IMEI/SKU by comma for display
  const imeiSkuList = product.productUnits.length > 0 ? product.productUnits?.map((productUnit) => productUnit.imei) : [];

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
                  <div className="text-foreground uppercase font-medium">
                    {product.itemName}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:gap-4">
                  <span className="text-muted-foreground text-sm block mb-1">
                    IMEI/SKU
                  </span>
                  <div className="text-blue-500 dark:text-blue-400 text-sm break-all">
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
                <div className="text-foreground font-medium">
                  {product.vendor?.name || "N/A"}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 lg:gap-4">
                <span className="text-muted-foreground text-sm block">
                  Contact Number
                </span>
                <div className="text-foreground font-medium">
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
                <div className="grid grid-cols-2 gap-4 mb-3 lg:mb-4 bg-muted p-3 pl-0">
                  <span className="text-foreground text-sm font-medium">
                    Store Name
                  </span>
                  <span className="text-foreground text-sm font-medium">
                    Stock in hand
                  </span>
                </div>

                <div className="space-y-2 lg:space-y-3">
                  {product.stockLocation && product.stockLocation.length > 0 ? (
                    product.stockLocation.map((location, index) => (
                      <div key={index} className="grid grid-cols-2 gap-4">
                        <span className="text-foreground text-xs lg:text-base">
                          {location.branch?.name || "Unknown Branch"}
                        </span>
                        <span className="text-orange-500 dark:text-orange-400 font-medium text-xs lg:text-base">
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
              <p className="text-muted-foreground/70 text-xs mt-2">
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
    <div className="flex-1 bg-background min-h-screen p-4 sm:p-6">
      {/* Main Content */}
      <div className="space-y-6">
        <div className="bg-card rounded-lg shadow-sm border border-border">
          {/* Product Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 lg:mb-2 gap-3 lg:gap-4 p-4">
            <h2 className="text-lg uppercase lg:text-xl font-semibold text-foreground">
              {product.itemName}
            </h2>
            <div className="flex items-center gap-2 lg:gap-3 w-full sm:w-auto">
              <Link
                href={`/dashboard/accounting/inventory/add-product?id=${product._id}`}
                className="bg-[#E866B7] hover:bg-[#D840A3] text-white px-4 py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <Edit className="w-4 h-4" />
                Edit Stock
              </Link>
              <button
                onClick={generatePDF}
                className="flex-1 sm:flex-none bg-muted hover:bg-muted/80 text-foreground px-3 lg:px-4 py-2.5 rounded-lg transition-colors text-sm flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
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
                      ? "border-yellow-400 dark:border-yellow-500 text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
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
              <div className="border-2 border-dashed border-border rounded-lg p-3 lg:p-4 mb-4 lg:mb-6 bg-muted/50">
                {/* <div className="flex items-center justify-center">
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
                      <span className="text-muted-foreground text-xs">No Image</span>
                    </div>
                  )}
                </div> */}
              </div>

              {/* Stock Information */}
              <div className="space-y-3 lg:space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm lg:text-base">
                    Opening Stock
                  </span>
                  <span className="text-green-500 dark:text-green-400 font-semibold text-sm lg:text-base">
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
                  <span className="text-blue-500 dark:text-blue-400 font-semibold text-sm lg:text-base">
                    {totalClosingStock}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm lg:text-base">
                    {activeTab === "Overview" ? "Pending" : "On the way"}
                  </span>
                  <span className="text-pink-500 dark:text-pink-400 font-semibold text-sm lg:text-base">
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
