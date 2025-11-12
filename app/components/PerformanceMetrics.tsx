// app/components/PerformanceMetrics.tsx
'use client';

import { LatencyData } from '../../types';

interface PerformanceMetricsProps {
  latencyData: LatencyData[];
}

export default function PerformanceMetrics({ latencyData }: PerformanceMetricsProps) {
  const getOverallStatus = () => {
    const criticalConnections = latencyData.filter(data => data.latency > 100).length;
    if (criticalConnections > 0) return 'critical';
    if (latencyData.some(data => data.latency > 50)) return 'warning';
    return 'healthy';
  };

  const status = getOverallStatus();
  const statusColors = {
    healthy: 'text-green-400',
    warning: 'text-yellow-400',
    critical: 'text-red-400'
  };

  return (
    <div className="p-4 border-t border-gray-700">
      <h3 className="text-lg font-semibold mb-3">Performance Metrics</h3>
      
      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-sm">
            <span>System Status</span>
            <span className={statusColors[status]}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
          </div>
        </div>
        
        <div>
          <div className="flex justify-between text-sm">
            <span>Active Connections</span>
            <span>{latencyData.length}</span>
          </div>
        </div>
        
        <div>
          <div className="flex justify-between text-sm">
            <span>Avg Latency</span>
            <span>
              {latencyData.length > 0
                ? (latencyData.reduce((sum, data) => sum + data.latency, 0) / latencyData.length).toFixed(1) + 'ms'
                : '0ms'
              }
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}