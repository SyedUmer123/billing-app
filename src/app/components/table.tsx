import type React from "react"

interface Column {
  key: string
  label: string
  render?: (value: any, row: any, index: number) => React.ReactNode
  className?: string
}

interface TableProps {
  columns: Column[]
  data: any[]
  className?: string
  emptyMessage?: string
  loading?: boolean
}

export default function Table({
  columns,
  data,
  className = "",
  emptyMessage = "No data found",
  loading = false,
}: TableProps) {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200 bg-white">
            {columns.map((column) => (
              <th
                key={column.key}
                className={`px-6 py-3 text-left text-[12px] font-bold text-gray-800 tracking-wide ${column.className || ""}`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-8 text-center text-gray-500">
                Loading...
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-8 text-center text-gray-500">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t border-gray-100 hover:bg-gray-50">
                {columns.map((column, colIndex) => (
                  <td
                    key={`${rowIndex}-${column.key}`}
                    className={`px-6 py-4 ${colIndex === 0 ? "font-bold" : ""} ${column.className || ""}`}
                  >
                    {column.render ? column.render(row[column.key], row, rowIndex) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}