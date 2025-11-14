// app/page.tsx - OPTIMIZED
'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import EnhancedWorldMap3D from './components/EnhancedWorldMap3D';
import EnhancedControlPanel from './components/EnhancedControlPanel';
import LatencyChart from './components/LatencyChart';
import Legend from './components/Legend';
import PerformanceMetrics from './components/PerformanceMetrics';
import ErrorBoundary from './components/ErrorBoundary';
import { useLatencyData } from '../lib/hooks/useLatencyData';

export default function Home() {
  const {
    exchanges,
    latencyData,
    historicalData,
    isLoading,
    error,
    lastUpdate,
    refetchExchanges,
    refetchLatency,
    fetchHistorical
  } = useLatencyData();

  const [selectedPair, setSelectedPair] = useState<{ from: string; to: string } | null>(null);
  const [timeframe, setTimeframe] = useState('24h');
  const [visualizations, setVisualizations] = useState({
    heatmap: false,
    topology: true,
    dataflow: true
  });
  const [selectedProviders, setSelectedProviders] = useState<string[]>(['aws', 'gcp', 'azure']);

  // Memoized filtered data
  const filteredExchanges = useMemo(() => {
    return exchanges.filter(exchange => 
      selectedProviders.includes(exchange.cloudProvider)
    );
  }, [exchanges, selectedProviders]);

  const filteredLatencyData = useMemo(() => {
    return latencyData.filter(data => 
      filteredExchanges.some(ex => ex.id === data.from) &&
      filteredExchanges.some(ex => ex.id === data.to)
    );
  }, [latencyData, filteredExchanges]);

  // Debounced historical data fetch
    const historicalFetchRef = useRef<NodeJS.Timeout | null>(null);
    useEffect(() => {
      if (selectedPair) {
        if (historicalFetchRef.current) {
          clearTimeout(historicalFetchRef.current);
        }
        
        historicalFetchRef.current = setTimeout(() => {
          fetchHistorical(selectedPair.from, selectedPair.to, timeframe);
        }, 500); // Debounce by 500ms
      }
  
      return () => {
        if (historicalFetchRef.current) {
          clearTimeout(historicalFetchRef.current);
        }
      };
    }, [selectedPair, timeframe, fetchHistorical]);

  // Memoized event handlers
  const handleVisualizationToggle = useCallback((viz: string, enabled: boolean) => {
    setVisualizations(prev => ({ ...prev, [viz]: enabled }));
  }, []);

  const handleProviderFilterChange = useCallback((providers: string[]) => {
    setSelectedProviders(providers);
  }, []);

  const handleRetry = useCallback(() => {
    console.log('Manual retry triggered');
    refetchExchanges();
    refetchLatency();
  }, [refetchExchanges, refetchLatency]);

  const handlePairSelection = useCallback((pair: { from: string; to: string } | null) => {
    setSelectedPair(pair);
  }, []);

  const handleTimeframeChange = useCallback((newTimeframe: string) => {
    setTimeframe(newTimeframe);
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <div className="text-white text-xl font-semibold mb-2">Loading 3D Visualization</div>
          <div className="text-gray-400">Initializing real-time exchange data...</div>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="flex flex-col h-screen bg-gray-900 text-white">
        <header className="p-4 border-b border-gray-700 bg-gray-800">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                Latency Topology Visualizer
              </h1>
              <p className="text-gray-400 text-sm">Real-time cryptocurrency exchange infrastructure monitoring</p>
            </div>
            <div className="text-right text-sm">
              <div className="text-gray-400">
                Last update: {lastUpdate ? lastUpdate.toLocaleTimeString() : 'Never'}
              </div>
              {error && (
                <div className="text-red-400 flex items-center space-x-2 mt-1 justify-end">
                  <span className="text-xs">{error}</span>
                  <button 
                    onClick={handleRetry}
                    className="px-2 py-1 bg-red-600 rounded hover:bg-red-700 text-xs transition-colors"
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div className="w-80 flex flex-col border-r border-gray-700 bg-gray-900">
            <EnhancedControlPanel
              exchanges={filteredExchanges}
              regions={[]}
              onSelectionChange={handlePairSelection}
              onTimeframeChange={handleTimeframeChange}
              onVisualizationToggle={handleVisualizationToggle}
              onProviderFilterChange={handleProviderFilterChange}
            />
            
            {selectedPair && (
              <LatencyChart
                data={historicalData}
                selectedPair={selectedPair}
                timeframe={timeframe}
              />
            )}
            
            <PerformanceMetrics 
              latencyData={filteredLatencyData} 
              exchanges={filteredExchanges}
            />
          </div>

          {/* 3D Visualization */}
          <div className="flex-1 relative">
            <EnhancedWorldMap3D
              exchanges={filteredExchanges}
              regions={[]}
              latencyData={filteredLatencyData}
              selectedPair={selectedPair}
              showHeatmap={visualizations.heatmap}
              showTopology={visualizations.topology}
            />
            <Legend />
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}