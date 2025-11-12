// types/index.ts
export interface ExchangeServer {
  id: string;
  name: string;
  location: string;
  coordinates: [number, number]; // [longitude, latitude]
  cloudProvider: 'aws' | 'gcp' | 'azure';
  region: string;
  status: 'online' | 'offline';
}

export interface LatencyData {
  from: string;
  to: string;
  latency: number; // in milliseconds
  timestamp: number;
  packetLoss?: number;
}

export interface CloudRegion {
  id: string;
  provider: 'aws' | 'gcp' | 'azure';
  name: string;
  location: string;
  coordinates: [number, number];
  serverCount: number;
  boundaries?: [number, number][];
}

export interface HistoricalLatency {
  timestamp: number;
  latency: number;
  from: string;
  to: string;
}