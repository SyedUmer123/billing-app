"use client"
import HeaderSection from "../components/Header"
import StatCard from "../components/StatCard"
import { useEffect, useState } from "react"
import Sidebar from "../components/Sidebar"
import { FileText, X, Download } from "lucide-react"
import Cookies from "js-cookie"
import { useRouter } from "next/navigation"
import ActionButtons from "../components/ActionButtons"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL

interface InvoiceStats {
  totalInvoices: number
  totalAmount: number
  paidInvoices: number
  pendingAmount: number
}

interface Invoice {
  id: number
  invoice_number: string
  customer: string
  invoice_date: string
  total_amount: string
  status: string
}

interface Product {
  id: number
  product_name: string
  retail_price: string
  stock_quantity: number
}

interface User {
  id: number
  name: string
  type: string
}

interface InvoiceItem {
  productId: number
  quantity: number
  productName?: string
  unitPrice?: string
}

export default function InvoiceManagement() {
  const router = useRouter()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [stats, setStats] = useState<InvoiceStats>({
    totalInvoices: 0,
    totalAmount: 0,
    paidInvoices: 0,
    pendingAmount: 0,
  })
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [users, setUsers] = useState<User[]>([])

  // Form states
  const [invoiceNumber, setInvoiceNumber] = useState("")
  const [selectedCustomer, setSelectedCustomer] = useState("")
  const [customerAddress, setCustomerAddress] = useState("")
  const [invoiceDate, setInvoiceDate] = useState("")
  const [taxRate, setTaxRate] = useState<string>("0")
  const [notes, setNotes] = useState("")
  const [items, setItems] = useState<InvoiceItem[]>([])
  const [selectedProduct, setSelectedProduct] = useState("")
  const [quantity, setQuantity] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isViewOpen, setIsViewOpen] = useState(false)
  const [viewingId, setViewingId] = useState<number | null>(null)
  const [viewLoading, setViewLoading] = useState(false)
  const [viewError, setViewError] = useState("")
  const [viewData, setViewData] = useState<any | null>(null)

  // Generate invoice number
  const generateInvoiceNumber = () => {
    const timestamp = Date.now().toString().slice(-6)
    return `INV-${timestamp}`
  }

  // Get auth token
  const getAuthToken = () => {
    const token = Cookies.get("authToken")
    if (!token) {
      router.push("/login")
      return null
    }
    return token
  }

  // Fetch all data
  useEffect(() => {
    fetchAllData()
  }, [])

  const fetchAllData = async () => {
    const token = getAuthToken()
    if (!token) return

    try {
      setIsLoading(true)
      setError("")

      // Fetch stats, invoices, products, and users in parallel
      const [statsRes, invoicesRes, productsRes, usersRes] = await Promise.all([
        fetch(`${API_BASE_URL}/invoices/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE_URL}/invoices/getAll`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE_URL}/products/getAll`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE_URL}/users/getAll`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ])

      if (!statsRes.ok || !invoicesRes.ok || !productsRes.ok || !usersRes.ok) {
        throw new Error("Failed to fetch data")
      }

      const [statsData, invoicesData, productsData, usersData] = await Promise.all([
        statsRes.json(),
        invoicesRes.json(),
        productsRes.json(),
        usersRes.json(),
      ])

      setStats(statsData)
      setInvoices(invoicesData)
      setProducts(productsData)
      setUsers(usersData.filter((u: User) => u.type === "Customer"))
    } catch (err) {
      console.error("Error fetching data:", err)
      setError(err instanceof Error ? err.message : "Failed to load data")
    } finally {
      setIsLoading(false)
    }
  }

  // Open modal and initialize form
  const handleOpenModal = () => {
    setInvoiceNumber(generateInvoiceNumber())
    setInvoiceDate(new Date().toISOString().split("T")[0])
    setSelectedCustomer("")
    setCustomerAddress("")
    setTaxRate("0")
    setNotes("")
    setItems([])
    setIsModalOpen(true)
  }

  // Add item to invoice
  const handleAddItem = () => {
    if (!selectedProduct || !quantity || Number.parseInt(quantity) <= 0) {
      alert("Please select a product and enter a valid quantity")
      return
    }

    const product = products.find((p) => p.id === Number.parseInt(selectedProduct))
    if (!product) return

    if (Number.parseInt(quantity) > product.stock_quantity) {
      alert(`Only ${product.stock_quantity} units available in stock`)
      return
    }

    const newItem: InvoiceItem = {
      productId: product.id,
      quantity: Number.parseInt(quantity),
      productName: product.product_name,
      unitPrice: product.retail_price,
    }

    setItems([...items, newItem])
    setSelectedProduct("")
    setQuantity("")
  }

  // Remove item from invoice
  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  // Calculate total
  const calculateTotal = () => {
    const subtotal = items.reduce((sum, item) => {
      return sum + Number.parseFloat(item.unitPrice || "0") * item.quantity
    }, 0)
    const rate = Number.parseFloat(taxRate)
    const safeRate = isNaN(rate) ? 0 : rate
    const tax = subtotal * (safeRate / 100)
    return (subtotal + tax).toFixed(2)
  }

  // Create invoice
  const handleCreateInvoice = async () => {
    if (!selectedCustomer) {
      alert("Please select a customer")
      return
    }

    if (items.length === 0) {
      alert("Please add at least one item")
      return
    }

    const token = getAuthToken()
    if (!token) return

    try {
      setIsSubmitting(true)
      setError("")

      const payload = {
        invoice_number: invoiceNumber,
        user_id: Number.parseInt(selectedCustomer),
        customer_address: customerAddress,
        invoice_date: invoiceDate,
        tax_rate: isNaN(Number.parseFloat(taxRate)) ? 0 : Number.parseFloat(taxRate),
        notes: notes,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      }

      const response = await fetch(`${API_BASE_URL}/invoices/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to create invoice")
      }

      alert("Invoice created successfully!")
      setIsModalOpen(false)
      fetchAllData()
    } catch (err) {
      console.error("Error creating invoice:", err)
      alert(err instanceof Error ? err.message : "Failed to create invoice")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Delete invoice
  const handleDeleteInvoice = async (id: number, status: string) => {
    if (status !== "Draft" && status !== "Void") {
      alert("Only Draft or Voided invoices can be deleted")
      return
    }

    if (!confirm("Are you sure you want to delete this invoice?")) return

    const token = getAuthToken()
    if (!token) return

    try {
      const response = await fetch(`${API_BASE_URL}/invoices/delete/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.message || "Failed to delete invoice")
      }

      alert("Invoice deleted successfully!")
      fetchAllData()
    } catch (err) {
      console.error("Error deleting invoice:", err)
      alert(err instanceof Error ? err.message : "Failed to delete invoice")
    }
  }

  // Refresh stats after a status change
  const refreshStats = async () => {
    const token = getAuthToken()
    if (!token) return
    try {
      const res = await fetch(`${API_BASE_URL}/invoices/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const next = await res.json()
        setStats(next)
      }
    } catch (e) {
      // intentionally silent to avoid disrupting UX
    }
  }

  // Update invoice status with optimistic UI
  const handleStatusChange = async (id: number, nextStatus: "Draft" | "Sent" | "Paid") => {
    const token = getAuthToken()
    if (!token) return

    // capture previous snapshots for rollback on error
    const prevInvoices = invoices
    const prevStats = stats
    const prevStatus = invoices.find((inv) => inv.id === id)?.status

    // compute optimistic delta for paid count
    const delta = prevStatus === "Paid" ? (nextStatus === "Paid" ? 0 : -1) : nextStatus === "Paid" ? 1 : 0

    // optimistic updates
    setInvoices((curr) => curr.map((inv) => (inv.id === id ? { ...inv, status: nextStatus } : inv)))
    if (delta !== 0) {
      setStats((s) => ({ ...s, paidInvoices: s.paidInvoices + delta }))
    }

    try {
      const res = await fetch(`${API_BASE_URL}/invoices/updateStatus/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.message || "Failed to update invoice status")
      }

      // re-fetch stats to ensure full accuracy (e.g., pendingAmount) after success
      await refreshStats()
    } catch (err) {
      // rollback optimistic changes on error
      setInvoices(prevInvoices)
      setStats(prevStats)
      alert(err instanceof Error ? err.message : "Failed to update invoice status")
    }
  }

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  // Normalize invoice details
  const normalizeInvoiceDetails = (raw: any) => {
    const src = raw?.data || raw?.invoice || raw

    const itemsRaw = src?.items || raw?.items || raw?.invoice_items || []
    const items = Array.isArray(itemsRaw) ? itemsRaw : []

    const normItems = items.map((it: any) => {
      const qty = Number.parseFloat(it?.quantity ?? it?.qty ?? 0) || 0
      const rate = Number.parseFloat(it?.unit_price ?? it?.unitPrice ?? it?.price ?? it?.rate ?? 0) || 0
      return {
        product_name: it?.product_name || it?.name || it?.productName || it?.product?.name || "",
        sku: it?.sku || it?.SKU || it?.product?.sku || "",
        quantity: qty,
        unit_price: rate,
      }
    })

    const subtotal =
      src?.subtotal != null
        ? Number.parseFloat(src.subtotal)
        : normItems.reduce((sum: number, it: any) => sum + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0), 0)

    const tax_rate = Number.parseFloat(src?.tax_rate ?? src?.taxRate ?? 0) || 0
    const tax_amount =
      src?.tax_amount != null ? Number.parseFloat(src.tax_amount) : subtotal * (isNaN(tax_rate) ? 0 : tax_rate / 100)
    const total =
      src?.total != null
        ? Number.parseFloat(src.total)
        : Number.parseFloat(src?.total_amount ?? String(subtotal + tax_amount))

    // Enhanced customer name resolution
    let customerName = src?.customer || src?.customer_name || src?.user?.name || raw?.customer?.name

    // If customer name is still not found, try to get it from the invoices list using user_id
    if (!customerName || customerName === "N/A") {
      const userId = src?.user_id || raw?.user_id
      if (userId) {
        // First try to find from invoices list
        const foundInvoice = invoices.find((inv) => inv.id === (src?.id || raw?.id))
        if (foundInvoice && foundInvoice.customer) {
          customerName = foundInvoice.customer
        } else {
          // Try to find from users list
          const foundUser = users.find((u) => u.id === userId)
          if (foundUser) {
            customerName = foundUser.name
          }
        }
      }
    }

    // Final fallback
    if (!customerName) {
      customerName = "N/A"
    }

    return {
      invoice_number: src?.invoice_number || src?.number,
      customer: customerName,
      customer_address: src?.customer_address || src?.address || raw?.customer_address || "N/A",
      invoice_date: src?.invoice_date || src?.date,
      items: normItems,
      subtotal,
      tax_rate,
      tax_amount,
      total,
      notes: src?.notes ?? src?.note ?? src?.description ?? raw?.notes ?? "",
      status: src?.status || "Draft",
    }
  }

  // Handle export invoice
  const handleExportInvoice = async (id: number) => {
    const token = getAuthToken()
    if (!token) return

    try {
      const raw = await fetchInvoiceDetailsVariants(id, token)
      const normalized = normalizeInvoiceDetails(raw)

      const formattedDate = formatDate(normalized.invoice_date)

      let content = `INVOICE: ${normalized.invoice_number}\n`
      content += `Date: ${formattedDate}\n\n`
      content += `Customer: ${normalized.customer}\n`
      content += `Address: ${normalized.customer_address}\n\n`
      content += `ITEMS:\n`

      normalized.items.forEach((item: any, index: number) => {
        const total = Number.parseFloat(item.unit_price || "0") * item.quantity
        content += `${index + 1}. ${item.product_name} (${item.sku})\n`
        content += `    Quantity: ${item.quantity}\n`
        content += `    Rate: Rs. ${Number.parseFloat(item.unit_price || "0").toFixed(2)}\n`
        content += `    Amount: Rs. ${total.toFixed(2)}\n\n`
      })

      content += `Subtotal: Rs. ${Number.parseFloat(String(normalized.subtotal) || "0").toFixed(2)}\n`
      content += `Tax (${Number.parseFloat(String(normalized.tax_rate) || "0") || 0}%): Rs. ${Number.parseFloat(
        String(normalized.tax_amount) || "0",
      ).toFixed(2)}\n`
      content += `TOTAL: Rs. ${Number.parseFloat(String(normalized.total) || "0").toFixed(2)}\n\n`

      if (normalized.notes) {
        content += `Notes: ${normalized.notes}\n`
      }

      content += `Status: ${normalized.status}\n`

      const blob = new Blob([content], { type: "text/plain" })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `invoice_${normalized.invoice_number.replace(/\s+/g, "_")}.txt`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      alert("Invoice exported successfully")
    } catch (err) {
      console.error("Error exporting invoice:", err)
      alert(err instanceof Error ? err.message : "Failed to export invoice")
    }
  }

  // Open/close handlers for the view modal with details fetch
  const handleOpenView = async (id: number) => {
    const token = getAuthToken()
    if (!token) return
    setViewingId(id)
    setIsViewOpen(true)
    setViewLoading(true)
    setViewError("")
    setViewData(null)

    try {
      const raw = await fetchInvoiceDetailsVariants(id, token)
      const normalized = normalizeInvoiceDetails(raw)
      setViewData(normalized)
    } catch (err) {
      console.error("Error fetching invoice details:", err)
      setViewError(err instanceof Error ? err.message : "Failed to load invoice")
    } finally {
      setViewLoading(false)
    }
  }

  // Close the view modal
  const handleCloseView = () => {
    setIsViewOpen(false)
    setViewingId(null)
    setViewData(null)
    setViewError("")
    setViewLoading(false)
  }

  // Fetch invoice details using the correct API endpoint
  async function fetchInvoiceDetailsVariants(id: number, token: string) {
    try {
      const res = await fetch(`${API_BASE_URL}/invoices/getOne/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.message || "Failed to fetch invoice details")
      }

      const raw = await res.json()
      return raw
    } catch (error) {
      console.error("Error fetching invoice details:", error)
      throw error
    }
  }

  return (
    <div className="flex min-h-screen bg-white">
      {/* Sidebar */}
      <Sidebar activeTab="Invoice Creation" />

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="p-6">
          {/* Header */}
          <HeaderSection title="Invoice Management" buttonLabel="Create Invoice" onClick={handleOpenModal} />

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}
          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-4">
            {[
              {
                label: "Total Invoices",
                value: isLoading ? "..." : stats.totalInvoices.toString(),
                valueColor: "text-gray-900",
                iconColor: "text-blue-500",
              },
              {
                label: "Total Amount",
                value: isLoading ? "..." : `Rs ${stats.totalAmount.toFixed(2)}`,
                valueColor: "text-green-600",
                iconColor: "text-green-500",
              },
              {
                label: "Paid Invoices",
                value: isLoading ? "..." : stats.paidInvoices,
                valueColor: "text-purple-600",
                iconColor: "text-purple-500",
              },
              {
                label: "Pending Amount",
                value: isLoading ? "..." : `Rs ${stats.pendingAmount.toFixed(2)}`,
                valueColor: "text-orange-600",
                iconColor: "text-orange-500",
              },
            ].map((card, idx) => (
              <StatCard
                key={idx}
                label={card.label}
                value={card.value}
                valueColor={card.valueColor}
                icon={<FileText size={30} className={card.iconColor} />}
              />
            ))}
          </div>

          {/* All Invoices Section */}
          <div className="bg-white rounded-lg border border-gray-200">
            <div className="px-5 py-3 border-gray-200">
              <h3 className="text-[13px] font-medium text-gray-900">All Invoices</h3>
            </div>
            {isLoading ? (
              <div className="py-10 px-6 text-center">
                <p className="text-[13px] text-gray-500">Loading invoices...</p>
              </div>
            ) : invoices.length === 0 ? (
              <div className="py-10 px-6 text-center">
                <p className="text-[13px] text-gray-500">
                  No invoices found. Create your first invoice to get started.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white">
                    <tr className="border-b border-gray-200">
                      <th className="px-5 py-3 text-left text-xs font-bold text-gray-900">Invoice #</th>
                      <th className="px-5 py-3 text-left text-xs font-bold text-gray-700">Customer</th>
                      <th className="px-5 py-3 text-left text-xs font-bold text-gray-700">Date</th>
                      <th className="px-5 py-3 text-left text-xs font-bold text-gray-700">Amount</th>
                      <th className="px-5 py-3 text-left text-xs font-bold text-gray-700">Status</th>
                      <th className="px-5 py-3 text-left text-xs font-bold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {invoices.map((invoice) => (
                      <tr key={invoice.id} className="hover:bg-gray-50">
                        <td className="px-5 py-3 text-xs font-bold text-gray-900">{invoice.invoice_number}</td>
                        <td className="px-5 py-3 text-xs text-gray-900">{invoice.customer}</td>
                        <td className="px-5 py-3 text-xs text-gray-600">{formatDate(invoice.invoice_date)}</td>
                        <td className="px-5 py-3 text-xs text-gray-900">
                          Rs {Number.parseFloat(invoice.total_amount).toFixed(2)}
                        </td>
                        <td className="px-5 py-3">
                          <select
                            value={invoice.status}
                            onChange={(e) =>
                              handleStatusChange(invoice.id, e.target.value as "Draft" | "Sent" | "Paid")
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border border-gray-200 bg-gray-100 text-gray-700 hover:bg-gray-200"
                            aria-label="Change invoice status"
                          >
                            <option value="Draft">Draft</option>
                            <option value="Sent">Sent</option>
                            <option value="Paid">Paid</option>
                          </select>
                        </td>
                        <td className="px-5 py-3">
                          <ActionButtons
                            showDownload={true}
                            showEdit={false}
                            onView={() => handleOpenView(invoice.id)}
                            onDownload={() => handleExportInvoice(invoice.id)}
                            onDelete={() => handleDeleteInvoice(invoice.id, invoice.status)}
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

        {/* Modal for creating new invoice */}
        {isModalOpen && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-xl max-h-[90vh] overflow-hidden">
              {/* Modal Header */}
              <div className="flex items-start justify-between px-6 py-4 border-b border-gray-200">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Create New Invoice</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Create a new invoice by selecting a customer and adding products.
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="px-6 py-4 overflow-y-auto max-h-[calc(90vh-140px)]">
                {/* Invoice Number and Customer */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Invoice Number</label>
                    <input
                      type="text"
                      value={invoiceNumber}
                      readOnly
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-gray-50 text-gray-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Customer</label>
                    <select
                      value={selectedCustomer}
                      onChange={(e) => setSelectedCustomer(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select customer</option>
                      {users.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Customer Address */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Customer Address</label>
                  <textarea
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Enter customer address"
                    rows={2}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                {/* Add Items Section */}
                <div className="mb-6">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">Add Items</h4>
                  <div className="flex gap-3 mb-4">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-gray-700 mb-1.5">Product</label>
                      <select
                        value={selectedProduct}
                        onChange={(e) => setSelectedProduct(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select product</option>
                        {products.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.product_name} - Rs {product.retail_price}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-32">
                      <label className="block text-xs font-medium text-gray-700 mb-1.5">Quantity</label>
                      <input
                        type="number"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder="Enter quantity"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        onClick={handleAddItem}
                        className="px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors"
                      >
                        Add Item
                      </button>
                    </div>
                  </div>

                  {/* Items Table */}
                  {items.length > 0 && (
                    <div className="border border-gray-200 rounded-lg overflow-hidden mb-6">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left font-medium text-gray-700">Product</th>
                            <th className="px-4 py-2 text-left font-medium text-gray-700">SKU</th>
                            <th className="px-4 py-2 text-center font-medium text-gray-700">Quantity</th>
                            <th className="px-4 py-2 text-right font-medium text-gray-700">Rate</th>
                            <th className="px-4 py-2 text-right font-medium text-gray-700">Amount</th>
                            <th className="px-4 py-2 text-center font-medium text-gray-700">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {items.map((item, index) => {
                            const product = products.find((p) => p.id === item.productId)
                            const amount = Number.parseFloat(item.unitPrice || "0") * item.quantity
                            return (
                              <tr key={index} className="bg-white">
                                <td className="px-4 py-2 text-gray-900">{item.productName}</td>
                                <td className="px-4 py-2 text-gray-600">{product?.id ? `PRD-${product.id}` : "-"}</td>
                                <td className="px-4 py-2 text-center text-gray-900">{item.quantity}</td>
                                <td className="px-4 py-2 text-right text-gray-900">Rs. {item.unitPrice}</td>
                                <td className="px-4 py-2 text-right text-gray-900">Rs. {amount.toFixed(2)}</td>
                                <td className="px-4 py-2 text-center">
                                  <ActionButtons
                                    showView={false}
                                    showDownload={false}
                                    showEdit={false}
                                    onDelete={() => handleRemoveItem(index)}
                                  />
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Invoice Totals */}
                <div className="mb-6">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3">Invoice Totals</h4>
                  <div className="space-y-3">
                    <div className="flex items-center gap-4">
                      <label className="text-sm text-gray-700 w-32">Tax Rate (%)</label>
                      <input
                        type="number"
                        value={taxRate}
                        onChange={(e) => setTaxRate(e.target.value)}
                        placeholder="0"
                        className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="flex justify-between text-sm pt-3">
                      <span className="text-gray-700">Subtotal:</span>
                      <span className="text-gray-900 font-medium">
                        Rs.{" "}
                        {items
                          .reduce((sum, item) => sum + Number.parseFloat(item.unitPrice || "0") * item.quantity, 0)
                          .toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-700">Tax ({taxRate || 0}%):</span>
                      <span className="text-gray-900 font-medium">
                        Rs.{" "}
                        {(
                          (items.reduce(
                            (sum, item) => sum + Number.parseFloat(item.unitPrice || "0") * item.quantity,
                            0,
                          ) *
                            (Number.parseFloat(taxRate) || 0)) /
                          100
                        ).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-semibold pt-2 border-t border-gray-200">
                      <span className="text-gray-900">Total:</span>
                      <span className="text-gray-900">Rs. {calculateTotal()}</span>
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Notes</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Enter invoice notes"
                    rows={3}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateInvoice}
                  disabled={isSubmitting}
                  className="px-6 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Creating..." : "Create Invoice"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal for viewing invoice details */}
        {isViewOpen && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 pointer-events-auto">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[85vh] overflow-hidden pointer-events-auto">
              {/* Modal Header */}
              <div className="flex items-start justify-between px-6 py-4 border-b border-gray-200">
                <div>
                  <h3 className="text-base font-semibold text-gray-900">
                    Invoice Details -{" "}
                    {viewData?.invoice_number || invoices.find((i) => i.id === viewingId)?.invoice_number || ""}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Complete details of the invoice including all items and totals.
                  </p>
                </div>
                <button
                  onClick={handleCloseView}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="px-6 py-4 overflow-y-auto max-h-[calc(85vh-140px)]">
                {viewLoading ? (
                  <div className="py-8 text-center">
                    <p className="text-sm text-gray-500">Loading details...</p>
                  </div>
                ) : viewError ? (
                  <div className="py-8 text-center">
                    <p className="text-sm text-red-600">{viewError}</p>
                  </div>
                ) : (
                  <>
                    {/* Customer and Date Info */}
                    <div className="grid grid-cols-2 gap-6 mb-6">
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-1">Customer</p>
                        <p className="text-sm text-gray-900">
                          {viewData?.customer || invoices.find((i) => i.id === viewingId)?.customer || "-"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-1">Date</p>
                        <p className="text-sm text-gray-900">
                          {(() => {
                            const raw = viewData?.invoice_date || invoices.find((i) => i.id === viewingId)?.invoice_date
                            return raw ? formatDate(raw) : "-"
                          })()}
                        </p>
                      </div>
                    </div>

                    {/* Items Section */}
                    <div className="mb-6">
                      <h4 className="text-sm font-medium text-gray-900 mb-3">Items</h4>
                      <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left font-medium text-gray-700">Product</th>
                              <th className="px-3 py-2 text-left font-medium text-gray-700">SKU</th>
                              <th className="px-3 py-2 text-right font-medium text-gray-700">Quantity</th>
                              <th className="px-3 py-2 text-right font-medium text-gray-700">Rate</th>
                              <th className="px-3 py-2 text-right font-medium text-gray-700">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {(viewData?.items || []).map((it: any, idx: number) => {
                              const qty = Number.parseFloat(it?.quantity ?? 0) || 0
                              const rate = Number.parseFloat(it?.unit_price ?? it?.unitPrice ?? 0) || 0
                              const amount = qty * rate
                              return (
                                <tr key={idx} className="bg-white">
                                  <td className="px-3 py-2 text-gray-900">
                                    {it?.product_name || it?.productName || "-"}
                                  </td>
                                  <td className="px-3 py-2 text-gray-600">{it?.sku || "-"}</td>
                                  <td className="px-3 py-2 text-right text-gray-900">
                                    {Number.isFinite(qty) ? qty : "-"}
                                  </td>
                                  <td className="px-3 py-2 text-right text-gray-900">
                                    Rs. {Number.isFinite(rate) ? rate.toFixed(2) : "0.00"}
                                  </td>
                                  <td className="px-3 py-2 text-right text-gray-900">
                                    Rs. {Number.isFinite(amount) ? amount.toFixed(2) : "0.00"}
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Totals Section */}
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Subtotal</span>
                        <span className="text-gray-900">
                          Rs. {Number.parseFloat(viewData?.subtotal ?? 0).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">
                          Tax ({Number.parseFloat(String(viewData?.tax_rate) || "0") || 0}
                          %)
                        </span>
                        <span className="text-gray-900">
                          Rs.{" "}
                          {Number.parseFloat(
                            viewData?.tax_amount ??
                              (Number.parseFloat(viewData?.subtotal ?? 0) || 0) *
                                ((Number.parseFloat(String(viewData?.tax_rate) || "0") || 0) / 100),
                          ).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-gray-200">
                        <span className="font-semibold text-gray-900">Total</span>
                        <span className="font-semibold text-gray-900">
                          Rs.{" "}
                          {Number.parseFloat(
                            viewData?.total ?? invoices.find((i) => i.id === viewingId)?.total_amount ?? 0,
                          ).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Notes Section */}
                    {viewData?.notes && (
                      <div className="mt-6 pt-6 border-t border-gray-200">
                        <p className="text-xs font-medium text-gray-500 mb-1">Notes</p>
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{viewData.notes}</p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-gray-200">
                {/* Totals Summary */}
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">Subtotal</span>
                    <span className="text-gray-900">Rs. {Number.parseFloat(viewData?.subtotal ?? 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-700">Discount</span>
                    <span className="text-gray-900">Rs. 0.00</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold">
                    <span className="text-green-600">Final Amount</span>
                    <span className="text-green-600">
                      Rs.{" "}
                      {Number.parseFloat(
                        viewData?.total ?? invoices.find((i) => i.id === viewingId)?.total_amount ?? 0,
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleExportInvoice(viewingId!)}
                    className="flex-1 h-10 flex items-center justify-center gap-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Export
                  </button>
                  <button
                    onClick={handleCloseView}
                    className="h-10 px-6 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
