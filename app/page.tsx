// app/page.tsx
'use client';

import { useState, useEffect } from 'react';
import WorldMap3D from './components/WorldMap3D';
import ControlPanel from './components/ControlPanel';
import LatencyChart from './components/LatencyChart';
import Legend from './components/Legend';
import PerformanceMetrics from './components/PerformanceMetrics';
import { ExchangeServer, LatencyData, CloudRegion, HistoricalLatency } from '../types';

export default function Home() {
  const [exchanges, setExchanges] = useState<ExchangeServer[]>([]);
  const [regions, setRegions] = useState<CloudRegion[]>([]);
  const [latencyData, setLatencyData] = useState<LatencyData[]>([]);
  const [historicalData, setHistoricalData] = useState<HistoricalLatency[]>([]);
  const [selectedPair, setSelectedPair] = useState<{ from: string; to: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeData();
    startRealTimeUpdates();
  }, []);

  const initializeData = async () => {
    // Mock data initialization - replace with actual API calls
    const mockExchanges: ExchangeServer[] = [
      {
        id: 'binance',
        name: 'Binance',
        location: 'Tokyo, Japan',
        coordinates: [139.6917, 35.6895],
        cloudProvider: 'aws',
        region: 'ap-northeast-1',
        status: 'online'
      },
      // Add more exchanges...
    ];

    const mockRegions: CloudRegion[] = [
      {
        id: 'aws-tokyo',
        provider: 'aws',
        name: 'Asia Pacific (Tokyo)',
        location: 'Tokyo, Japan',
        coordinates: [139.6917, 35.6895],
        serverCount: 15
      },
      // Add more regions...
    ];

    setExchanges(mockExchanges);
    setRegions(mockRegions);
    setIsLoading(false);
  };

  const startRealTimeUpdates = () => {
    // Update latency data every 5 seconds
    const interval = setInterval(async () => {
      const newLatencyData = await fetchLatencyData();
      setLatencyData(newLatencyData);
    }, 5000);

    return () => clearInterval(interval);
  };

  const fetchLatencyData = async (): Promise<LatencyData[]> => {
    // Mock latency data - replace with actual API
    return [
      {
        from: 'binance',
        to: 'aws-tokyo',
        latency: Math.random() * 100,
        timestamp: Date.now()
      },
      // Add more latency data...
    ];
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <div className="text-white text-xl">Loading 3D Visualization...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="p-4 border-b border-gray-700">
        <h1 className="text-2xl font-bold">Latency Topology Visualizer</h1>
        <p className="text-gray-400">Real-time cryptocurrency exchange infrastructure monitoring</p>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-80 flex flex-col border-r border-gray-700">
          <ControlPanel
            exchanges={exchanges}
            regions={regions}
            onSelectionChange={setSelectedPair}
          />

          {selectedPair && (
            <LatencyChart
              data={historicalData}
              selectedPair={selectedPair}
            />
          )}

          <PerformanceMetrics latencyData={latencyData} />
        </div>

        {/* 3D Visualization */}
        <div className="flex-1 relative">
          <WorldMap3D
            exchanges={exchanges}
            regions={regions}
            latencyData={latencyData}
            selectedPair={selectedPair}
          />
          <Legend />
        </div>
      </div>
    </div>
  );
}