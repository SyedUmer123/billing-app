"use client";
import HeaderSection from "../components/Header";
import StatCard from "../components/StatCard";
import ActionButtons from "../components/ActionButtons";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Wallet, Building2, X, ChevronDown, Check } from "lucide-react";
import { LuBanknote } from "react-icons/lu";
import Sidebar from "../components/Sidebar";
import Cookies from "js-cookie";

// Get the API URL from environment variables
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// -------------------- TYPES --------------------

interface Asset {
  id: number;
  accountId: number;
  name: string;
  type: string;
  currentBalance: string;
  accountNumber?: string;
  account_number?: string;
  initialBalance?: number | string;
  initial_balance?: number | string;
}

interface Stats {
  totalAssets: number;
  totalBalance: string;
  bankAccounts: number;
  cashBalance: string;
}

interface FormData {
  asset_name: string;
  asset_type: string;
  account_number: string;
  initial_balance: string;
  description: string;
}

interface EditFormData {
  asset_name: string;
  asset_type: string;
  description: string;
}

// -------------------- COMPONENT --------------------

export default function AssetManagement() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("Asset Management");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [assets, setAssets] = useState<Asset[]>([]);

  const [stats, setStats] = useState<Stats>({
    totalAssets: 0,
    totalBalance: "0.00",
    bankAccounts: 0,
    cashBalance: "0.00",
  });

  const [formData, setFormData] = useState<FormData>({
    asset_name: "",
    asset_type: "Bank Account",
    account_number: "",
    initial_balance: "",
    description: "",
  });

  const [editFormData, setEditFormData] = useState<EditFormData>({
    asset_name: "",
    asset_type: "",
    description: "",
  });

  // ✅ ADD THESE NEW STATE VARIABLES
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawingAsset, setWithdrawingAsset] = useState<Asset | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawNarration, setWithdrawNarration] = useState("");
  const [accounts, setAccounts] = useState<any[]>([]); // To find the 'Cash' account
  const [destinationAccountId, setDestinationAccountId] = useState(""); // ✅ ADD THIS LINE
  // Local UI-only state to control Asset Type dropdown open/close in Add Modal
  const [isAssetTypeOpen, setIsAssetTypeOpen] = useState(false);
  const [isEditAssetTypeOpen, setIsEditAssetTypeOpen] = useState(false);
  // -------------------- API CALLS --------------------

  // Get auth token from cookies
  const getAuthToken = () => {
    return Cookies.get("authToken");
  };

  // Fetch all assets
  const fetchAssets = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/assets/getAll`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch assets");
      }

      const data = await response.json();
      setAssets(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch assets");
      console.error("Error fetching assets:", err);
    }
  };

  // Fetch dashboard stats
  const fetchStats = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/assets/getStats`, {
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

  // ✅ ADD THIS FUNCTION to get all ledger accounts
  const fetchAccounts = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/transactions/accounts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Failed to fetch accounts");
      const data = await response.json();
      setAccounts(data);
    } catch (err) {
      console.error("Error fetching accounts:", err);
    }
  };

  // Load data on component mount
  // Load data on component mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      // ✅ Add fetchAccounts to the list
      await Promise.all([fetchAssets(), fetchStats(), fetchAccounts()]);
      setLoading(false);
    };

    loadData();
  }, []);

  // -------------------- HANDLERS --------------------

  const handleAddAsset = () => setShowAddModal(true);

  const handleSubmitAsset = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/assets/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          asset_name: formData.asset_name,
          asset_type: formData.asset_type,
          account_number: formData.account_number || undefined,
          initial_balance: formData.initial_balance
            ? Number.parseFloat(formData.initial_balance)
            : undefined,
          description: formData.description || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add asset");
      }

      // Refresh data
      await Promise.all([fetchAssets(), fetchStats()]);

      setShowAddModal(false);
      setFormData({
        asset_name: "",
        asset_type: "Bank Account",
        account_number: "",
        initial_balance: "",
        description: "",
      });

      alert("Asset added successfully!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to add asset");
      console.error("Error adding asset:", err);
    }
  };

  const handleCancelModal = () => {
    setShowAddModal(false);
    setFormData({
      asset_name: "",
      asset_type: "Bank Account",
      account_number: "",
      initial_balance: "",
      description: "",
    });
  };

  const handleEditAsset = (id: number) => {
    const asset = assets.find((a) => a.id === id);
    if (asset) {
      setEditingAsset(asset);
      setEditFormData({
        asset_name: asset.name,
        asset_type: asset.type,
        description: "",
      });
      setShowEditModal(true);
    }
  };

  const handleUpdateAsset = async () => {
    if (!editingAsset) return;

    try {
      const token = getAuthToken();
      const response = await fetch(
        `${API_BASE_URL}/assets/update/${editingAsset.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            asset_name: editFormData.asset_name,
            asset_type: editFormData.asset_type,
            description: editFormData.description || undefined,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update asset");
      }

      // Refresh data
      await Promise.all([fetchAssets(), fetchStats()]);

      setShowEditModal(false);
      setEditingAsset(null);
      setEditFormData({
        asset_name: "",
        asset_type: "",
        description: "",
      });

      alert("Asset updated successfully!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update asset");
      console.error("Error updating asset:", err);
    }
  };

  const handleCancelEdit = () => {
    setShowEditModal(false);
    setEditingAsset(null);
    setEditFormData({
      asset_name: "",
      asset_type: "",
      description: "",
    });
  };

  const handleDeleteAsset = async (id: number) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this asset? This action cannot be undone if the asset has a zero balance and no transaction history."
      )
    ) {
      return;
    }

    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/assets/delete/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete asset");
      }

      // Refresh data
      await Promise.all([fetchAssets(), fetchStats()]);

      alert("Asset deleted successfully!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete asset");
      console.error("Error deleting asset:", err);
    }
  };

  const handleOpenWithdrawModal = (asset: Asset) => {
    setWithdrawingAsset(asset);
    setShowWithdrawModal(true);
  };

  const handleCancelWithdraw = () => {
    setShowWithdrawModal(false);
    setWithdrawingAsset(null);
    setWithdrawAmount("");
    setWithdrawNarration("");
  };

  const handleWithdrawSubmit = async () => {
    if (!withdrawingAsset || !withdrawAmount || !destinationAccountId) {
      alert("Amount and Destination Account are required.");
      return;
    }

    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
      alert("Please enter a valid amount.");
      return;
    }
    if (amount > parseFloat(withdrawingAsset.currentBalance)) {
      alert("Withdrawal amount cannot exceed current balance.");
      return;
    }

    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/transactions/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          narration:
            withdrawNarration || `Transfer from ${withdrawingAsset.name}`,
          transaction_date: new Date().toISOString().split("T")[0],
          entries: [
            {
              accountId: parseInt(destinationAccountId),
              debit: amount,
              credit: 0,
            },
            { accountId: withdrawingAsset.accountId, debit: 0, credit: amount },
          ],
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to process withdrawal");
      }

      alert("Withdrawal recorded successfully!");
      // Reset state and close modal
      setShowWithdrawModal(false);
      setWithdrawingAsset(null);
      setWithdrawAmount("");
      setWithdrawNarration("");
      setDestinationAccountId("");
      // Refresh data on the page
      await Promise.all([fetchAssets(), fetchStats()]);
    } catch (err) {
      alert(err instanceof Error ? err.message : "An error occurred.");
    }
  };
  // -------------------- RENDER --------------------

  if (loading) {
    return (
      <div className="flex h-screen bg-gray-50 items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading assets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 font-[Arimo] font-bold">
      <Sidebar activeTab={activeTab} />

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-white">
        <div className="p-6">
          {/* Header */}
          <HeaderSection
            title="Asset Management"
            buttonLabel="Add Asset"
            onClick={handleAddAsset}
          />
          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            {/* Total Assets */}
            <StatCard
              label="Total Assets"
              value={stats.totalAssets}
              valueColor="text-gray-900 font-extrabold"
              icon={<LuBanknote size={30} color="#3B82F6" />}
            />
            <StatCard
              label="Total Balance"
              value={`Rs. ${Number.parseFloat(stats.totalBalance).toFixed(2)}`}
              valueColor="text-green-600"
              icon={
                <Wallet size={30} className="text-green-500" strokeWidth={2} />
              }
            />
            <StatCard
              label="Bank Accounts"
              value={stats.bankAccounts}
              valueColor="text-purple-600"
              icon={
                <Building2
                  size={30}
                  className="text-purple-500"
                  strokeWidth={2}
                />
              }
            />
            <StatCard
              label="Cash Balance"
              value={`Rs. ${Number.parseFloat(stats.cashBalance).toFixed(2)}`}
              valueColor="text-orange-600"
              icon={
                <Wallet size={30} className="text-orange-500" strokeWidth={2} />
              }
            />
          </div>

          {/* Assets Table */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm font-[Arimo]">
            <div className="px-5 pt-4 pb-7">
              <h3 className="text-[14px] font-medium text-gray-900">
                All Assets
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-white font-bold">
                    <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide text-left">
                      Name
                    </th>
                    <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide text-left">
                      Type
                    </th>
                    <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide text-left">
                      Account Number
                    </th>
                    <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide text-left">
                      Initial Balance
                    </th>
                    <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide text-left">
                      Current Balance
                    </th>
                    <th className="px-6 py-1.5 text-[12px] font-bold text-gray-800 tracking-wide text-left">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {assets.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-8 text-center text-gray-500"
                      >
                        No assets found. Click "Add Asset" to create one.
                      </td>
                    </tr>
                  ) : (
                    assets.map((asset) => (
                      <tr
                        key={asset.id}
                        className="hover:bg-gray-50 transition-all"
                      >
                        <td className="px-6 py-2 text-left">
                          <div className="flex items-center">
                            {asset.type.toLowerCase() === "cash" ? (
                              <Wallet
                                className="w-[15px] h-[15px] text-black mr-2"
                                strokeWidth={2}
                              />
                            ) : asset.type.toLowerCase() === "bank account" ? (
                              <Building2
                                className="w-[15px] h-[15px] text-black mr-2"
                                strokeWidth={2}
                              />
                            ) : (
                              <LuBanknote
                                className="w-[15px] h-[15px] text-black mr-2"
                                strokeWidth={2}
                              />
                            )}
                            <span className="text-[12px] text-black font-bold leading-tight">
                              {asset.name}
                            </span>
                          </div>
                        </td>

                        <td className="px-6 py-2 text-left">
                          <span
                            className={`inline-flex items-center px-2 py-[1px] rounded-full text-[9px] font-medium capitalize ${
                              asset.type.toLowerCase() === "cash"
                                ? "bg-green-100 text-green-700"
                                : asset.type.toLowerCase() === "bank account"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {asset.type.toLowerCase() === "bank account"
                              ? "Bank"
                              : asset.type}
                          </span>
                        </td>

                        <td className="px-6 py-2 text-left">
                          <span className="text-[12px] text-gray-700 font-normal leading-tight">
                            {(asset as any).accountNumber ??
                              (asset as any).account_number ??
                              "-"}
                          </span>
                        </td>

                        <td className="px-6 py-2 text-left">
                          <span className="text-[12px] text-gray-700 font-normal leading-tight">
                            {(() => {
                              const raw =
                                (asset as any).initialBalance ??
                                (asset as any).initial_balance;
                              const num =
                                raw !== undefined && raw !== null && raw !== ""
                                  ? Number.parseFloat(String(raw))
                                  : 0;
                              return `Rs. ${
                                Number.isFinite(num) ? num.toFixed(2) : "0.00"
                              }`;
                            })()}
                          </span>
                        </td>

                        <td className="px-6 py-2 text-left">
                          <span className="text-[12px] text-green-600 font-normal leading-tight">
                            Rs.{" "}
                            {Number.parseFloat(asset.currentBalance).toFixed(2)}
                          </span>
                        </td>

                        <td className="px-6 py-2 text-left">
                          <div className="flex items-center gap-1.5">
                            {" "}
                            {/* ✅ Add gap-1.5 for spacing */}
                            {/* ✅ ADD THIS NEW BUTTON */}
                            <button
                              onClick={() => handleOpenWithdrawModal(asset)}
                              className="p-1.5 rounded-md border border-gray-200 hover:bg-gray-100 text-gray-700 transition-colors"
                              title="Withdraw"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="lucide lucide-minus"
                              >
                                <path d="M5 12h14" />
                              </svg>
                            </button>
                            <ActionButtons
                              onEdit={() => handleEditAsset(asset.id)}
                              onDelete={() => handleDeleteAsset(asset.id)}
                              showView={false}
                              showDownload={false}
                            />
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && editingAsset && (
        <div className="fixed inset-0 bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 font-[Arimo]">
            <div className="flex items-center justify-between px-6 py-3 border-gray-200">
              <div>
                <h3 className="text-[15px] font-semibold text-gray-900">
                  Edit Asset
                </h3>
                <p className="text-[12px] text-gray-500 mt-0.5 leading-tight">
                  Update asset information
                </p>
              </div>
              <button
                onClick={handleCancelEdit}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-5">
              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                    Asset Name <span className="text-black">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter asset name"
                    value={editFormData.asset_name}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        asset_name: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900 placeholder:text-gray-500 placeholder:font-normal"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                    Asset Type <span className="text-black">*</span>
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsEditAssetTypeOpen((v) => !v)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900 flex items-center justify-between"
                      aria-haspopup="listbox"
                      aria-expanded={isEditAssetTypeOpen}
                    >
                      <span>{editFormData.asset_type}</span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {isEditAssetTypeOpen && (
                      <ul
                        role="listbox"
                        className="absolute z-10 mt-2 w-full bg-white rounded-md border border-gray-200 shadow-lg overflow-hidden"
                      >
                        {["Bank Account", "Cash", "Other"].map((opt) => {
                          const selected = editFormData.asset_type === opt;
                          return (
                            <li key={opt}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  setEditFormData({
                                    ...editFormData,
                                    asset_type: opt,
                                  });
                                  setIsEditAssetTypeOpen(false);
                                }}
                                className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-gray-50 ${
                                  selected ? "text-gray-900" : "text-gray-700"
                                }`}
                              >
                                <span>{opt}</span>
                                <Check
                                  className={`w-4 h-4 transition-opacity ${
                                    selected
                                      ? "opacity-100 text-gray-700"
                                      : "opacity-0"
                                  }`}
                                />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                    Description
                  </label>
                  <textarea
                    placeholder="Enter description"
                    value={editFormData.description}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        description: e.target.value,
                      })
                    }
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900 flex items-center justify-between"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 mt-6">
                <button
                  onClick={handleUpdateAsset}
                  className="flex-1 px-4 py-2.5 bg-gray-900 text-white text-sm font-medium rounded-md hover:bg-gray-800"
                >
                  Update Asset
                </button>
                <button
                  onClick={handleCancelEdit}
                  className="px-4 py-2.5 text-gray-700 text-sm font-medium hover:bg-gray-100 rounded-md"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 font-[Arimo]">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-3 border-gray-200">
              <div>
                <h3 className="text-[15px] font-semibold text-gray-900">
                  Add New Asset
                </h3>
                <p className="text-[12px] text-gray-500 mt-0.5 leading-tight">
                  Add a new bank account, cash account, or other asset
                </p>
              </div>
              <button
                onClick={handleCancelModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5">
              <div className="space-y-4">
                {/* Asset Name */}
                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                    Asset Name <span className="text-black">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Enter asset name"
                    value={formData.asset_name}
                    onChange={(e) =>
                      setFormData({ ...formData, asset_name: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900 placeholder:text-gray-500 placeholder:font-normal"
                  />
                </div>

                {/* Asset Type */}
                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                    Asset Type <span className="text-black">*</span>
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsAssetTypeOpen((v) => !v)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900 flex items-center justify-between"
                      aria-haspopup="listbox"
                      aria-expanded={isAssetTypeOpen}
                    >
                      <span>{formData.asset_type}</span>
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    </button>

                    {isAssetTypeOpen && (
                      <ul
                        role="listbox"
                        className="absolute z-10 mt-2 w-full bg-white rounded-md border border-gray-200 shadow-lg overflow-hidden"
                      >
                        {["Bank Account", "Cash", "Other"].map((opt) => {
                          const selected = formData.asset_type === opt;
                          return (
                            <li key={opt}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  setFormData({ ...formData, asset_type: opt });
                                  setIsAssetTypeOpen(false);
                                }}
                                className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between hover:bg-gray-50 ${
                                  selected ? "text-gray-900" : "text-gray-700"
                                }`}
                              >
                                <span>{opt}</span>
                                <Check
                                  className={`w-4 h-4 transition-opacity ${
                                    selected
                                      ? "opacity-100 text-gray-700"
                                      : "opacity-0"
                                  }`}
                                />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Account Number */}
                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                    Account Number
                  </label>
                  <input
                    type="text"
                    placeholder="Enter account number"
                    value={formData.account_number}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        account_number: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900 placeholder:text-gray-500 placeholder:font-normal"
                  />
                </div>

                {/* Initial Balance */}
                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                    Initial Balance (PKR)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Enter initial balance"
                    value={formData.initial_balance}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        initial_balance: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900 placeholder:text-gray-500 placeholder:font-normal"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                    Description
                  </label>
                  <textarea
                    placeholder="Enter description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none placeholder:text-gray-500 placeholder:font-normal"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center gap-3 mt-6">
                <button
                  onClick={handleSubmitAsset}
                  className="flex-1 px-4 py-2.5 bg-gray-900 text-white text-[13px] font-semibold rounded-md hover:bg-gray-800"
                >
                  Add Asset
                </button>
                <button
                  onClick={handleCancelModal}
                  className="px-4 py-2.5 text-gray-700 text-[13px] font-semibold hover:bg-gray-100 rounded-md"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ ADD THIS NEW WITHDRAW MODAL */}
      {showWithdrawModal && withdrawingAsset && (
        <div className="fixed inset-0 bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm mx-4 font-[Arimo]">
            <div className="flex items-center justify-between px-6 py-3 border-gray-200">
              <div>
                <h3 className="text-[15px] font-semibold text-gray-900">
                  Withdraw from {withdrawingAsset.name}
                </h3>
                <p className="text-[12px] text-gray-500 mt-0.5">
                  Current Balance: Rs.{" "}
                  {parseFloat(withdrawingAsset.currentBalance).toFixed(2)}
                </p>
              </div>
              <button
                onClick={handleCancelWithdraw}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 py-5">
              <div className="space-y-4">
                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                    Amount (PKR) <span className="text-black">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Enter amount to withdraw"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900 placeholder:text-gray-500 placeholder:font-normal"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                    Narration
                  </label>
                  <textarea
                    placeholder="e.g., Cash withdrawal for office supplies"
                    value={withdrawNarration}
                    onChange={(e) => setWithdrawNarration(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none placeholder:text-gray-500 placeholder:font-normal"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-gray-800 mb-1">
                  Transfer To <span className="text-black">*</span>
                </label>
                <select
                  value={destinationAccountId}
                  onChange={(e) => setDestinationAccountId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-[13px] text-black font-medium focus:outline-none focus:ring-2 focus:ring-gray-900"
                >
                  <option value="">Select Destination Account...</option>
                  {assets
                    .filter((asset) => asset.id !== withdrawingAsset.id) // Don't show the source asset
                    .map((asset) => (
                      <option key={asset.id} value={asset.accountId}>
                        {asset.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex items-center gap-3 mt-6">
                <button
                  onClick={handleWithdrawSubmit}
                  className="flex-1 px-4 py-2.5 bg-red-600 text-white text-[13px] font-semibold rounded-md hover:bg-red-700"
                >
                  Withdraw
                </button>
                <button
                  onClick={handleCancelWithdraw}
                  className="px-4 py-2.5 text-gray-700 text-[13px] font-semibold hover:bg-gray-100 rounded-md"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
