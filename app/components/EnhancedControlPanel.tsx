// app/components/EnhancedControlPanel.tsx
'use client';

import { useState, useEffect } from 'react';
import { ExchangeServer, CloudRegion } from '../../types';

interface EnhancedControlPanelProps {
  exchanges: ExchangeServer[];
  regions: CloudRegion[];
  onSelectionChange: (pair: { from: string; to: string } | null) => void;
  onTimeframeChange: (timeframe: string) => void;
  onVisualizationToggle: (visualization: string, enabled: boolean) => void;
  onProviderFilterChange: (providers: string[]) => void;
}

export default function EnhancedControlPanel({ 
  exchanges, 
  regions, 
  onSelectionChange,
  onTimeframeChange,
  onVisualizationToggle,
  onProviderFilterChange
}: EnhancedControlPanelProps) {
  const [selectedFrom, setSelectedFrom] = useState<string>('');
  const [selectedTo, setSelectedTo] = useState<string>('');
  const [selectedProviders, setSelectedProviders] = useState<string[]>(['aws', 'gcp', 'azure']);
  const [latencyRange, setLatencyRange] = useState<[number, number]>([0, 500]);
  const [timeframe, setTimeframe] = useState<string>('24h');
  const [visualizations, setVisualizations] = useState({
    heatmap: false,
    topology: true,
    dataflow: true
  });

  const handleFromChange = (exchangeId: string) => {
    setSelectedFrom(exchangeId);
    if (exchangeId && selectedTo) {
      onSelectionChange({ from: exchangeId, to: selectedTo });
    } else {
      onSelectionChange(null);
    }
  };

  const handleToChange = (exchangeId: string) => {
    setSelectedTo(exchangeId);
    if (selectedFrom && exchangeId) {
      onSelectionChange({ from: selectedFrom, to: exchangeId });
    } else {
      onSelectionChange(null);
    }
  };

  const handleVisualizationToggle = (viz: string, enabled: boolean) => {
    const newVisualizations = { ...visualizations, [viz]: enabled };
    setVisualizations(newVisualizations);
    onVisualizationToggle(viz, enabled);
  };

  const handleTimeframeChange = (newTimeframe: string) => {
    setTimeframe(newTimeframe);
    onTimeframeChange(newTimeframe);
  };

  const handleProviderToggle = (provider: string) => {
    const newProviders = selectedProviders.includes(provider)
      ? selectedProviders.filter(p => p !== provider)
      : [...selectedProviders, provider];
    
    setSelectedProviders(newProviders);
    onProviderFilterChange(newProviders);
  };

  const clearSelection = () => {
    setSelectedFrom('');
    setSelectedTo('');
    onSelectionChange(null);
  };

  return (
    <div className="p-4 space-y-6 overflow-y-auto h-full">
      {/* Visualization Toggles */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-lg font-semibold mb-3 text-white">Visualizations</h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-gray-300">Network Topology</span>
            <input
              type="checkbox"
              checked={visualizations.topology}
              onChange={(e) => handleVisualizationToggle('topology', e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500 focus:ring-2"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="text-gray-300">Latency Heatmap</span>
            <input
              type="checkbox"
              checked={visualizations.heatmap}
              onChange={(e) => handleVisualizationToggle('heatmap', e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500 focus:ring-2"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="text-gray-300">Data Flow Animation</span>
            <input
              type="checkbox"
              checked={visualizations.dataflow}
              onChange={(e) => handleVisualizationToggle('dataflow', e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500 focus:ring-2"
            />
          </label>
        </div>
      </div>

      {/* Exchange Pair Selection */}
      <div className="bg-gray-800 rounded-lg p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-semibold text-white">Exchange Pair</h3>
          <button
            onClick={clearSelection}
            className="text-xs text-gray-400 hover:text-white"
          >
            Clear
          </button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-300">From</label>
            <select
              value={selectedFrom}
              onChange={(e) => handleFromChange(e.target.value)}
              className="w-full p-2 rounded border border-gray-600 bg-gray-700 text-white text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Select exchange</option>
              {exchanges.map(exchange => (
                <option key={`from-${exchange.id}`} value={exchange.id}>
                  {exchange.name}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-300">To</label>
            <select
              value={selectedTo}
              onChange={(e) => handleToChange(e.target.value)}
              className="w-full p-2 rounded border border-gray-600 bg-gray-700 text-white text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Select exchange</option>
              {exchanges.map(exchange => (
                <option key={`to-${exchange.id}`} value={exchange.id}>
                  {exchange.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Cloud Provider Filter */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-lg font-semibold mb-3 text-white">Cloud Providers</h3>
        <div className="space-y-2">
          {[
            { id: 'aws', name: 'AWS', color: 'bg-orange-500' },
            { id: 'gcp', name: 'Google Cloud', color: 'bg-blue-500' },
            { id: 'azure', name: 'Azure', color: 'bg-sky-600' }
          ].map(provider => (
            <label key={provider.id} className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={selectedProviders.includes(provider.id)}
                onChange={() => handleProviderToggle(provider.id)}
                className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500 focus:ring-2"
              />
              <div className={`w-3 h-3 rounded-full ${provider.color}`}></div>
              <span className="text-gray-300">{provider.name}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Timeframe Selector */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-lg font-semibold mb-3 text-white">Time Range</h3>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: '1h', label: '1 Hour' },
            { value: '24h', label: '24 Hours' },
            { value: '7d', label: '7 Days' },
            { value: '30d', label: '30 Days' }
          ].map((range) => (
            <button
              key={range.value}
              onClick={() => handleTimeframeChange(range.value)}
              className={`p-2 rounded text-sm transition-colors ${
                timeframe === range.value 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {/* Latency Range Filter */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-lg font-semibold mb-3 text-white">Latency Range</h3>
        <div className="space-y-2">
          <input
            type="range"
            min="0"
            max="500"
            value={latencyRange[1]}
            onChange={(e) => setLatencyRange([0, parseInt(e.target.value)])}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
          />
          <div className="flex justify-between text-sm text-gray-400">
            <span>0ms</span>
            <span className="text-blue-400 font-medium">{latencyRange[1]}ms</span>
            <span>500ms</span>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h3 className="text-lg font-semibold mb-3 text-white">Overview</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Total Exchanges</span>
            <span className="text-white">{exchanges.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Online</span>
            <span className="text-green-400">{exchanges.filter(e => e.status === 'online').length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Active Connections</span>
            <span className="text-blue-400">{(exchanges.length * (exchanges.length - 1)) / 2}</span>
          </div>
        </div>
      </div>
    </div>
  );
}