// app/components/Legend.tsx
'use client';

export default function Legend() {
  return (
    <div className="absolute bottom-4 left-4 bg-gray-800 bg-opacity-80 p-4 rounded-lg">
      <h4 className="font-semibold mb-2">Legend</h4>
      <div className="space-y-2 text-sm">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-[#ff9900]"></div>
          <span>AWS</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-[#4285f4]"></div>
          <span>GCP</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-[#0078d4]"></div>
          <span>Azure</span>
        </div>
        <div className="border-t border-gray-600 my-2 pt-2">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-1 bg-green-500"></div>
            <span>&lt; 50ms</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-6 h-1 bg-yellow-500"></div>
            <span>50-100ms</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-6 h-1 bg-red-500"></div>
            <span>&gt; 100ms</span>
          </div>
        </div>
      </div>
    </div>
  );
}