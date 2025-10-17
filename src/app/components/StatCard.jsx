// components/StatCard.jsx
export default function StatCard({ label, value, valueColor, icon }) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[12px] text-gray-400 mb-1">{label}</p>
          <p className={`text-xl font-semibold ${valueColor}`}>{value}</p>
        </div>
        <div className="p-1.5">
          <div className="w-7 h-5">{icon}</div> {/* Icon size wrapper */}
        </div>
      </div>
    </div>
  );
}

