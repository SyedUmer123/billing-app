"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { FileText, Calculator, Plus, X, Download } from "lucide-react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import Sidebar from "../components/Sidebar";
import HeaderSection from "../components/Header";
import StatCard from "../components/StatCard";
import ActionButtons from "../components/ActionButtons";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Type definitions
interface QuotationItem {
  productId: number;
  quantity: number;
  priceType: "Retail" | "Wholesale";
  description?: string;
}

interface Quotation {
  id: number;
  title: string;
  description: string | null; // ✅ Add this line
  customer_name: string | null;
  final_amount: string;
  quotation_date: string;
  status: "Draft" | "Approved" | "Used";
}

interface Product {
  id: number;
  product_name: string;
  sku: string;
  wholesale_price: string;
  retail_price: string;
  stock_quantity: number;
}

interface Stats {
  totalQuotations: number;
  totalValue: number;
  approved: number;
  customers: number;
}

interface FormData {
  title: string;
  customer_name: string;
  description: string;
  discount: number;
  items: QuotationItem[];
}

interface SidebarProps {
  activeTab: string;
}

export default function QuotationManagement() {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState<any>(null);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalQuotations: 0,
    totalValue: 0,
    approved: 0,
    customers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form state
  const [formData, setFormData] = useState<FormData>({
    title: "",
    customer_name: "",
    description: "",
    discount: 0,
    items: [],
  });
  const [currentItem, setCurrentItem] = useState<QuotationItem>({
    productId: 0,
    quantity: 1,
    priceType: "Retail",
  });

  // Get auth token
  const getAuthToken = () => {
    return Cookies.get("authToken");
  };

  // Fetch all data on mount
  useEffect(() => {
    fetchQuotations();
    fetchStats();
    fetchProducts();
  }, []);

  // Fetch quotations
  const fetchQuotations = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/quotations/getAll`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch quotations");
      }

      const data = await response.json();
      setQuotations(data);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Fetch stats
  const fetchStats = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/quotations/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch stats");
      }

      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  };

  // Fetch products
  const fetchProducts = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/products/getAll`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }

      const data = await response.json();
      setProducts(data);
    } catch (err) {
      console.error("Error fetching products:", err);
    }
  };

  // Handle form input changes
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle current item changes
  const handleItemChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === "quantity") {
      if (value === "") {
        setCurrentItem((prev) => ({ ...prev, quantity: 0 }));
        return;
      }
      const qty = Number.parseInt(value, 10);
      setCurrentItem((prev) => ({
        ...prev,
        quantity: Number.isNaN(qty) ? 0 : Math.max(0, qty),
      }));
      return;
    }
    setCurrentItem((prev) => ({
      ...prev,
      [name]: name === "productId" ? Number.parseInt(value, 10) : value,
    }));
  };

  // Add item to form
  const handleAddItem = () => {
    if (!currentItem.productId || currentItem.productId === 0) {
      alert("Please select a product");
      return;
    }

    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          ...currentItem,
          quantity: currentItem.quantity > 0 ? currentItem.quantity : 1,
        },
      ],
    }));

    // Reset current item
    setCurrentItem({
      productId: 0,
      quantity: 1,
      priceType: "Retail",
    });
  };

  // Remove item from form
  const handleRemoveItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  // Create quotation
  const handleCreateQuotation = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.title) {
      alert("Quotation title is required");
      return;
    }

    if (!formData.customer_name || formData.customer_name.trim() === "") {
      alert("Customer name is required");
      return;
    }

    if (formData.items.length === 0) {
      alert("Please add at least one item");
      return;
    }

    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/quotations/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          discount: Number.parseFloat(formData.discount.toString()) || 0,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create quotation");
      }

      const data = await response.json();
      alert(data.message);

      // Reset form and close modal
      setFormData({
        title: "",
        customer_name: "",
        description: "",
        discount: 0,
        items: [],
      });
      setIsModalOpen(false);

      // Refresh data
      fetchQuotations();
      fetchStats();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      alert(errorMessage);
    }
  };

  // Delete quotation
  const handleDeleteQuotation = async (id: number) => {
    if (!confirm("Are you sure you want to delete this quotation?")) {
      return;
    }

    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/quotations/delete/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete quotation");
      }

      alert("Quotation deleted successfully");
      fetchQuotations();
      fetchStats();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      alert(errorMessage);
    }
  };

  // Update quotation status
  const handleStatusChange = async (id: number, newStatus: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch(
        `${API_BASE_URL}/quotations/updateStatus/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update status");
      }

      fetchQuotations();
      fetchStats();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      alert(errorMessage);
    }
  };

  // View quotation details
  const handleViewQuotation = async (id: number) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/quotations/getOne/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch quotation details");
      }

      const data = await response.json();
      setSelectedQuotation(data);
      setIsViewModalOpen(true);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      alert(errorMessage);
    }
  };

  // Edit quotation
  const handleEditQuotation = async (id: number) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/quotations/getOne/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch quotation details");
      }

      const data = await response.json();
      setSelectedQuotation(data);

      // Populate form with quotation data
      setFormData({
        title: data.quotation.title,
        customer_name: data.quotation.customer_name || "",
        description: data.quotation.description || "",
        discount: Number.parseFloat(data.quotation.discount || 0),
        items: data.items.map((item: any) => ({
          productId: item.product_id,
          quantity: item.quantity,
          priceType: item.price_type,
        })),
      });

      setIsEditModalOpen(true);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      alert(errorMessage);
    }
  };

  // Update existing quotation
  const handleUpdateQuotation = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.title) {
      alert("Quotation title is required");
      return;
    }

    if (formData.items.length === 0) {
      alert("Please add at least one item");
      return;
    }

    try {
      const token = getAuthToken();
      const response = await fetch(
        `${API_BASE_URL}/quotations/update/${selectedQuotation.quotation.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...formData,
            discount: Number.parseFloat(formData.discount.toString()) || 0,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update quotation");
      }

      const data = await response.json();
      alert(data.message);

      // Reset form and close modal
      setFormData({
        title: "",
        customer_name: "",
        description: "",
        discount: 0,
        items: [],
      });
      setIsEditModalOpen(false);
      setSelectedQuotation(null);

      // Refresh data
      fetchQuotations();
      fetchStats();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      alert(errorMessage);
    }
  };

  // Export quotation as text/download
  const handleExportQuotation = async (id: number) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/quotations/getOne/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch quotation details");
      }

      const data = await response.json();

      // Create text content
      let content = `QUOTATION\n\n`;
      content += `Title: ${data.quotation.title}\n`;
      content += `Customer: ${data.quotation.customer_name || "N/A"}\n`;
      content += `Date: ${new Date(
        data.quotation.quotation_date
      ).toLocaleDateString()}\n`;
      content += `Description: ${data.quotation.description || "N/A"}\n\n`;
      content += `ITEMS:\n`;
      content += `${"Description".padEnd(30)} ${"Quantity".padEnd(
        15
      )} ${"Unit Price".padEnd(15)} ${"Total".padEnd(15)}\n`;
      content += `${"-".repeat(75)}\n`;

      data.items.forEach((item: any) => {
        const total = Number.parseFloat(item.unit_price) * item.quantity;
        content += `${(item.description || item.product_name).padEnd(30)} ${(
          item.quantity + " pcs"
        ).padEnd(15)} ${(
          "Rs. " + Number.parseFloat(item.unit_price).toFixed(2)
        ).padEnd(15)} ${("Rs. " + total.toFixed(2)).padEnd(15)}\n`;
      });

      content += `\n${"Subtotal:".padEnd(60)} Rs. ${Number.parseFloat(
        data.quotation.subtotal
      ).toFixed(2)}\n`;
      content += `${"Discount:".padEnd(60)} Rs. ${Number.parseFloat(
        data.quotation.discount
      ).toFixed(2)}\n`;
      content += `${"Final Amount:".padEnd(60)} Rs. ${Number.parseFloat(
        data.quotation.final_amount
      ).toFixed(2)}\n`;

      // Download as text file
      const blob = new Blob([content], { type: "text/plain" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `quotation_${data.quotation.title.replace(/\s+/g, "_")}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      alert("Quotation exported successfully");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      alert(errorMessage);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 font-[Arimo]">
      {/* Sidebar */}
      <Sidebar activeTab="Quotation Management" />

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-white">
        <div className="p-6">
          {/* Header */}
          <HeaderSection
            title="Qoutation Management"
            buttonLabel="Create Quotation"
            onClick={() => setIsModalOpen(true)}
          />
          {/* Stats Section */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            {/* Total Quotations */}
            <StatCard
              label="Total Quotations"
              value={stats.totalQuotations}
              valueColor="text-gray-900 text-3xl font-semibold"
              icon={<FileText size={30} className="text-blue-500" />}
            />
            <StatCard
              label="Total Value"
              value={`Rs. ${stats.totalValue.toFixed(2)}`}
              valueColor="text-green-600 text-3xl font-semibold"
              icon={<Calculator size={30} className="text-green-500" />}
            />
            <StatCard
              label="Approved"
              value={stats.approved}
              valueColor="text-purple-600 text-3xl font-semibold"
              icon={<FileText size={30} className="text-purple-500" />}
            />
            <StatCard
              label="Customers"
              value={stats.customers}
              valueColor="text-orange-600 text-3xl font-semibold"
              icon={<FileText size={30} className="text-orange-500" />}
            />
          </div>

          {/* All Quotations Section */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm font-[Arimo]">
            <div className="px-5 pt-4 pb-7">
              <h3 className="text-[14px] font-medium text-gray-900">
                All Quotations
              </h3>
            </div>
            {loading ? (
              <div className="p-12 text-center">
                <p className="text-gray-500">Loading quotations...</p>
              </div>
            ) : quotations.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-gray-500">
                  No quotations found. Create your first quotation to get
                  started.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-700 font-bold">
                  <thead>
                    <tr className="border-b border-gray-200 bg-white font-bold">
                      <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide">
                        Title
                      </th>
                      <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide">
                        Customer
                      </th>
                      <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide">
                        Total Amount
                      </th>
                      <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide">
                        Date
                      </th>
                      <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide">
                        Status
                      </th>
                      <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {quotations.map((quotation) => (
                      <tr key={quotation.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-bold text-gray-900">
                            {quotation.title}
                          </div>
                          <div className="text-xs text-gray-500">
                            {quotation.description || "No description"}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {quotation.customer_name || "N/A"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                          Rs.{" "}
                          {Number.parseFloat(quotation.final_amount).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(
                            quotation.quotation_date
                          ).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <select
                            value={quotation.status}
                            onChange={(e) =>
                              handleStatusChange(quotation.id, e.target.value)
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border border-gray-200 bg-gray-100 text-gray-700 hover:bg-gray-200"
                            aria-label="Change quotation status"
                          >
                            <option value="Draft">Draft</option>
                            <option value="Approved">Approved</option>
                            <option value="Used">Used</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <ActionButtons
                            onView={() => handleViewQuotation(quotation.id)}
                            onDownload={() =>
                              handleExportQuotation(quotation.id)
                            }
                            onEdit={() => handleEditQuotation(quotation.id)}
                            onDelete={() => handleDeleteQuotation(quotation.id)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Create Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl border border-gray-300 overflow-y-auto max-h-[90vh]">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    Create New Quotation
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Create a detailed quotation for your expenses or project
                    costs.
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                  aria-label="Close"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleCreateQuotation}>
                <div className="p-6">
                  <div className="grid grid-cols-2 gap-6 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Quotation Title <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        placeholder="Enter quotation title"
                        required
                        className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-sm text-black placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Customer Name
                      </label>
                      <input
                        type="text"
                        name="customer_name"
                        value={formData.customer_name}
                        onChange={handleInputChange}
                        placeholder="Enter customer name"
                        required
                        className="w-full px-3 py-2 bg-gray-100 border text-black border-gray-300 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Description
                      </label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        placeholder="Enter quotation description"
                        rows={3}
                        className="w-full px-3 py-2 text-black bg-gray-100 border border-gray-300 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent resize-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Discount (PKR)
                      </label>
                      <input
                        type="number"
                        name="discount"
                        value={formData.discount}
                        onChange={handleInputChange}
                        placeholder="Enter discount amount"
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 text-black bg-gray-100 border border-gray-300 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>
                  </div>

                  {formData.items.length > 0 && (
                    <div className="mb-6 font-[Arimo]">
                      <div className="border border-gray-400 rounded-md overflow-hidden">
                        {/* Table Header */}
                        <div className="bg-white">
                          <div className="grid grid-cols-[2fr_1fr_1fr_1fr_0.5fr] gap-1 px-3 py-1.5 border-b border-gray-400 text-sm font-bold text-gray-800">
                            <div>Description</div>
                            <div>Quantity</div>
                            <div>Unit Price</div>
                            <div>Total</div>
                            <div>Action</div>
                          </div>

                          {/* Table Rows */}
                          <div className="divide-y divide-gray-200">
                            {formData.items.map((item, index) => {
                              const product = products.find(
                                (p) => p.id === item.productId
                              );
                              const unitPrice =
                                item.priceType === "Retail"
                                  ? Number.parseFloat(
                                      product?.retail_price || "0"
                                    )
                                  : Number.parseFloat(
                                      product?.wholesale_price || "0"
                                    );
                              const total = unitPrice * item.quantity;

                              return (
                                <div
                                  key={index}
                                  className="grid grid-cols-[2fr_1fr_1fr_1fr_0.5fr] gap-1 px-3 py-2 bg-white text-[11px] items-center font-[Arimo]"
                                >
                                  <div className="text-gray-900 font-normal text-[12px]">
                                    {product?.product_name || "N/A"}
                                  </div>
                                  <div className="text-gray-900 font-normal text-[12px]">
                                    {item.quantity} pcs
                                  </div>
                                  <div className="text-gray-900 font-normal text-[12px]">
                                    Rs. {unitPrice.toFixed(2)}
                                  </div>
                                  <div className="text-gray-900 font-normal text-[12px]">
                                    Rs. {total.toFixed(2)}
                                  </div>
                                  <div>
                                    <ActionButtons
                                      showView={false}
                                      showDownload={false}
                                      showEdit={false}
                                      onDelete={() => handleRemoveItem(index)}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Totals Section */}
                        <div className="bg-white border-t border-gray-400 px-3 py-2 space-y-1 font-[Arimo]">
                          <div className="flex justify-between text-[12px] font-medium">
                            <span className="text-gray-900">Subtotal</span>
                            <span className="text-gray-900">
                              Rs.{" "}
                              {formData.items
                                .reduce((sum, item) => {
                                  const product = products.find(
                                    (p) => p.id === item.productId
                                  );
                                  const unitPrice =
                                    item.priceType === "Retail"
                                      ? Number.parseFloat(
                                          product?.retail_price || "0"
                                        )
                                      : Number.parseFloat(
                                          product?.wholesale_price || "0"
                                        );
                                  return sum + unitPrice * item.quantity;
                                }, 0)
                                .toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between text-[12px] font-medium">
                            <span className="text-gray-900">Discount</span>
                            <span className="text-gray-900">
                              Rs.{" "}
                              {Number.parseFloat(
                                formData.discount.toString() || "0"
                              ).toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between text-[13px] font-bold pt-2 border-t border-gray-400">
                            <span className="text-green-600">Final Amount</span>
                            <span className="text-green-600">
                              Rs.{" "}
                              {(
                                formData.items.reduce((sum, item) => {
                                  const product = products.find(
                                    (p) => p.id === item.productId
                                  );
                                  const unitPrice =
                                    item.priceType === "Retail"
                                      ? Number.parseFloat(
                                          product?.retail_price || "0"
                                        )
                                      : Number.parseFloat(
                                          product?.wholesale_price || "0"
                                        );
                                  return sum + unitPrice * item.quantity;
                                }, 0) -
                                Number.parseFloat(
                                  formData.discount.toString() || "0"
                                )
                              ).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="border border-gray-300 rounded-lg p-4 mb-6">
                    <h4 className="text-sm font-medium text-gray-900 mb-4">
                      Add Items
                    </h4>
                    <div className="flex items-end gap-3">
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Product
                        </label>
                        <select
                          name="productId"
                          value={currentItem.productId}
                          onChange={handleItemChange}
                          className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-sm text-gray-700 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                        >
                          <option value="0">Select</option>
                          {products.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.product_name} - {product.sku}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Quantity
                        </label>
                        <input
                          type="number"
                          name="quantity"
                          value={
                            currentItem.quantity === 0
                              ? ""
                              : currentItem.quantity
                          }
                          onChange={handleItemChange}
                          placeholder="Qty"
                          min="1"
                          className="w-full px-3 py-2 bg-gray-100 border text-black border-gray-300 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Price Type
                        </label>
                        <select
                          name="priceType"
                          value={currentItem.priceType}
                          onChange={handleItemChange}
                          className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                        >
                          <option value="Retail">Retail</option>
                          <option value="Wholesale">Wholesale</option>
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddItem}
                        className="flex items-center px-4 h-10 bg-black text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-6 border-t border-gray-200">
                  <button
                    type="submit"
                    className="flex-1 h-10 text-sm font-medium text-white bg-black rounded-lg hover:bg-gray-800 transition-colors"
                  >
                    Create Quotation
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="h-10 px-6 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* View Modal */}
        {isViewModalOpen && selectedQuotation && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/20">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg border border-gray-300">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    Quotation Details - {selectedQuotation.quotation.title}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Complete details of the quotation including all items and
                    costs.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsViewModalOpen(false);
                    setSelectedQuotation(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      Customer
                    </p>
                    <p className="text-sm text-gray-600">
                      {selectedQuotation.quotation.customer_name || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Date</p>
                    <p className="text-sm text-gray-600">
                      {new Date(
                        selectedQuotation.quotation.quotation_date
                      ).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="mb-6">
                  <p className="text-sm font-medium text-gray-900">
                    Description
                  </p>
                  <p className="text-sm text-gray-600">
                    {selectedQuotation.quotation.description || "N/A"}
                  </p>
                </div>

                <div className="border border-gray-200 rounded-lg overflow-hidden mb-4">
                  <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-900">
                      Items
                    </h4>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">
                            Description
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">
                            Quantity
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">
                            Unit Price
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">
                            Total
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {selectedQuotation.items.map(
                          (item: any, index: number) => (
                            <tr key={index}>
                              <td className="px-4 py-2 text-gray-900">
                                {item.description || item.product_name}
                              </td>
                              <td className="px-4 py-2 text-gray-600">
                                {item.quantity} pcs
                              </td>
                              <td className="px-4 py-2 text-gray-900">
                                Rs.{" "}
                                {Number.parseFloat(item.unit_price).toFixed(2)}
                              </td>
                              <td className="px-4 py-2 font-semibold text-gray-900">
                                Rs.{" "}
                                {(
                                  Number.parseFloat(item.unit_price) *
                                  item.quantity
                                ).toFixed(2)}
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="bg-gray-50 px-4 py-3 space-y-2 border-t border-gray-200">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-gray-900">
                        Subtotal
                      </span>
                      <span className="text-gray-900">
                        Rs.{" "}
                        {Number.parseFloat(
                          selectedQuotation.quotation.subtotal
                        ).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-gray-900">
                        Discount
                      </span>
                      <span className="text-gray-900">
                        Rs.{" "}
                        {Number.parseFloat(
                          selectedQuotation.quotation.discount
                        ).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-semibold pt-2 border-t border-gray-200">
                      <span className="text-green-600">Final Amount</span>
                      <span className="text-green-600">
                        Rs.{" "}
                        {Number.parseFloat(
                          selectedQuotation.quotation.final_amount
                        ).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-6 border-t border-gray-200">
                <button
                  onClick={() =>
                    handleExportQuotation(selectedQuotation.quotation.id)
                  }
                  className="flex-1 h-10 flex items-center justify-center gap-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
                <button
                  onClick={() => {
                    setIsViewModalOpen(false);
                    setSelectedQuotation(null);
                  }}
                  className="h-10 px-6 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {isEditModalOpen && selectedQuotation && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/20">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl border border-gray-300 overflow-y-auto max-h-[90vh]">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    Edit Quotation
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Create a detailed quotation for your expenses or project
                    costs.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setSelectedQuotation(null);
                    setFormData({
                      title: "",
                      customer_name: "",
                      description: "",
                      discount: 0,
                      items: [],
                    });
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleUpdateQuotation}>
                <div className="p-6">
                  <div className="grid grid-cols-2 gap-6 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Quotation Title <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        placeholder="Enter quotation title"
                        required
                        className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-sm text-black placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Customer Name
                      </label>
                      <input
                        type="text"
                        name="customer_name"
                        value={formData.customer_name}
                        onChange={handleInputChange}
                        placeholder="Enter customer name"
                        className="w-full px-3 py-2 bg-gray-100 text-black border border-gray-300 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Description
                      </label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        placeholder="Enter quotation description"
                        rows={3}
                        className="w-full px-3 py-2 bg-gray-100 text-black border border-gray-300 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent resize-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-900 mb-2">
                        Discount (PKR)
                      </label>
                      <input
                        type="number"
                        name="discount"
                        value={formData.discount}
                        onChange={handleInputChange}
                        placeholder="Enter discount amount"
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 bg-gray-100 border text-black border-gray-300 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      />
                    </div>
                  </div>

                  {formData.items.length > 0 && (
                    <div className="mb-6">
                      <h4 className="text-sm font-medium text-gray-900 mb-3">
                        Current Items
                      </h4>
                      <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <table className="w-full text-sm">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">
                                Description
                              </th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">
                                Quantity
                              </th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">
                                Unit Price
                              </th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">
                                Total
                              </th>
                              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">
                                Action
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {formData.items.map((item, index) => {
                              const product = products.find(
                                (p) => p.id === item.productId
                              );
                              const unitPrice =
                                item.priceType === "Retail"
                                  ? Number.parseFloat(
                                      product?.retail_price || "0"
                                    )
                                  : Number.parseFloat(
                                      product?.wholesale_price || "0"
                                    );
                              const total = unitPrice * item.quantity;
                              return (
                                <tr key={index}>
                                  <td className="px-4 py-2 text-gray-900">
                                    {product?.product_name}
                                  </td>
                                  <td className="px-4 py-2 text-gray-600">
                                    {item.quantity} pcs
                                  </td>
                                  <td className="px-4 py-2 text-gray-900">
                                    Rs. {unitPrice.toFixed(2)}
                                  </td>
                                  <td className="px-4 py-2 font-semibold text-gray-900">
                                    Rs. {total.toFixed(2)}
                                  </td>
                                  <td className="px-4 py-2">
                                    <ActionButtons
                                      showView={false}
                                      showDownload={false}
                                      showEdit={false}
                                      onDelete={() => handleRemoveItem(index)}
                                    />
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>

                        <div className="bg-gray-50 px-4 py-3 space-y-1 border-t border-gray-200">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium text-gray-900">
                              Subtotal
                            </span>
                            <span className="text-gray-900">
                              Rs.{" "}
                              {formData.items
                                .reduce((sum, item) => {
                                  const product = products.find(
                                    (p) => p.id === item.productId
                                  );
                                  const unitPrice =
                                    item.priceType === "Retail"
                                      ? Number.parseFloat(
                                          product?.retail_price || "0"
                                        )
                                      : Number.parseFloat(
                                          product?.wholesale_price || "0"
                                        );
                                  return sum + unitPrice * item.quantity;
                                }, 0)
                                .toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="font-medium text-gray-900">
                              Discount
                            </span>
                            <span className="text-gray-900">
                              Rs.{" "}
                              {Number.parseFloat(
                                formData.discount.toString()
                              ).toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between text-base font-semibold pt-2 border-t border-gray-200">
                            <span className="text-green-600">Final Amount</span>
                            <span className="text-green-600">
                              Rs.{" "}
                              {(
                                formData.items.reduce((sum, item) => {
                                  const product = products.find(
                                    (p) => p.id === item.productId
                                  );
                                  const unitPrice =
                                    item.priceType === "Retail"
                                      ? Number.parseFloat(
                                          product?.retail_price || "0"
                                        )
                                      : Number.parseFloat(
                                          product?.wholesale_price || "0"
                                        );
                                  return sum + unitPrice * item.quantity;
                                }, 0) -
                                Number.parseFloat(formData.discount.toString())
                              ).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="border border-gray-300 rounded-lg p-4 mb-6">
                    <h4 className="text-sm font-medium text-gray-900 mb-4">
                      Add Items
                    </h4>
                    <div className="flex items-end gap-3">
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Product
                        </label>
                        <select
                          name="productId"
                          value={currentItem.productId}
                          onChange={handleItemChange}
                          className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-sm text-gray-700 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                        >
                          <option value="0">Select</option>
                          {products.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.product_name} - {product.sku}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Quantity
                        </label>
                        <input
                          type="number"
                          name="quantity"
                          value={
                            currentItem.quantity === 0
                              ? ""
                              : currentItem.quantity
                          }
                          onChange={handleItemChange}
                          placeholder="Qty"
                          min="1"
                          className="w-full px-3 py-2 bg-gray-100 text-black border border-gray-300 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Price Type
                        </label>
                        <select
                          name="priceType"
                          value={currentItem.priceType}
                          onChange={handleItemChange}
                          className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                        >
                          <option value="Retail">Retail</option>
                          <option value="Wholesale">Wholesale</option>
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddItem}
                        className="flex items-center px-4 h-10 bg-black text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-6 border-t border-gray-200">
                  <button
                    type="submit"
                    className="flex-1 h-10 text-sm font-medium text-white bg-black rounded-lg hover:bg-gray-800 transition-colors"
                  >
                    Update Quotation
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditModalOpen(false);
                      setSelectedQuotation(null);
                      setFormData({
                        title: "",
                        customer_name: "",
                        description: "",
                        discount: 0,
                        items: [],
                      });
                    }}
                    className="h-10 px-6 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
