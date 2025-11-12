// app/components/ControlPanel.tsx
'use client';

import { useState } from 'react';
import { ExchangeServer, CloudRegion } from '../../types';

interface ControlPanelProps {
  exchanges: ExchangeServer[];
  regions: CloudRegion[];
  onSelectionChange: (pair: { from: string; to: string } | null) => void;
}

export default function ControlPanel({ exchanges, regions, onSelectionChange }: ControlPanelProps) {
  const [selectedFrom, setSelectedFrom] = useState<string>('');
  const [selectedTo, setSelectedTo] = useState<string>('');
  const [selectedProviders, setSelectedProviders] = useState<string[]>(['aws', 'gcp', 'azure']);
  const [latencyRange, setLatencyRange] = useState<[number, number]>([0, 500]);

  const handleFromChange = (exchangeId: string) => {
    setSelectedFrom(exchangeId);
    if (exchangeId && selectedTo) {
      onSelectionChange({ from: exchangeId, to: selectedTo });
    }
  };

  const handleToChange = (exchangeId: string) => {
    setSelectedTo(exchangeId);
    if (selectedFrom && exchangeId) {
      onSelectionChange({ from: selectedFrom, to: exchangeId });
    }
  };

  const toggleProvider = (provider: string) => {
    setSelectedProviders(prev =>
      prev.includes(provider)
        ? prev.filter(p => p !== provider)
        : [...prev, provider]
    );
  };

  return (
    <div className="p-4 space-y-6">
      {/* Provider Filter */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Cloud Providers</h3>
        <div className="space-y-2">
          {['aws', 'gcp', 'azure'].map(provider => (
            <label key={provider} className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={selectedProviders.includes(provider)}
                onChange={() => toggleProvider(provider)}
                className="rounded border-gray-600 bg-gray-700"
              />
              <span className="capitalize">{provider}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Exchange Selection */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Exchange Pairs</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">From</label>
            <select
              value={selectedFrom}
              onChange={(e) => handleFromChange(e.target.value)}
              className="w-full p-2 rounded border border-gray-600 bg-gray-700 text-white"
            >
              <option value="">Select exchange</option>
              {exchanges.map(exchange => (
                <option key={exchange.id} value={exchange.id}>
                  {exchange.name}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">To</label>
            <select
              value={selectedTo}
              onChange={(e) => handleToChange(e.target.value)}
              className="w-full p-2 rounded border border-gray-600 bg-gray-700 text-white"
            >
              <option value="">Select exchange</option>
              {exchanges.map(exchange => (
                <option key={exchange.id} value={exchange.id}>
                  {exchange.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Latency Range Filter */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Latency Range</h3>
        <div className="space-y-2">
          <input
            type="range"
            min="0"
            max="500"
            value={latencyRange[1]}
            onChange={(e) => setLatencyRange([0, parseInt(e.target.value)])}
            className="w-full"
          />
          <div className="flex justify-between text-sm text-gray-400">
            <span>0ms</span>
            <span>{latencyRange[1]}ms</span>
          </div>
        </div>
      </div>
    </div>
  );
}