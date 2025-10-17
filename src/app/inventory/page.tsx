"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Package, AlertTriangle, Trash, X, Edit2 } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import Cookies from "js-cookie"
import Sidebar from "../components/Sidebar"
import HeaderSection from "../components/Header"
import StatCard from "../components/StatCard"
import ActionButtons from "../components/ActionButtons"

// ✅ Use the shared Sidebar component

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL

interface Product {
  id: number
  product_name: string
  sku: string
  category: string
  wholesale_price: string
  retail_price: string
  stock_quantity: number
  unit: string
  status: string
  description?: string
  minimum_stock_level?: number
}

interface ProductStats {
  totalProducts: number
  totalValue: string
  lowStockItems: number
  categories: number
}

interface LowStockProduct {
  product_name: string
  stock_quantity: number
  unit: string
}

interface ProductFormData {
  product_name: string
  sku: string
  category: string
  unit: string
  description: string
  wholesale_price: string
  retail_price: string
  stock_quantity: string
  minimum_stock_level: string
}

const isValidNumber = (s: string, allowDecimal = true) => {
  if (s === undefined || s === null) return false
  const str = s.toString().trim()
  if (str === "") return false
  if (/[eE]/.test(str)) return false // block scientific notation or incomplete exponent like "1e"
  const pattern = allowDecimal ? /^\d+(\.\d+)?$/ : /^\d+$/
  return pattern.test(str)
}

const handleNumericChange =
  (setFormData: React.Dispatch<React.SetStateAction<ProductFormData>>, allowDecimal: boolean) =>
  (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name } = e.target
    let value = e.target.value

    // Strip disallowed characters (allow only digits and optionally one decimal point)
    value = value.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, "")
    if (allowDecimal) {
      const parts = value.split(".")
      if (parts.length > 2) {
        value = parts[0] + "." + parts.slice(1).join("") // keep only the first dot
      }
    }

    setFormData((prev) => ({ ...prev, [name]: value }))
  }

export default function InventoryManagement() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [lowStockProducts, setLowStockProducts] = useState<LowStockProduct[]>([])
  const [stats, setStats] = useState<ProductStats>({
    totalProducts: 0,
    totalValue: "0.00",
    lowStockItems: 0,
    categories: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [formData, setFormData] = useState<ProductFormData>({
    product_name: "",
    sku: "",
    category: "",
    unit: "",
    description: "",
    wholesale_price: "",
    retail_price: "",
    stock_quantity: "",
    minimum_stock_level: "",
  })

  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    fetchProducts()
    fetchStats()
    fetchLowStockProducts()
  }, [])

  const getAuthHeaders = () => {
    const token = Cookies.get("authToken")
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    }
  }

  const fetchProducts = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/getAll`, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) {
        if (response.status === 401) {
          router.push("/login")
          return
        }
        throw new Error("Failed to fetch products")
      }

      const data = await response.json()
      setProducts(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch products")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/getStats`, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error("Failed to fetch stats")

      const data = await response.json()
      setStats(data)
    } catch (err) {
      console.error("Error fetching stats:", err)
    }
  }

  const fetchLowStockProducts = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/lowStock`, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error("Failed to fetch low stock products")

      const data = await response.json()
      setLowStockProducts(data)
    } catch (err) {
      console.error("Error fetching low stock products:", err)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const resetForm = () => {
    setFormData({
      product_name: "",
      sku: "",
      category: "",
      unit: "",
      description: "",
      wholesale_price: "",
      retail_price: "",
      stock_quantity: "",
      minimum_stock_level: "",
    })
    setEditingProduct(null)
    setError("")
  }

  const handleAddProduct = async () => {
    setError("")

    if (!formData.product_name || !formData.wholesale_price || !formData.retail_price) {
      setError("Product Name, Wholesale Price, and Retail Price are required.")
      return
    }

    if (!isValidNumber(formData.wholesale_price, true) || !isValidNumber(formData.retail_price, true)) {
      setError("Please enter a number")
      return
    }
    if (formData.stock_quantity && !isValidNumber(formData.stock_quantity, false)) {
      setError("Please enter a number in stock quantity")
      return
    }
    if (formData.minimum_stock_level && !isValidNumber(formData.minimum_stock_level, false)) {
      setError("Please enter a number")
      return
    }

    try {
      const payload = {
        product_name: formData.product_name,
        sku: formData.sku || undefined,
        category: formData.category || undefined,
        unit: formData.unit || undefined,
        description: formData.description || undefined,
        wholesale_price: Number.parseFloat(formData.wholesale_price),
        retail_price: Number.parseFloat(formData.retail_price),
        stock_quantity: formData.stock_quantity ? Number.parseInt(formData.stock_quantity) : 0,
        minimum_stock_level: formData.minimum_stock_level ? Number.parseInt(formData.minimum_stock_level) : 0,
      }

      const response = await fetch(`${API_BASE_URL}/products/add`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to add product")
      }

      await fetchProducts()
      await fetchStats()
      await fetchLowStockProducts()

      setIsModalOpen(false)
      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add product")
    }
  }

  const handleUpdateProduct = async () => {
    if (!editingProduct) return

    setError("")

    if (!formData.product_name || !formData.wholesale_price || !formData.retail_price) {
      setError("Product Name, Wholesale Price, and Retail Price are required.")
      return
    }

    if (!isValidNumber(formData.wholesale_price, true) || !isValidNumber(formData.retail_price, true)) {
      setError("Please enter a number")
      return
    }
    if (formData.stock_quantity && !isValidNumber(formData.stock_quantity, false)) {
      setError("Please enter a number in stock quantity")
      return
    }
    if (formData.minimum_stock_level && !isValidNumber(formData.minimum_stock_level, false)) {
      setError("Please enter a number")
      return
    }

    try {
      const payload = {
        product_name: formData.product_name,
        sku: formData.sku || undefined,
        category: formData.category || undefined,
        unit: formData.unit || undefined,
        description: formData.description || undefined,
        wholesale_price: Number.parseFloat(formData.wholesale_price),
        retail_price: Number.parseFloat(formData.retail_price),
        stock_quantity: formData.stock_quantity ? Number.parseInt(formData.stock_quantity) : 0,
        minimum_stock_level: formData.minimum_stock_level ? Number.parseInt(formData.minimum_stock_level) : 0,
      }

      const response = await fetch(`${API_BASE_URL}/products/update/${editingProduct.id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to update product")
      }

      await fetchProducts()
      await fetchStats()
      await fetchLowStockProducts()

      setIsModalOpen(false)
      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update product")
    }
  }

  const handleDeleteProduct = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product?")) return

    try {
      const response = await fetch(`${API_BASE_URL}/products/delete/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete product")
      }

      await fetchProducts()
      await fetchStats()
      await fetchLowStockProducts()
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete product")
    }
  }

  const handleEditClick = (product: Product) => {
    setEditingProduct(product)
    setFormData({
      product_name: product.product_name,
      sku: product.sku,
      category: product.category || "",
      unit: product.unit || "",
      description: product.description || "",
      wholesale_price: product.wholesale_price,
      retail_price: product.retail_price,
      stock_quantity: product.stock_quantity.toString(),
      minimum_stock_level: product.minimum_stock_level?.toString() || "",
    })
    setIsModalOpen(true)
  }

  const handleModalClose = () => {
    setIsModalOpen(false)
    resetForm()
  }

  return (
    <div className="flex h-screen bg-gray-50 font-[Arimo]">
      <Sidebar activeTab={"Inventory"} />

      <div className="flex-1 overflow-auto bg-white">
        <div className="p-6">
          <HeaderSection title="Inventory Management" buttonLabel="Add Product" onClick={() => setIsModalOpen(true)} />

          <div className="grid grid-cols-4 gap-4 mb-6">
            <StatCard
              label="Total Products"
              value={stats.totalProducts}
              valueColor="text-gray-900"
              icon={<Package size={30} className="text-blue-500" />}
            />

            <StatCard
              label="Total Value"
              value={`Rs. ${Number.parseFloat(stats.totalValue).toFixed(2)}`}
              valueColor="text-green-600"
              icon={<Package size={30} className="text-green-500" />}
            />

            <StatCard
              label="Low Stock Items"
              value={stats.lowStockItems}
              valueColor="text-red-600"
              icon={<AlertTriangle size={30} className="text-red-500" />}
            />

            <StatCard
              label="Categories"
              value={stats.categories}
              valueColor="text-purple-600"
              icon={<Package size={30} className="text-purple-500" />}
            />
          </div>

          {lowStockProducts.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-5 mb-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-red-900 mb-2">Low Stock Alert</h4>
                  <p className="text-sm text-red-800 mb-3">The following products are running low on stock:</p>
                  <div className="flex flex-wrap gap-2">
                    {lowStockProducts.map((product, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-full"
                      >
                        {product.product_name} ({product.stock_quantity} {product.unit})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm font-[Arimo]">
            <div className="px-5 pt-4 pb-7">
              <h3 className="text-[14px] font-medium text-gray-900">All Products</h3>
            </div>

            {isLoading ? (
              <div className="p-12 text-center">
                <p className="text-gray-500 text-sm">Loading products...</p>
              </div>
            ) : products.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-gray-500 text-sm">No products found. Add your first product to get started.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 bg-white font-bold">
                      <th className="px-6 py-3 text-left text-[12px] font-bold text-gray-800 tracking-wide">
                        Name / SKU
                      </th>
                      <th className="px-6 py-3 text-left text-[12px] font-bold text-gray-800 tracking-wide">
                        Category
                      </th>
                      <th className="px-6 py-3 text-left text-[12px] font-bold text-gray-800 tracking-wide">
                        Wholesale Price
                      </th>
                      <th className="px-6 py-3 text-left text-[12px] font-bold text-gray-800 tracking-wide">
                        Retail Price
                      </th>
                      <th className="px-6 py-3 text-left text-[12px] font-bold text-gray-800 tracking-wide">Stock</th>
                      <th className="px-6 py-3 text-left text-[12px] font-bold text-gray-800 tracking-wide">Status</th>
                      <th className="px-6 py-3 text-left text-[12px] font-bold text-gray-800 tracking-wide">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {products.map((product) => (
                      <tr key={product.id} className="border-t border-gray-100 hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-sm font-normal text-gray-900">{product.product_name}</p>
                            <p className="text-xs text-gray-500">{product.sku}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">{product.category || "-"}</td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          Rs. {Number.parseFloat(product.wholesale_price).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          Rs. {Number.parseFloat(product.retail_price).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {product.stock_quantity} {product.unit}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-block px-3 py-1 text-xs font-semibold whitespace-nowrap rounded ${
                              product.status === "Low Stock" ? "bg-red-700 text-white" : "bg-black text-white"
                            }`}
                          >
                            {product.status}
                          </span>
                        </td>
                       <td className="px-6 py-4">
  <ActionButtons
    showView={false}
    showDownload={false}
    onEdit={() => handleEditClick(product)}
    onDelete={() => handleDeleteProduct(product.id)}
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
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/30">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-md border border-gray-300">
            <div className="flex items-center justify-between p-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {editingProduct ? "Update product details" : "Add a new product to your inventory"}
                </p>
              </div>
              <button onClick={handleModalClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 pb-3 max-h-[70vh] overflow-y-auto">
              {error && (
                <div className="mb-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1.5">
                    Product Name <span className="text-black">*</span>
                  </label>
                  <input
                    type="text"
                    name="product_name"
                    value={formData.product_name}
                    onChange={handleInputChange}
                    placeholder="Enter product name"
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-gray-300 focus:border-gray-300 bg-gray-100 placeholder-gray-500 text-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1.5">SKU</label>
                  <input
                    type="text"
                    name="sku"
                    value={formData.sku}
                    onChange={handleInputChange}
                    placeholder="Auto-generated if empty"
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-gray-300 focus:border-gray-300 bg-gray-100 placeholder-gray-500 text-gray-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1.5">Category</label>
                  <input
                    type="text"
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    placeholder="Enter category"
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-gray-300 focus:border-gray-300 bg-gray-100 placeholder-gray-500 text-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1.5">Unit</label>
                  <input
                    type="text"
                    name="unit"
                    value={formData.unit}
                    onChange={handleInputChange}
                    placeholder="e.g., pcs, kg, ltr"
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-gray-300 focus:border-gray-300 bg-gray-100 placeholder-gray-500 text-gray-700"
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="block text-xs font-bold text-gray-900 mb-1.5">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Enter product description"
                  rows={2}
                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-gray-300 focus:border-gray-300 resize-none bg-gray-100 placeholder-gray-500 text-gray-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1.5">
                    Wholesale Price (PKR) <span className="text-black">*</span>
                  </label>
                  <input
                    type="text"
                    name="wholesale_price"
                    value={formData.wholesale_price}
                    onChange={handleNumericChange(setFormData, true)}
                    inputMode="decimal"
                    placeholder="Enter wholesale price"
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-gray-300 focus:border-gray-300 bg-gray-100 placeholder-gray-500 text-gray-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-900 mb-1.5">
                    Retail Price (PKR) <span className="text-black">*</span>
                  </label>
                  <input
                    type="text"
                    name="retail_price"
                    value={formData.retail_price}
                    onChange={handleNumericChange(setFormData, true)}
                    inputMode="decimal"
                    placeholder="Enter retail price"
                    className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-gray-300 focus:border-gray-300 bg-gray-100 placeholder-gray-500 text-gray-700"
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="block text-xs font-bold text-gray-900 mb-1.5">Stock Quantity</label>
                <input
                  type="text"
                  name="stock_quantity"
                  value={formData.stock_quantity}
                  onChange={handleNumericChange(setFormData, false)}
                  inputMode="numeric"
                  placeholder="Enter stock quantity"
                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-gray-300 focus:border-gray-300 bg-gray-100 placeholder-gray-500 text-gray-700"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-1.5">Minimum Stock Level</label>
                <input
                  type="text"
                  name="minimum_stock_level"
                  value={formData.minimum_stock_level}
                  onChange={handleNumericChange(setFormData, false)}
                  inputMode="numeric"
                  placeholder="Enter minimum stock level"
                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-gray-300 focus:border-gray-300 bg-gray-100 placeholder-gray-500 text-gray-700"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 p-4">
              <button
                onClick={editingProduct ? handleUpdateProduct : handleAddProduct}
                className="flex-1 px-4 py-1.5 text-xs font-medium text-white bg-black rounded-lg hover:bg-gray-800 transition-colors"
              >
                {editingProduct ? "Update Product" : "Add Product"}
              </button>
              <button
                onClick={handleModalClose}
                className="px-4 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}