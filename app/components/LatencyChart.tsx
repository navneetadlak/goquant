// app/components/LatencyChart.tsx
'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { HistoricalLatency } from '../../types';

interface LatencyChartProps {
  data: HistoricalLatency[];
  selectedPair: { from: string; to: string };
}

export default function LatencyChart({ data, selectedPair }: LatencyChartProps) {
  const filteredData = data.filter(
    item => item.from === selectedPair.from && item.to === selectedPair.to
  );

  const chartData = filteredData.map(item => ({
    time: new Date(item.timestamp).toLocaleTimeString(),
    latency: item.latency
  }));

  const getStats = () => {
    if (chartData.length === 0) return { min: 0, max: 0, avg: 0 };
    
    const latencies = chartData.map(d => d.latency);
    return {
      min: Math.min(...latencies),
      max: Math.max(...latencies),
      avg: latencies.reduce((a, b) => a + b, 0) / latencies.length
    };
  };

  const stats = getStats();

  return (
    <div className="p-4 border-t border-gray-700">
      <h3 className="text-lg font-semibold mb-4">Latency Trends</h3>
      
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="time" stroke="#9CA3AF" />
            <YAxis stroke="#9CA3AF" />
            <Tooltip
              contentStyle={{ backgroundColor: '#1F2937', borderColor: '#374151' }}
            />
            <Line
              type="monotone"
              dataKey="latency"
              stroke="#3B82F6"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-3 gap-2 mt-4 text-sm">
        <div className="text-center p-2 bg-gray-800 rounded">
          <div className="text-gray-400">Min</div>
          <div className="text-green-400 font-semibold">{stats.min.toFixed(1)}ms</div>
        </div>
        <div className="text-center p-2 bg-gray-800 rounded">
          <div className="text-gray-400">Avg</div>
          <div className="text-yellow-400 font-semibold">{stats.avg.toFixed(1)}ms</div>
        </div>
        <div className="text-center p-2 bg-gray-800 rounded">
          <div className="text-gray-400">Max</div>
          <div className="text-red-400 font-semibold">{stats.max.toFixed(1)}ms</div>
        </div>
      </div>
    </div>
  );
}