// lib/services/apiService.ts
import { ExchangeServer, LatencyData, CloudRegion, HistoricalLatency } from '../../types';

// Safe console that works in both server and client contexts
const safeConsole = {
  error: (...args: any[]) => {
    if (typeof console !== 'undefined' && console.error) {
      console.error(...args);
    }
  },
  warn: (...args: any[]) => {
    if (typeof console !== 'undefined' && console.warn) {
      console.warn(...args);
    }
  },
  log: (...args: any[]) => {
    if (typeof console !== 'undefined' && console.log) {
      console.log(...args);
    }
  }
};

export class ApiService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isManualClose = false;
  private intervalId: NodeJS.Timeout | null = null;

  // Use our API route to avoid CORS issues
  async fetchExchangeData(): Promise<ExchangeServer[]> {
    try {
      console.log('Fetching exchange data from API route...');
      const response = await fetch('/api/exchanges', {
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        },
        // Add timeout for the fetch itself
        signal: AbortSignal.timeout(10000)
      });

      if (!response.ok) {
        throw new Error(`API route failed: ${response.status}`);
      }

      const exchanges = await response.json();
      console.log(`Successfully processed ${exchanges.length} exchanges`);

      // Enhanced mapping with better cloud provider assignment
      return exchanges.map((exchange: any) => ({
        id: exchange.id,
        name: exchange.name,
        location: this.getExchangeLocation(exchange),
        coordinates: this.getExchangeCoordinates(exchange),
        cloudProvider: exchange.cloud_provider || this.getRandomCloudProvider(),
        region: this.getRegionFromCountry(exchange.country),
        status: 'online',
        trustScore: exchange.trust_score || 8,
        volume24h: exchange.trade_volume_24h_btc || 1000000,
        yearEstablished: exchange.year_established || 2017,
        url: exchange.url || `https://${exchange.id}.com`
      }));
    } catch (error) {
      console.warn('Exchange API failed, using fallback data:', error);
      return this.generateMockExchangeData();
    }
  }

  // Use our latency API route to avoid CORS issues
  async fetchLatencyData(targets: string[]): Promise<LatencyData[]> {
    try {
      console.log(`Testing latency for ${targets.length} targets...`);
      const response = await fetch('/api/latency', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ targets: targets.slice(0, 6) }), // Further reduced for stability
        signal: AbortSignal.timeout(15000) // 15 second timeout
      });

      if (!response.ok) {
        throw new Error(`Latency API failed: ${response.status}`);
      }

      const results = await response.json();

      // Enhanced logging
      const successCount = results.filter((r: any) => r.status === 'success').length;
      const simulatedCount = results.filter((r: any) => r.status === 'simulated').length;
      const failedCount = results.filter((r: any) => r.status === 'failed').length;

      console.log(`Latency results: ${successCount} success, ${simulatedCount} simulated, ${failedCount} failed`);

      return results;
    } catch (error) {
      console.warn('Latency API failed, using simulated data:', error);
      return this.generateSimulatedLatencyData(targets);
    }
  }

  // WebSocket connection for real-time updates (simulated)
  connectWebSocket(
    onMessage: (data: any) => void,
    onError: (error: string) => void,
    onReconnect?: () => void
  ): () => void {
    this.isManualClose = false;

    const connect = () => {
      try {
        safeConsole.log('Initializing real-time latency simulation...');

        // Simulate WebSocket behavior with interval
        const mockWebSocket = {
          close: () => {
            if (this.intervalId) {
              clearInterval(this.intervalId);
              this.intervalId = null;
            }
          }
        };

        this.ws = mockWebSocket as any;

        // Simulate connection opening
        setTimeout(() => {
          safeConsole.log('Real-time simulation started');
          this.reconnectAttempts = 0;
          onReconnect?.();
        }, 100);

        // Simulate receiving real-time latency updates
        this.intervalId = setInterval(() => {
          if (!this.isManualClose) {
            // Generate realistic latency updates between exchanges
            const exchanges = ['binance', 'coinbase', 'kraken', 'okx', 'bybit', 'bitfinex'];
            const from = exchanges[Math.floor(Math.random() * exchanges.length)];
            let to = exchanges[Math.floor(Math.random() * exchanges.length)];

            // Ensure from and to are different
            while (to === from) {
              to = exchanges[Math.floor(Math.random() * exchanges.length)];
            }

            // Realistic latency patterns based on exchange pairs
            const baseLatencies: { [key: string]: number } = {
              'binance-coinbase': 85,
              'binance-kraken': 65,
              'coinbase-kraken': 25,
              'binance-okx': 35,
              'coinbase-okx': 120,
              'kraken-okx': 90,
              'binance-bybit': 40,
              'coinbase-bybit': 130,
              'binance-bitfinex': 75,
              'coinbase-bitfinex': 45,
              'default': 75
            };

            const pairKey = `${from}-${to}`;
            const reversePairKey = `${to}-${from}`;
            const baseLatency = baseLatencies[pairKey] || baseLatencies[reversePairKey] || baseLatencies['default'];

            // Add some variation
            const variation = (Math.random() - 0.5) * 30;
            // Simulate occasional spikes (10% chance)
            const spike = Math.random() > 0.9 ? Math.random() * 200 : 0;

            const latency = Math.round(Math.max(10, baseLatency + variation + spike));

            const mockData = {
              type: 'latency_update',
              from,
              to,
              latency,
              timestamp: Date.now(),
              packetLoss: Math.random() * 2,
              method: 'simulated_realtime'
            };

            onMessage(mockData);
          }
        }, 4000 + Math.random() * 3000); // Random interval between 4-7 seconds

      } catch (error) {
        safeConsole.error('WebSocket simulation failed:', error);
        onError('Failed to establish real-time connection');
        this.handleReconnect(connect, onError);
      }
    };

    connect();

    // Return cleanup function
    return () => {
      this.isManualClose = true;
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }
      if (this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
    };
  }

  private handleReconnect(connect: () => void, onError: (error: string) => void) {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

      safeConsole.log(`Reconnecting in ${delay}ms... (attempt ${this.reconnectAttempts})`);

      setTimeout(() => {
        if (!this.isManualClose) {
          connect();
        }
      }, delay);
    } else {
      onError('Max reconnection attempts reached');
    }
  }

  // Historical data
  async fetchHistoricalData(
    from: string,
    to: string,
    timeframe: '1h' | '24h' | '7d' | '30d' = '24h'
  ): Promise<HistoricalLatency[]> {
    try {
      safeConsole.log(`Fetching historical data for ${from}-${to} (${timeframe})`);
      // For demo purposes, we'll use enhanced mock data
      return this.generateRealisticHistoricalData(from, to, timeframe);
    } catch (error) {
      safeConsole.error('Failed to fetch historical data:', error);
      return this.generateRealisticHistoricalData(from, to, timeframe);
    }
  }

  // Enhanced mock data generators
  private generateMockExchangeData(): ExchangeServer[] {
    safeConsole.log('Generating mock exchange data...');
    return [
      {
        id: 'binance',
        name: 'Binance',
        location: 'Tokyo, Japan',
        coordinates: [139.6917, 35.6895] as [number, number],
        cloudProvider: 'aws' as const,
        region: 'ap-northeast-1',
        status: 'online',
        trustScore: 10,
        volume24h: 5000000,
        yearEstablished: 2017,
        url: 'https://binance.com'
      },
      {
        id: 'coinbase',
        name: 'Coinbase',
        location: 'New York, USA',
        coordinates: [-74.006, 40.7128] as [number, number],
        cloudProvider: 'aws' as const,
        region: 'us-east-1',
        status: 'online',
        trustScore: 10,
        volume24h: 3000000,
        yearEstablished: 2012,
        url: 'https://coinbase.com'
      },
      // ... include other exchanges from the enhanced mock data
    ];
  }

  private generateSimulatedLatencyData(targets: string[]): LatencyData[] {
    safeConsole.log('Generating simulated latency data...');
    return targets.map(target => {
      // Realistic base latencies for different exchanges
      const baseLatencies: { [key: string]: number } = {
        'binance': 45,
        'coinbase': 35,
        'kraken': 40,
        'okx': 55,
        'bybit': 60,
        'bitfinex': 65,
        'huobi': 70,
        'gateio': 75,
        'kucoin': 80,
        'default': 50
      };

      const baseLatency = baseLatencies[target] || baseLatencies['default'];
      const variation = (Math.random() - 0.5) * 30;
      const latency = Math.round(Math.max(10, baseLatency + variation));

      return {
        from: 'local',
        to: target,
        latency,
        timestamp: Date.now(),
        packetLoss: Math.random() * 3,
        method: 'emergency_simulation'
      };
    });
  }

  // ... rest of the methods remain the same
  private generateRealisticHistoricalData(
    from: string,
    to: string,
    timeframe: '1h' | '24h' | '7d' | '30d'
  ): HistoricalLatency[] {
    const data: HistoricalLatency[] = [];
    const now = Date.now();
    let points = 100;
    let timeInterval = 24 * 60 * 60 * 1000 / points;

    switch (timeframe) {
      case '1h':
        points = 60;
        timeInterval = 60 * 1000;
        break;
      case '24h':
        points = 96;
        timeInterval = 15 * 60 * 1000;
        break;
      case '7d':
        points = 168;
        timeInterval = 60 * 60 * 1000;
        break;
      case '30d':
        points = 720;
        timeInterval = 60 * 60 * 1000;
        break;
    }

    // Realistic base latencies for exchange pairs
    const baseLatencies: { [key: string]: number } = {
      'binance-coinbase': 85,
      'binance-kraken': 65,
      'coinbase-kraken': 25,
      'binance-okx': 35,
      'coinbase-okx': 120,
      'kraken-okx': 90,
      'binance-bybit': 40,
      'coinbase-bybit': 130,
      'default': 75
    };

    const pairKey = `${from}-${to}`;
    const reversePairKey = `${to}-${from}`;
    const baseLatency = baseLatencies[pairKey] || baseLatencies[reversePairKey] || baseLatencies['default'];

    for (let i = points; i >= 0; i--) {
      const timestamp = now - (i * timeInterval);

      const hour = new Date(timestamp).getHours();
      const timeOfDayFactor = 0.8 + (Math.sin(hour * Math.PI / 12) * 0.4);

      const spike = Math.random() > 0.95 ? Math.random() * 150 : 0;
      const trend = Math.sin(i * 0.1) * 10;
      const noise = (Math.random() - 0.5) * 20;

      const latency = Math.round(
        (baseLatency * timeOfDayFactor) + trend + spike + noise
      );

      data.push({
        from,
        to,
        latency: Math.max(10, latency),
        timestamp
      });
    }

    return data;
  }

  private getExchangeLocation(exchange: any): string {
    const countryNames: { [key: string]: string } = {
      'United States': 'New York, USA',
      'United Kingdom': 'London, UK',
      'Singapore': 'Singapore',
      'Japan': 'Tokyo, Japan',
      'South Korea': 'Seoul, South Korea',
      'Hong Kong': 'Hong Kong'
    };

    return countryNames[exchange.country] || `${exchange.country || 'Global'}`;
  }

  private getExchangeCoordinates(exchange: any): [number, number] {
    const countryCoords: { [key: string]: [number, number] } = {
      'United States': [-74.006, 40.7128],
      'United Kingdom': [-0.1276, 51.5074],
      'Singapore': [103.8198, 1.3521],
      'Japan': [139.6917, 35.6895],
      'South Korea': [126.9780, 37.5665],
      'Hong Kong': [114.1694, 22.3193],
      'Global': [0, 0]
    };

    return countryCoords[exchange.country] || [
      -180 + Math.random() * 360,
      -85 + Math.random() * 170
    ];
  }

  private getRandomCloudProvider(): 'aws' | 'gcp' | 'azure' {
    const providers = ['aws', 'gcp', 'azure'] as const;
    return providers[Math.floor(Math.random() * providers.length)];
  }

  private getRegionFromCountry(country: string): string {
    const regions: { [key: string]: string } = {
      'United States': 'us-east-1',
      'United Kingdom': 'eu-west-2',
      'Singapore': 'ap-southeast-1',
      'Japan': 'ap-northeast-1',
      'South Korea': 'ap-northeast-2',
      'Hong Kong': 'ap-east-1',
    };

    return regions[country] || 'global';
  }
}

export const apiService = new ApiService();