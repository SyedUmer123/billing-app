"use client"

import { useRouter } from "next/navigation"
import { Home, Package, BookOpen, FileText } from "lucide-react"
import { LuBanknote } from "react-icons/lu"
import { TbReceiptDollar } from 'react-icons/tb';

type SidebarProps = {
  activeTab: string
}

export default function Sidebar({ activeTab }: SidebarProps) {
  const router = useRouter()

  const menuItems = [
    { name: "Dashboard", icon: Home, path: "/" },
    { name: "Asset Management", icon: LuBanknote, path: "/assets" },
    { name: "Inventory", icon: Package, path: "/inventory" },
    { name: "Ledger Management", icon: BookOpen, path: "/ledger" },
    { name: "Invoice Creation", icon: TbReceiptDollar, path: "/invoice" },
    { name: "Quotation Management", icon: FileText, path: "/quotations" },
  ]

  return (
    <aside className="w-[260px] bg-white border-r border-gray-200 flex flex-col font-[Arimo]">
      {/* Sidebar Header */}
      <div className="px-6 py-6">
        <h1 className="text-[18px] font-bold text-gray-900 tracking-tight">Accounting System</h1>
        <p className="text-[12px] text-gray-500 mt-1 leading-tight font-normal">Complete business management</p>
      </div>

      {/* Navigation Menu */}
      <nav className="mt-2 flex-1 flex flex-col gap-2 px-4" aria-label="Primary">
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.name

          return (
            <button
              key={item.name}
              onClick={() => router.push(item.path)}
              aria-current={isActive ? "page" : undefined}
              className={`w-full flex items-center px-4 py-3 text-left rounded-xl text-[14px] transition-all duration-150
                ${isActive ? "bg-black text-white shadow-sm" : "text-gray-800 hover:bg-gray-100 hover:text-gray-900"}`}
            >
              <Icon
                className={`w-[16px] h-[16px] mr-3 shrink-0 ${isActive ? "text-white" : "text-gray-700"}`}
                strokeWidth={2.4}
              />
              <span className={`font-bold ${isActive ? "text-white" : "text-gray-800"}`}>{item.name}</span>
            </button>
          )
        })}
      </nav>
    </aside>
  )
}
