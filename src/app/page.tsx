"use client"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { Package, BookOpen, FileText } from "lucide-react"
import { LuBanknote, LuUser } from "react-icons/lu"
import Sidebar from "./components/Sidebar"
import Cookies from "js-cookie"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL

export default function AccountingDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    products: 0,
    totalEntries: 0,
    invoices: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const router = useRouter()

  // Fetch dashboard stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        setIsLoading(true)
        setError("")
        
        // Get the auth token from cookies
        const token = Cookies.get("authToken")
        
        if (!token) {
          // Redirect to login if no token
          router.push("/login")
          return
        }

        const response = await fetch(`${API_BASE_URL}/dashboard/all-stats`, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        })

        if (!response.ok) {
          if (response.status === 401) {
            // Token is invalid or expired, redirect to login
            Cookies.remove("authToken")
            router.push("/login")
            return
          }
          throw new Error("Failed to fetch dashboard stats")
        }

        const data = await response.json()
        setStats({
          totalUsers: data.totalUsers || 0,
          products: data.products || 0,
          totalEntries: data.totalEntries || 0,
          invoices: data.invoices || 0,
        })
      } catch (err) {
        console.error("Error fetching dashboard stats:", err)
        setError(err instanceof Error ? err.message : "An error occurred")
      } finally {
        setIsLoading(false)
      }
    }

    fetchStats()
  }, [router])

  const features = [
    {
      title: "Asset Management",
      description: "Manage banks, cash, and other assets",
      icon: LuBanknote,
      color: "text-green-600",
      bgColor: "bg-green-50",
      path: "/assets",
    },
    {
      title: "Inventory",
      description: "Manage products and stock levels",
      icon: Package,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      path: "/inventory",
    },
    {
      title: "Ledger Management",
      description: "Add users, record transactions & view ledgers",
      icon: BookOpen,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      path: "/ledger",
    },
    {
      title: "Create Invoice",
      description: "Generate invoices for customers",
      icon: FileText,
      color: "text-red-600",
      bgColor: "bg-red-50",
      path: "/invoice",
    },
  ]

  const statCards = [
    { label: "Total Users", value: stats.totalUsers, icon: LuUser, color: "text-blue-600" },
    { label: "Products", value: stats.products, icon: Package, color: "text-purple-600" },
    { label: "Total Entries", value: stats.totalEntries, icon: BookOpen, color: "text-orange-600" },
    { label: "Invoices", value: stats.invoices, icon: FileText, color: "text-red-600" },
  ]

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activeTab="Dashboard" />

      <div className="flex-1 overflow-auto bg-white">
        <div className="px-12 py-8">
          <div className="text-center mb-10">
            <h2 className="font-arimo text-[24px] font-bold text-black mb-2">
              Accounting & Inventory Management System
            </h2>
            <p className="font-arimo text-[16px] text-gray-600">
              Manage your business finances, inventory, and customer relationships
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <div
                  key={feature.title}
                  onClick={() => feature.path && router.push(feature.path)}
                  className="bg-white border border-gray-200 rounded-lg p-6 flex flex-col items-center text-center hover:shadow-sm transition-shadow cursor-pointer"
                >
                  <div className={`rounded-full p-3.5 ${feature.bgColor} mb-5`}>
                    <Icon className={`w-7 h-7 ${feature.color}`} strokeWidth={2} />
                  </div>
                  <h3 className="text-base font-medium text-gray-900 mb-2.5">{feature.title}</h3>
                  <p className="text-[13px] text-gray-500 leading-relaxed">{feature.description}</p>
                </div>
              )
            })}
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {statCards.map((stat) => {
              const Icon = stat.icon
              return (
                <div
                  key={stat.label}
                  className="bg-white border border-gray-200 rounded-lg p-5 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs text-gray-500 mb-2">{stat.label}</p>
                    <p className="text-3xl font-semibold text-gray-900">
                      {isLoading ? (
                        <span className="text-gray-400">...</span>
                      ) : (
                        stat.value
                      )}
                    </p>
                  </div>
                  <Icon className={`w-10 h-10 ${stat.color}`} strokeWidth={1.5} />
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}