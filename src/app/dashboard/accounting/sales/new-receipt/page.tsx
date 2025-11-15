"use client";

import Link from "next/link";
import React, { useState, useMemo } from "react";
import {
  Search,
  Download,
  Calendar,
  Plus,
  Image as ImageIcon,
  MoreHorizontal,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useBranches } from "@/hooks/useBranches";
import { loyaltyApi, LoyaltyDiscount } from "@/api/loyaltyApi";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Customer {
  id: string;
  name: string;
  email: string;
  initials: string;
  color: string;
}

interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
}

interface LineItem {
  id: string;
  description: string;
  imei: string;
  quantity: number;
  price: number;
  discount: number;
  tax: number;
  amount: number;
}

const customers: Customer[] = [
  {
    id: "1",
    name: "Samuel Monday",
    email: "Samuelmonday857@gmail.com",
    initials: "S",
    color: "bg-orange-400",
  },
  {
    id: "2",
    name: "Amanda Samson",
    email: "Amandasamson.23@gmail.com",
    initials: "A",
    color: "bg-orange-400",
  },
  {
    id: "3",
    name: "Michael",
    email: "Michael12857@gmail.com",
    initials: "M",
    color: "bg-orange-400",
  },
  {
    id: "4",
    name: "Nifemi",
    email: "Nifemem7@gmail.com",
    initials: "N",
    color: "bg-orange-400",
  },
];

const products: Product[] = [
  { id: "1", name: "Product Name", price: 57769.0, stock: 5 },
  { id: "2", name: "Product Name", price: 20000.0, stock: 1 },
  { id: "3", name: "Product Name", price: 100000.0, stock: 2 },
  { id: "4", name: "Product Name", price: 0, stock: 0 },
];

// Helper function to generate sales receipt code: S-R/[5 numbers, 1 uppercase char]
const generateSalesReceipt = (): string => {
  const numbers = Math.floor(10000 + Math.random() * 90000); // 5 digits
  const uppercaseChar = String.fromCharCode(65 + Math.floor(Math.random() * 26)); // A-Z
  return `S-R/${numbers}${uppercaseChar}`;
};

// Helper function to generate reference: REF-[6 numbers]
const generateReference = (): string => {
  const numbers = Math.floor(100000 + Math.random() * 900000); // 6 digits
  return `REF-${numbers}`;
};

export default function NewSalesReceipt() {
  const [activeTab, setActiveTab] = useState<"sales" | "swap">("sales");
  const [customerName, setCustomerName] = useState("");
  const [customerNumber, setCustomerNumber] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [showProductDropdown, setShowProductDropdown] = useState<string | null>(
    null
  );
  const [date, setDate] = useState(
    new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
  );
  const [loyaltyId, setLoyaltyId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [salesReceipt] = useState(generateSalesReceipt());
  const [salesperson, setSalesperson] = useState("");
  const [reference] = useState(generateReference());

  // Initialize with only 1 item
  const [lineItems, setLineItems] = useState<LineItem[]>([
    {
      id: "1",
      description: "Type or click to select an Item",
      imei: "00000",
      quantity: 0,
      price: 0,
      discount: 0,
      tax: 0,
      amount: 0,
    },
  ]);

  const [swapItems, setSwapItems] = useState<LineItem[]>([
    {
      id: "1",
      description: "Seller's Item",
      imei: "00000",
      quantity: 0,
      price: 0,
      discount: 0,
      tax: 0,
      amount: 0,
    },
  ]);

  const [deliveryFee, setDeliveryFee] = useState(5000.0);
  const [customerNote, setCustomerNote] = useState("");
  const [paymentMode, setPaymentMode] = useState("");
  const [bank, setBank] = useState("");
  const [branchSold, setBranchSold] = useState("");

  // Fetch branches using useBranches hook
  const { branches, loading: branchesLoading } = useBranches({
    status: "Active",
    limit: 100,
  });

  // Fetch loyalty discounts
  const { data: loyaltyDiscountsData, isLoading: loyaltyDiscountsLoading } =
    useQuery({
      queryKey: ["loyalty-discounts"] as const,
      queryFn: async () => {
        const response = await loyaltyApi.getLoyaltyDiscounts();
        return response.data;
      },
      cacheTime: 5 * 60 * 1000, // 5 minutes
      staleTime: 2 * 60 * 1000, // 2 minutes
    });

  const loyaltyDiscounts: LoyaltyDiscount[] =
    loyaltyDiscountsData?.loyaltyDiscounts || [];

  // Calculate loyalty discount from selected loyalty ID
  const selectedLoyaltyDiscount = useMemo(() => {
    if (!loyaltyId) return null;
    return loyaltyDiscounts.find((discount) => discount._id === loyaltyId);
  }, [loyaltyId, loyaltyDiscounts]);

  // Calculate subtotal from line items
  const subTotal = useMemo(() => {
    const items = activeTab === "sales" ? lineItems : swapItems;
    return items.reduce((sum, item) => sum + item.amount, 0);
  }, [lineItems, swapItems, activeTab]);

  // Calculate loyalty discount amount
  const loyaltyDiscountAmount = useMemo(() => {
    if (!selectedLoyaltyDiscount || subTotal === 0) return 0;
    return (subTotal * selectedLoyaltyDiscount.percentage_deduction) / 100;
  }, [selectedLoyaltyDiscount, subTotal]);

  // Calculate total
  const total = useMemo(() => {
    return subTotal - loyaltyDiscountAmount + deliveryFee;
  }, [subTotal, loyaltyDiscountAmount, deliveryFee]);

  const handleCustomerSelect = (customer: Customer) => {
    setCustomerName(customer.name);
    setShowCustomerDropdown(false);
  };

  const addNewItem = () => {
    const newItem: LineItem = {
      id: Date.now().toString(),
      description:
        activeTab === "sales"
          ? "Type or click to select an Item"
          : lineItems.length % 2 === 0
          ? "Seller's Item"
          : "Buyer's Item",
      imei: "00000",
      quantity: 0,
      price: 0,
      discount: 0,
      tax: 0,
      amount: 0,
    };

    if (activeTab === "sales") {
      setLineItems([...lineItems, newItem]);
    } else {
      setSwapItems([...swapItems, newItem]);
    }
  };

  const currentItems = activeTab === "sales" ? lineItems : swapItems;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
              Transaction
            </h1>
            <p className="text-gray-600 text-sm">
              Monitor all financial activities, revenue, expenses, and invoices.
            </p>
          </div>
          <div className="text-sm text-gray-500 mt-4 lg:mt-0">
            Last Update: Current date and time
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        {/* Search */}
        <div className="relative w-full sm:flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-900 w-4 h-4" />
          <input
            type="text"
            placeholder="Search"
            className="w-full pl-10 pr-16 py-2.5 text-black border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E866B7] focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-medium">
            ⌘ K
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <Link
            href="/dashboard/accounting/transaction/new-invoice"
            className="bg-[#E866B7] text-white px-4 py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            New Invoice
          </Link>
          <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors flex items-center justify-center gap-2 text-sm">
            <Download className="w-4 h-4" />
            Download Report
          </button>
        </div>
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        {/* Form Header */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Left Column */}
          <div className="space-y-4">
            {/* Customer Name */}
            <div className="relative">
              <label className="block text-sm font-medium text-red-600 mb-2">
                Customer&apos;s Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Enter customer's name"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setShowCustomerDropdown(true);
                  }}
                  onFocus={() => setShowCustomerDropdown(true)}
                  onBlur={() =>
                    setTimeout(() => setShowCustomerDropdown(false), 200)
                  }
                  className="w-full px-3 py-2 text-gray-800 text-sm pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                />
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />

                {showCustomerDropdown && (
                  <div className="absolute top-full left-0 right-0 z-20 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
                    {customers.map((customer, index) => (
                      <div
                        key={customer.id}
                        onClick={() => handleCustomerSelect(customer)}
                        className={`flex items-center gap-3 p-3 text-black hover:bg-orange-400 hover:text-white cursor-pointer ${
                          index === 0 ? "bg-orange-400 text-white" : ""
                        }`}
                      >
                        <div
                          className={`w-8 h-8 ${customer.color} rounded-full flex items-center justify-center text-white font-semibold text-sm`}
                        >
                          {customer.initials}
                        </div>
                        <div>
                          <div className="font-medium">{customer.name}</div>
                          <div className="text-sm opacity-75">
                            {customer.email}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className="p-3 border-t border-gray-200">
                      <button className="text-orange-500 text-sm font-medium flex items-center gap-2">
                        <Plus className="h-4 w-4" />
                        New Customer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Date of Receipt */}
            <div>
              <label className="block text-sm font-medium text-red-600 mb-2">
                Date of receipt
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-gray-800 text-sm pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                />
                <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              </div>
            </div>

            {/* Branch */}
            <div>
              <label className="block text-sm font-medium text-red-600 mb-2">
                Branch
              </label>
              <Select
                value={branchId}
                onValueChange={setBranchId}
                disabled={branchesLoading}
              >
                <SelectTrigger className="w-full px-3 py-2 text-gray-800 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch._id} value={branch._id}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            {/* Customer Number */}
            <div>
              <label className="block text-sm font-medium text-red-600 mb-2">
                Customer&apos;s Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search customer's number"
                  value={customerNumber}
                  onChange={(e) => setCustomerNumber(e.target.value)}
                  className="w-full px-3 py-2 text-gray-800 text-sm pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                />
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              </div>
            </div>

            {/* Loyalty ID - Dropdown */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Loyalty ID
              </label>
              <Select
                value={loyaltyId}
                onValueChange={setLoyaltyId}
                disabled={loyaltyDiscountsLoading}
              >
                <SelectTrigger className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-gray-50 text-orange-500 font-medium">
                  <SelectValue placeholder="Select loyalty code" />
                </SelectTrigger>
                <SelectContent>
                  {loyaltyDiscounts.map((discount) => (
                    <SelectItem key={discount._id} value={discount._id}>
                      {discount.loyalty_id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Sales Receipt and Salesperson */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sales Receipt
            </label>
            <input
              type="text"
              value={salesReceipt}
              readOnly
              className="w-full px-3 py-2 text-gray-800 text-sm border border-gray-300 rounded-lg bg-gray-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Salesperson
            </label>
            <Select value={salesperson} onValueChange={setSalesperson}>
              <SelectTrigger className="w-full px-3 py-2 text-gray-800 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent">
                <SelectValue placeholder="Select salesperson" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Chineye">Chineye</SelectItem>
                <SelectItem value="Dennis">Dennis</SelectItem>
                <SelectItem value="Michael">Michael</SelectItem>
                <SelectItem value="Margret">Margret</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 mb-6">
          <button
            onClick={() => setActiveTab("sales")}
            className={`px-4 py-2 font-medium text-sm border-b-2 ${
              activeTab === "sales"
                ? "border-gray-900 text-gray-900"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Sales
          </button>
          <button
            onClick={() => setActiveTab("swap")}
            className={`px-4 py-2 font-medium text-sm border-b-2 ${
              activeTab === "swap"
                ? "border-gray-900 text-gray-900"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Swap deal
          </button>
        </div>

        {/* Item Table */}
        <div className="mb-8">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead className="bg-gray-100">
                <tr>
                  <th className="text-left p-3 text-sm font-medium border-r border-gray-200 text-gray-700 min-w-[200px]">
                    Item Details
                  </th>
                  <th className="text-left p-3 text-sm font-medium border-r border-gray-200 text-gray-700 min-w-[100px]">
                    Imei/Sku
                  </th>
                  <th className="text-left p-3 text-sm font-medium border-r border-gray-200 text-gray-700 min-w-[80px]">
                    Quantity
                  </th>
                  <th className="text-left p-3 text-sm font-medium border-r border-gray-200 text-gray-700 min-w-[100px]">
                    Price
                  </th>
                  <th className="text-left p-3 text-sm font-medium border-r border-gray-200 text-gray-700 min-w-[100px]">
                    Discount
                  </th>
                  <th className="text-left p-3 text-sm font-medium border-r border-gray-200 text-gray-700 min-w-[80px]">
                    Tax
                  </th>
                  <th className="text-left p-3 text-sm font-medium text-gray-700 min-w-[120px]">
                    {activeTab === "sales" ? "Total Amount" : "Amount"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((item) => (
                  <React.Fragment key={item.id}>
                    <tr className="border-b">
                      <td className="p-3 border-r border-gray-200">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gray-100 rounded border-2 border-dashed border-gray-300 flex items-center justify-center">
                            <ImageIcon className="h-6 w-6 text-gray-400" />
                          </div>
                          {item.description ===
                          "Type or click to select an Item" ? (
                            <button
                              onClick={() => setShowProductDropdown(item.id)}
                              className="flex-1 text-left px-3 py-2 border border-gray-300 rounded hover:bg-gray-50 text-gray-500"
                            >
                              {item.description}
                            </button>
                          ) : (
                            <div className="flex-1">
                              <div className="font-medium text-sm text-gray-900">
                                {item.description}
                              </div>
                              <textarea
                                placeholder="Add a description"
                                className="w-full mt-2 px-3 py-2 text-gray-600 border border-gray-300 rounded resize-none"
                                rows={2}
                              />
                              <button className="mt-2 p-1">
                                <MoreHorizontal className="h-4 w-4 text-gray-400" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-gray-700 border-r border-gray-200">
                        <input
                          type="text"
                          value={item.imei}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-center"
                        />
                      </td>
                      <td className="p-3 text-gray-700 border-r border-gray-200">
                        <input
                          type="number"
                          value={item.quantity}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-center"
                        />
                      </td>
                      <td className="p-3 text-gray-700 border-r border-gray-200">
                        <input
                          type="text"
                          value={item.price.toLocaleString()}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-center"
                        />
                      </td>
                      <td className="p-3 text-gray-700 border-r border-gray-200">
                        <input
                          type="text"
                          value={item.discount.toLocaleString()}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-center"
                        />
                      </td>
                      <td className="p-3 text-gray-700 border-r border-gray-200">
                        <input
                          type="text"
                          value={item.tax.toLocaleString()}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-center"
                        />
                      </td>
                      <td className="p-3 text-gray-700">
                        <input
                          type="text"
                          value={item.amount.toLocaleString()}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-center"
                        />
                      </td>
                    </tr>

                    {/* Product Selection Dropdown */}
                    {showProductDropdown === item.id && (
                      <tr>
                        <td colSpan={7} className="p-0">
                          <div className="bg-white border border-gray-300 rounded-lg shadow-lg mx-3 mb-3">
                            {products.map((product, productIndex) => (
                              <div
                                key={product.id}
                                onClick={() => {
                                  setShowProductDropdown(null);
                                  // Handle product selection here
                                }}
                                className={`flex justify-between items-center p-3 hover:bg-gray-50 cursor-pointer ${
                                  productIndex === 0
                                    ? "bg-yellow-400 text-white"
                                    : ""
                                } ${
                                  productIndex < products.length - 1
                                    ? "border-b border-gray-200"
                                    : ""
                                }`}
                              >
                                <div>
                                  <div className="font-medium text-sm text-gray-600">
                                    Product Name
                                  </div>
                                  <div className="text-sm text-gray-600">
                                    Price: {product.price.toLocaleString()}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-sm text-gray-600">
                                    Available Stock
                                  </div>
                                  <div
                                    className={`text-sm font-medium ${
                                      product.stock > 3
                                        ? "text-green-600"
                                        : "text-red-600"
                                    }`}
                                  >
                                    {product.stock} pcs
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          <button
            onClick={addNewItem}
            className="flex items-center gap-2 bg-[#E866B7] hover:bg-pink-400 text-white px-4 py-2 rounded-lg mt-4 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add New Row
          </button>
        </div>

        {/* Customer Notes */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Add a note for your customer
          </label>
          <div className="relative">
            <textarea
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              className="w-full px-3 py-2 text-gray-700 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              rows={4}
              placeholder="Enter customer notes..."
            />
            <button className="absolute bottom-3 right-3 p-1">
              <MoreHorizontal className="h-4 w-4 text-gray-400" />
            </button>
          </div>
        </div>

        {/* Summary and Payment */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Payment Details */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-red-600 mb-2">
                Payment Mode
              </label>
              <Select value={paymentMode} onValueChange={setPaymentMode}>
                <SelectTrigger className="w-full px-3 py-2 text-gray-700 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent">
                  <SelectValue placeholder="Choose the Payment Mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reference
              </label>
              <input
                type="text"
                value={reference}
                readOnly
                className="w-full px-3 py-2 text-gray-700 text-sm border border-gray-300 rounded-lg bg-gray-50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bank
              </label>
              <input
                type="text"
                placeholder="Type the receiving Bank"
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="w-full px-3 py-2 text-gray-700 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Branch
              </label>
              <input
                type="text"
                placeholder="Type the Branch Sold from"
                value={branchSold}
                onChange={(e) => setBranchSold(e.target.value)}
                className="w-full px-3 py-2 text-gray-700 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Order Summary */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-700">Loyalty Discount</span>
              <span className="text-red-600">
                - {loyaltyDiscountAmount.toLocaleString()}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-700">Sub Total</span>
              <span className="text-gray-900">{subTotal.toLocaleString()}</span>
            </div>

            <div className="text-sm text-gray-500">(Including Tax)</div>

            <div className="flex justify-between items-center">
              <span className="text-gray-700">Delivery Fee</span>
              <input
                type="text"
                value={deliveryFee.toLocaleString()}
                onChange={(e) =>
                  setDeliveryFee(
                    parseFloat(e.target.value.replace(/,/g, "")) || 0
                  )
                }
                className="text-right text-gray-700 border-b border-gray-300 bg-transparent focus:border-pink-500 focus:outline-none w-24"
              />
            </div>

            <hr className="my-4" />

            <div className="flex justify-between items-center font-semibold text-lg">
              <span className="text-gray-900">Total (NGN)</span>
              <span className="text-gray-900">{total.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <button className="bg-[#E866B7] hover:bg-pink-400 text-white px-6 py-3 rounded-lg font-medium transition-colors">
            Save
          </button>
          <button className="bg-[#E866B7] hover:bg-pink-400 text-white px-6 py-3 rounded-lg font-medium transition-colors">
            Save and Print
          </button>
        </div>

        {/* Email Receipt Section */}
        <div className="border border-gray-300 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Email receipt
          </h3>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <button className="flex items-center gap-2 text-orange-500 hover:text-orange-600 font-medium">
              <Plus className="h-4 w-4" />
              Add New
            </button>

            <div className="flex items-center gap-3 bg-gray-100 px-3 py-1.5 rounded-lg">
              <div className="w-8 h-8 bg-orange-400 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                S
              </div>
              <span className="text-gray-900">
                Samuelmonday857@gmail.com
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
