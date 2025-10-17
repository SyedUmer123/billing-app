import { Plus } from 'lucide-react';

export default function HeaderSection({ title, buttonLabel, onClick }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-[14px] font-normal text-black">{title}</h2>
      <button
        onClick={onClick}
        className="flex items-center px-3 py-1.5 bg-gray-900 text-white text-sm rounded-md hover:bg-gray-800 transition-colors"
      >
        <Plus className="w-4 h-4 mr-1.5" strokeWidth={2} />
        {buttonLabel}
      </button>
    </div>
  );
}

