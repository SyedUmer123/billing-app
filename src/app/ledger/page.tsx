"use client"

import { useState, useEffect } from "react"
import { DollarSign, User, Eye, X, ChevronDown, Check } from "lucide-react"
import { BsGraphUpArrow, BsGraphDownArrow } from "react-icons/bs"
import Sidebar from "../components/Sidebar"
import { FiUsers } from "react-icons/fi"
import StatCard from "../components/StatCard"
import Cookies from "js-cookie"
import { useRouter } from "next/navigation"
import ActionButtons from "../components/ActionButtons"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL

interface Account {
  id: number
  account_name: string
  account_type: string
}

export default function LedgerManagement() {
  const router = useRouter()
  const [showUserModal, setShowUserModal] = useState(false)
  const [showEntryModal, setShowEntryModal] = useState(false)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [userType, setUserType] = useState<"Customer" | "Supplier">("Customer")
  const [isUserTypeOpen, setIsUserTypeOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<any>(null)
  const [userTransactions, setUserTransactions] = useState<any>(null)
  const [userTransactionCounts, setUserTransactionCounts] = useState<{
    [key: number]: number
  }>({})
  // Add these state variables at the top with your other useState declarations
  const [editingUser, setEditingUser] = useState<any>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editUserName, setEditUserName] = useState("")
  const [editUserType, setEditUserType] = useState<"Customer" | "Supplier">("Customer")
  const [isEditUserTypeOpen, setIsEditUserTypeOpen] = useState(false)

  // State for form inputs
  const [userName, setUserName] = useState("")
  const [narration, setNarration] = useState("")
  const [debitAccountId, setDebitAccountId] = useState("")
  const [creditAccountId, setCreditAccountId] = useState("")
  const [debitAmount, setDebitAmount] = useState("")
  const [creditAmount, setCreditAmount] = useState("")
  const [users, setUsers] = useState<any[]>([])

  // State for API data
  const [stats, setStats] = useState({
    totalDebits: "0.00",
    totalCredits: "0.00",
    totalProfitLoss: "0.00",
    totalAssetValue: "0.00",
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [accounts, setAccounts] = useState<Account[]>([])

  const handleEdit = (user: any) => {
    setEditingUser(user)
    setEditUserName(user.name)
    setEditUserType(user.type)
    setShowEditModal(true)
    setError("")
    setSuccess("")
  }
  // Fetch dashboard stats
  const fetchStats = async () => {
    try {
      const token = Cookies.get("authToken")
      if (!token) {
        router.push("/login")
        return
      }

      const response = await fetch(`${API_BASE_URL}/transactions/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error("Failed to fetch stats")
      }

      const data = await response.json()
      setStats({
        totalDebits: data.totalDebits?.toFixed(2) || "0.00",
        totalCredits: data.totalCredits?.toFixed(2) || "0.00",
        totalProfitLoss: data.totalProfitLoss?.toFixed(2) || "0.00",
        totalAssetValue: data.totalAssetValue?.toFixed(2) || "0.00",
      })
    } catch (err) {
      console.error("Error fetching stats:", err)
      setError("Failed to load dashboard statistics")
    }
  }

  const handleUpdateUser = async () => {
    setError("")
    setSuccess("")

    if (!editUserName.trim()) {
      setError("User name is required")
      return
    }

    try {
      const token = Cookies.get("authToken")
      const response = await fetch(`${API_BASE_URL}/users/update/${editingUser.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editUserName,
          type: editUserType,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to update user")
      }

      window.alert("User updated successfully!")
      setTimeout(() => {
        setShowEditModal(false)
        setEditingUser(null)
        setEditUserName("")
        setEditUserType("Customer")
        setSuccess("")
        fetchStats()
        fetchAccounts()
        fetchUsers()
      }, 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update user")
    }
  }

  // Handle Delete User
  const handleDelete = async (user: any) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${user.name}"?\n\nThis action cannot be undone and will fail if the user has a non-zero balance or transaction history.`,
    )

    if (!confirmDelete) return

    try {
      const token = Cookies.get("authToken")
      const response = await fetch(`${API_BASE_URL}/users/delete/${user.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete user")
      }

      setSuccess("User deleted successfully!")
      setTimeout(() => {
        setSuccess("")
        fetchStats()
        fetchAccounts()
        fetchUsers()
      }, 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete user")
      setTimeout(() => setError(""), 3000)
    }
  }

  const fetchUsers = async () => {
    try {
      const token = Cookies.get("authToken")
      if (!token) {
        router.push("/login")
        return
      }
      // Fetch all users for display
      const response = await fetch(`${API_BASE_URL}/users/getAll`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error("Failed to fetch users")
      const data = await response.json()
      setUsers(data)

      const counts: { [key: number]: number } = {}
      await Promise.all(
        data.map(async (user: any) => {
          counts[user.id] = await fetchUserTransactionCount(user.id)
        }),
      )
      setUserTransactionCounts(counts)
    } catch (err) {
      console.error("Error fetching users:", err)
      setError("Failed to load users")
    }
  }

  // Fetch all accounts for dropdowns
  const fetchAccounts = async () => {
    try {
      const token = Cookies.get("authToken")
      if (!token) {
        router.push("/login")
        return
      }

      const response = await fetch(`${API_BASE_URL}/transactions/accounts`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error("Failed to fetch accounts")
      }

      const data = await response.json()
      setAccounts(data)
    } catch (err) {
      console.error("Error fetching accounts:", err)
      setError("Failed to load accounts")
    } finally {
      setLoading(false)
    }
  }

  const fetchUserTransactionCount = async (userId: number) => {
    try {
      const token = Cookies.get("authToken")
      if (!token) return 0

      const response = await fetch(`${API_BASE_URL}/transactions/user/${userId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) return 0

      const data = await response.json()
      return data.transactions?.length || 0
    } catch (err) {
      console.error("Error fetching transaction count:", err)
      return 0
    }
  }
  // Fetch user transaction history
  const fetchUserTransactions = async (userId: number) => {
    try {
      const token = Cookies.get("authToken")
      if (!token) {
        router.push("/login")
        return
      }

      const response = await fetch(`${API_BASE_URL}/transactions/user/${userId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error("Failed to fetch user transactions")
      }

      const data = await response.json()
      setUserTransactions(data)
    } catch (err) {
      console.error("Error fetching user transactions:", err)
      setError("Failed to load transaction history")
    }
  }

  useEffect(() => {
    fetchStats()
    fetchAccounts()
    fetchUsers()
  }, [])

  // Handle Add User
  const handleAddUser = async () => {
    setError("")
    setSuccess("")

    if (!userName.trim()) {
      setError("User name is required")
      return
    }

    try {
      const token = Cookies.get("authToken")
      const response = await fetch(`${API_BASE_URL}/users/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: userName,
          type: userType,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to add user")
      }

      window.alert("User added successfully!")
      setUserName("")
      setUserType("Customer")
      setTimeout(() => {
        setShowUserModal(false)
        setSuccess("")
        fetchStats()
        fetchAccounts()
        fetchUsers()
      }, 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add user")
    }
  }

  // Handle Add Entry
  const handleAddEntry = async () => {
    setError("")
    setSuccess("")

    if (!narration.trim() || !debitAccountId || !creditAccountId || !debitAmount || !creditAmount) {
      setError("All fields are required")
      return
    }

    const debitAmt = Number.parseFloat(debitAmount)
    const creditAmt = Number.parseFloat(creditAmount)

    if (isNaN(debitAmt) || isNaN(creditAmt) || debitAmt !== creditAmt) {
      setError("Debit and credit amounts must be equal")
      return
    }

    if (debitAmt <= 0) {
      setError("Amount must be greater than zero")
      return
    }

    try {
      const token = Cookies.get("authToken")
      const response = await fetch(`${API_BASE_URL}/transactions/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          narration: narration,
          transaction_date: new Date().toISOString().split("T")[0],
          entries: [
            {
              accountId: Number.parseInt(debitAccountId),
              debit: debitAmt,
              credit: 0,
            },
            {
              accountId: Number.parseInt(creditAccountId),
              debit: 0,
              credit: creditAmt,
            },
          ],
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to record transaction")
      }

      window.alert("Transaction recorded successfully!")
      setNarration("")
      setDebitAccountId("")
      setCreditAccountId("")
      setDebitAmount("")
      setCreditAmount("")
      setTimeout(() => {
        setShowEntryModal(false)
        setSuccess("")
        fetchStats()
        fetchUsers()
      }, 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record transaction")
    }
  }

  // Handle View Detail
  const handleViewDetail = async (user: any) => {
    setSelectedUser(user)
    setShowDetailModal(true)
    setError("")
    await fetchUserTransactions(user.id)
  }

  return (
    <div className="flex h-screen bg-white">
      <Sidebar activeTab="Ledger Management" />

      <div className="flex-1 overflow-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-[14px] font-normal text-black">Ledger Management</h2>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowUserModal(true)
                  setError("")
                  setSuccess("")
                }}
                className="flex items-center px-3 py-1.5 bg-white text-gray-700 border border-gray-300 rounded-md text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                <User className="w-4 h-4 mr-1.5" />
                Add User
              </button>
              <button
                onClick={() => {
                  setShowEntryModal(true)
                  setError("")
                  setSuccess("")
                }}
                className="flex items-center px-3 py-1.5 bg-gray-900 text-white text-sm rounded-md hover:bg-gray-800 transition-colors"
              >
                <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Entry
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <StatCard
              label="Total Debits"
              value={stats.totalDebits}
              valueColor="text-green-600"
              icon={<BsGraphUpArrow size={30} color="#22C55E" />}
            />
            <StatCard
              label="Total Credits"
              value={stats.totalCredits}
              valueColor="text-red-600"
              icon={<BsGraphDownArrow size={30} color="#DC2626" />}
            />
            <StatCard
              label="Total Profit/Loss"
              value={stats.totalProfitLoss}
              valueColor="text-green-600"
              icon={<DollarSign size={30} className="text-blue-500" />}
            />
            <StatCard
              label="Total Asset Value"
              value={stats.totalAssetValue}
              valueColor="text-purple-600"
              icon={<FiUsers size={30} color="#A855F7" />}
            />
          </div>

          {/* Users & Transaction History Table */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-base font-normal text-gray-800 mb-4">Users & Transaction History</h2>

            {users.length === 0 ? (
              <p className="text-sm text-gray-500 text-center">No users found. Add a user to get started.</p>
            ) : (
              <div className="overflow-x-auto -mx-6">
                <table className="min-w-full text-sm text-left border-collapse">
                  <thead className="bg-white border-b border-gray-200 text-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-[12px] font-bold text-gray-800 tracking-wide">Person Name</th>
                      <th className="px-6 py-3 text-[12px] font-bold text-gray-800 tracking-wide">Type</th>
                      <th className="px-6 py-3 text-[12px] font-bold text-gray-800 tracking-wide">Total Credit</th>
                      <th className="px-6 py-3 text-[12px] font-bold text-gray-800 tracking-wide">Total Debit</th>
                      <th className="px-6 py-3 text-[12px] font-bold text-gray-800 tracking-wide">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => {
                      const isSupplier = user.type.toLowerCase() === "supplier"

                      return (
                        <tr key={user.id} className="border-b hover:bg-gray-50">
                          <td className="py-3 px-6 flex items-center gap-3">
                            {/* Profile Circle */}
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm ${
                                isSupplier ? "bg-green-100 text-green-400" : "bg-blue-100 text-blue-400"
                              }`}
                            >
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-gray-800 font-medium">{user.name}</span>
                          </td>

                          {/* Type Badge */}
                          <td className="py-3 px-6">
                            <span
                              className={`px-3 py-1 rounded text-xs font-medium ${
                                isSupplier ? "bg-gray-200 text-gray-700" : "bg-black text-white"
                              }`}
                            >
                              {user.type.toLowerCase()}
                            </span>
                          </td>

                          <td className="py-3 px-6 text-green-600 font-medium">
                            Rs. {Number.parseFloat(user.totalCredit || "0").toFixed(2)}
                          </td>
                          <td className="py-3 px-6 text-red-600 font-medium">
                            Rs. {Number.parseFloat(user.totalDebit || "0").toFixed(2)}
                          </td>

                          {/* Action Buttons */}
                          <td className="py-3 px-6 flex items-center gap-2">
                            <button
                              onClick={() => handleViewDetail(user)}
                              className="px-3 py-1.5 text-xs font-bold text-black bg-white border border-gray-300 rounded hover:bg-gray-100 flex items-center gap-1"
                            >
                              <Eye className="w-4 h-4 mr-1 text-black font-bold" />
                              View Detail ({userTransactionCounts[user.id] || 0})
                            </button>

                            <ActionButtons
                              onEdit={() => handleEdit(user)} // your edit handler
                              onDelete={() => handleDelete(user)} // your delete handler
                              showView={false} // hide view if not needed
                              showDownload={false} // hide download if not needed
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
        </div>

        {/* Add User Modal */}
        {showUserModal && (
          <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-md pointer-events-auto border border-gray-300">
              <div className="flex items-center justify-between p-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Add New User</h3>
                  <p className="text-sm text-gray-500 mt-1">Add a new customer or supplier to your ledger system.</p>
                </div>
                <button
                  onClick={() => {
                    setShowUserModal(false)
                    setError("")
                    setSuccess("")
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6">
                {error && (
                  <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
                    {success}
                  </div>
                )}

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    User Name <span className="text-black">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter user name"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-gray-50 text-gray-900 placeholder:text-gray-500"
                  />
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    User Type <span className="text-black">*</span>
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsUserTypeOpen((v) => !v)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 text-gray-900 flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                    >
                      <span>{userType}</span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {isUserTypeOpen && (
                      <ul className="absolute z-10 mt-2 w-full bg-white rounded-lg border border-gray-200 shadow-lg overflow-hidden">
                        {(["Customer", "Supplier"] as const).map((opt) => {
                          const selected = userType === opt
                          return (
                            <li key={opt}>
                              <button
                                type="button"
                                onClick={() => {
                                  setUserType(opt)
                                  setIsUserTypeOpen(false)
                                }}
                                className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between hover:bg-gray-50 ${
                                  selected ? "text-gray-900" : "text-gray-700"
                                }`}
                              >
                                <span>{opt}</span>
                                <Check
                                  className={`w-4 h-4 transition-opacity ${
                                    selected ? "opacity-100 text-gray-700" : "opacity-0"
                                  }`}
                                />
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="flex items-center">
                  <button
                    onClick={handleAddUser}
                    className="flex-1 px-4 py-3 text-sm font-medium text-white bg-black rounded-lg hover:bg-gray-800 transition-colors mr-3"
                  >
                    Add User
                  </button>
                  <button
                    onClick={() => {
                      setShowUserModal(false)
                      setError("")
                      setSuccess("")
                    }}
                    className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {showEditModal && editingUser && (
          <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-md pointer-events-auto border border-gray-300">
              <div className="flex items-center justify-between p-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Edit User</h3>
                  <p className="text-sm text-gray-500 mt-1">Update customer or supplier information.</p>
                </div>
                <button
                  onClick={() => {
                    setShowEditModal(false)
                    setEditingUser(null)
                    setError("")
                    setSuccess("")
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6">
                {error && (
                  <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
                    {success}
                  </div>
                )}

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    User Name <span className="text-black">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter user name"
                    value={editUserName}
                    onChange={(e) => setEditUserName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-gray-50 text-gray-900 placeholder:text-gray-500"
                  />
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    User Type <span className="text-black">*</span>
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsEditUserTypeOpen((v) => !v)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 text-gray-900 flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                    >
                      <span>{editUserType}</span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {isEditUserTypeOpen && (
                      <ul className="absolute z-10 mt-2 w-full bg-white rounded-lg border border-gray-200 shadow-lg overflow-hidden">
                        {(["Customer", "Supplier"] as const).map((opt) => {
                          const selected = editUserType === opt
                          return (
                            <li key={opt}>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditUserType(opt)
                                  setIsEditUserTypeOpen(false)
                                }}
                                className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between hover:bg-gray-50 ${
                                  selected ? "text-gray-900" : "text-gray-700"
                                }`}
                              >
                                <span>{opt}</span>
                                <Check
                                  className={`w-4 h-4 transition-opacity ${
                                    selected ? "opacity-100 text-gray-700" : "opacity-0"
                                  }`}
                                />
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="flex items-center">
                  <button
                    onClick={handleUpdateUser}
                    className="flex-1 px-4 py-3 text-sm font-medium text-white bg-black rounded-lg hover:bg-gray-800 transition-colors mr-3"
                  >
                    Update User
                  </button>
                  <button
                    onClick={() => {
                      setShowEditModal(false)
                      setEditingUser(null)
                      setError("")
                      setSuccess("")
                    }}
                    className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add Entry Modal */}
        {showEntryModal && (
          <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-lg pointer-events-auto border border-gray-300">
              <div className="flex items-center justify-between p-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Add Double-Entry Transaction</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Record a transaction with proper double-entry bookkeeping. Select accounts and enter debit/credit
                    amounts.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowEntryModal(false)
                    setError("")
                    setSuccess("")
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6">
                {error && (
                  <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
                    {success}
                  </div>
                )}

                <div className="mb-4">
                  <label className="block text-sm font-semibold text-gray-900 mb-2">
                    Narration <span className="text-black">*</span>
                  </label>
                  <textarea
                    placeholder="Enter transaction details/narration"
                    rows={3}
                    value={narration}
                    onChange={(e) => setNarration(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent resize-none bg-gray-50 text-gray-900 placeholder:text-gray-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Debit Account <span className="text-black">*</span>
                    </label>
                    <select
                      value={debitAccountId}
                      onChange={(e) => setDebitAccountId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                    >
                      <option value="">Select debit account...</option>
                      {accounts.map((account: any) => (
                        <option key={account.id} value={account.id}>
                          {account.account_name} ({account.account_type})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Credit Account <span className="text-black">*</span>
                    </label>
                    <select
                      value={creditAccountId}
                      onChange={(e) => setCreditAccountId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                    >
                      <option value="">Select credit account...</option>
                      {accounts.map((account: any) => (
                        <option key={account.id} value={account.id}>
                          {account.account_name} ({account.account_type})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Debit Amount (PKR) <span className="text-black">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Enter debit amount"
                      value={debitAmount}
                      onChange={(e) => setDebitAmount(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-gray-50 text-gray-900 placeholder:text-gray-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Credit Amount (PKR) <span className="text-black">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Enter credit amount"
                      value={creditAmount}
                      onChange={(e) => setCreditAmount(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-gray-50 text-gray-900 placeholder:text-gray-500"
                    />
                  </div>
                </div>

                {/* Transaction Preview */}
                {(debitAmount || creditAmount) && debitAccountId && creditAccountId && (
                  <div className="mb-6 bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <h4 className="text-sm font-semibold text-black mb-3">Transaction Preview:</h4>
                    <div className="space-y-2 mb-3">
                      <div className="flex items-start text-sm text-black">
                        <span className="mr-1">•</span>
                        <span>
                          <span className="font-bold">
                            {accounts.find((a: any) => a.id === Number.parseInt(debitAccountId))?.account_name ||
                              "Selected account"}
                          </span>{" "}
                          will be{" "}
                          <span className="text-red-600 font-semibold">
                            debited Rs. {Number.parseFloat(debitAmount || "0").toFixed(2)}
                          </span>
                        </span>
                      </div>
                      <div className="flex items-start text-sm text-black">
                        <span className="mr-1">•</span>
                        <span>
                          <span className="font-bold">
                            {accounts.find((a: any) => a.id === Number.parseInt(creditAccountId))?.account_name ||
                              "Selected account"}
                          </span>{" "}
                          will be{" "}
                          <span className="text-green-600 font-semibold">
                            credited Rs. {Number.parseFloat(creditAmount || "0").toFixed(2)}
                          </span>
                        </span>
                      </div>
                    </div>

                    {Number.parseFloat(debitAmount || "0") !== Number.parseFloat(creditAmount || "0") && (
                      <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                        <span className="text-yellow-600 text-lg leading-none mt-0.5">⚠</span>
                        <div className="text-xs text-yellow-800">
                          <span className="font-semibold">Warning:</span> Debit and credit amounts must be equal for
                          double-entry bookkeeping!
                        </div>
                      </div>
                    )}

                    <p className="text-xs text-gray-500 mt-3">
                      Double-entry: Every transaction affects two accounts with equal debit and credit amounts.
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleAddEntry}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-white bg-black rounded-lg hover:bg-gray-800 transition-colors"
                  >
                    <span className="text-lg leading-none">+</span>
                    Record Transaction
                  </button>
                  <button
                    onClick={() => {
                      setShowEntryModal(false)
                      setError("")
                      setSuccess("")
                    }}
                    className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Transaction Detail Modal */}
        {showDetailModal && selectedUser && (
          <div className="fixed inset-0 bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
              {/* Header */}
              <div className="p-6  border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Transaction History - {selectedUser.name}</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      View all transactions and balance details for this user.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setShowDetailModal(false)
                      setSelectedUser(null)
                      setUserTransactions(null)
                    }}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Summary Cards */}
                {userTransactions && (
                  <div className="grid grid-cols-3 gap-4 mt-4">
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <p className="text-xs text-gray-600 mb-1">Total Credit</p>
                      <p className="text-lg font-bold text-green-600">
                        Rs. {Number.parseFloat(userTransactions.summary.totalCredit).toFixed(2)}
                      </p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <p className="text-xs text-gray-600 mb-1">Total Debit</p>
                      <p className="text-lg font-bold text-red-600">
                        Rs. {Number.parseFloat(userTransactions.summary.totalDebit).toFixed(2)}
                      </p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <p className="text-xs text-gray-600 mb-1">Net Balance</p>
                      <p
                        className={`text-lg font-bold ${
                          userTransactions.summary.netBalance >= 0 ? "text-blue-600" : "text-red-600"
                        }`}
                      >
                        Rs. {Number.parseFloat(userTransactions.summary.netBalance).toFixed(2)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Transactions List */}
              <div className="flex-1 overflow-y-auto p-6">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Individual Transactions</h4>

                {!userTransactions ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">Loading transactions...</p>
                  </div>
                ) : userTransactions.transactions.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No transactions found for this user.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-bold text-gray-700">Date</th>
                          <th className="px-4 py-2 text-left text-xs font-bold text-gray-700">Narration</th>
                          <th className="px-4 py-2 text-left text-xs font-bold text-gray-700">Credit</th>
                          <th className="px-4 py-2 text-left text-xs font-bold text-gray-700">Debit</th>
                          <th className="px-4 py-2 text-left text-xs font-bold text-gray-700">Asset/Source</th>
                          <th className="px-4 py-2 text-left text-xs font-bold text-gray-700">Type</th>
                        </tr>
                      </thead>
                      <tbody>
                        {userTransactions.transactions.map((txn: any, index: number) => (
                          <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="px-4 py-3 text-gray-700">
                              {new Date(txn.date).toLocaleDateString("en-US", {
                                year: "numeric",
                                month: "2-digit",
                                day: "2-digit",
                              })}
                            </td>
                            <td className="px-4 py-3 text-gray-700">{txn.narration}</td>
                            <td className="px-4 py-3 text-green-600 font-medium">
                              Rs. {Number.parseFloat(txn.credit).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-red-600 font-medium">
                              {txn.debit === "0.00" ? "-" : `Rs. ${Number.parseFloat(txn.debit).toFixed(2)}`}
                            </td>
                            <td className="px-4 py-3 text-gray-700">{txn.asset_source}</td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-1 rounded text-xs font-bold ${
                                  txn.type === "DEBIT" ? "bg-red-600 text-white" : "bg-green-100 text-green-700"
                                }`}
                              >
                                {txn.type}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-6 border-t border-gray-200 flex justify-end">
                <button
                  onClick={() => {
                    setShowDetailModal(false)
                    setSelectedUser(null)
                    setUserTransactions(null)
                  }}
                  className="px-6 py-2 text-sm font-bold text-black bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
