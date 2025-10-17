import { Eye, Download, Edit, Trash2 } from "lucide-react"

interface ActionButtonsProps {
  onView?: () => void
  onDownload?: () => void
  onEdit?: () => void
  onDelete?: () => void
  showView?: boolean
  showDownload?: boolean
  showEdit?: boolean
  showDelete?: boolean
}

export default function ActionButtons({
  onView,
  onDownload,
  onEdit,
  onDelete,
  showView = true,
  showDownload = true,
  showEdit = true,
  showDelete = true,
}: ActionButtonsProps) {
  return (
    <div className="flex items-center gap-2">
      {showView && onView && (
        <button
          onClick={onView}
          className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
          title="View"
          aria-label="View"
        >
          <Eye className="w-4 h-4 text-gray-700" />
        </button>
      )}

      {showDownload && onDownload && (
        <button
          onClick={onDownload}
          className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
          title="Download"
          aria-label="Download"
        >
          <Download className="w-4 h-4 text-gray-700" />
        </button>
      )}

      {showEdit && onEdit && (
        <button
          onClick={onEdit}
          className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
          title="Edit"
          aria-label="Edit"
        >
          <Edit className="w-4 h-4 text-gray-700" />
        </button>
      )}

      {showDelete && onDelete && (
        <button
          onClick={onDelete}
          className="w-8 h-8 flex items-center justify-center rounded-md bg-red-500 hover:bg-red-600 transition-colors"
          title="Delete"
          aria-label="Delete"
        >
          <Trash2 className="w-4 h-4 text-white" />
        </button>
      )}
    </div>
  )
}