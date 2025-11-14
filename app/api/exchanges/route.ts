// app/api/exchanges/route.ts - UPDATED
import { NextResponse } from 'next/server';
import { SimpleCache } from '@/lib/cache';
// Enhanced mock exchange data with cloud provider mapping
const ENHANCED_MOCK_EXCHANGES = [
  {
    id: 'binance',
    name: 'Binance',
    country: 'Japan',
    trust_score: 10,
    trade_volume_24h_btc: 5000000,
    year_established: 2017,
    url: 'https://binance.com',
    image: 'https://assets.coingecko.com/markets/images/52/small/binance.jpg',
    cloud_provider: 'aws'
  },
  {
    id: 'coinbase',
    name: 'Coinbase',
    country: 'United States',
    trust_score: 10,
    trade_volume_24h_btc: 3000000,
    year_established: 2012,
    url: 'https://coinbase.com',
    image: 'https://assets.coingecko.com/markets/images/23/small/Coinbase_Coin_Primary.png',
    cloud_provider: 'aws'
  },
  {
    id: 'kraken',
    name: 'Kraken',
    country: 'United States',
    trust_score: 9,
    trade_volume_24h_btc: 2000000,
    year_established: 2011,
    url: 'https://kraken.com',
    image: 'https://assets.coingecko.com/markets/images/29/small/kraken.jpg',
    cloud_provider: 'gcp'
  },
  {
    id: 'okx',
    name: 'OKX',
    country: 'Singapore',
    trust_score: 9,
    trade_volume_24h_btc: 4000000,
    year_established: 2017,
    url: 'https://okx.com',
    image: 'https://assets.coingecko.com/markets/images/521/small/OKX.png',
    cloud_provider: 'azure'
  },
  {
    id: 'bybit',
    name: 'Bybit',
    country: 'Hong Kong',
    trust_score: 8,
    trade_volume_24h_btc: 2500000,
    year_established: 2018,
    url: 'https://bybit.com',
    image: 'https://assets.coingecko.com/markets/images/698/small/bybit_icon.png',
    cloud_provider: 'aws'
  }
];

// Cache configuration
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
let cache: { data: any; timestamp: number } | null = null;

export async function GET() {
  // Return cached data if available and fresh
  if (cache && (Date.now() - cache.timestamp) < CACHE_DURATION) {
    console.log('Returning cached exchange data');
    return NextResponse.json(cache.data);
  }
  

  try {
    // Try CoinGecko API with better headers and error handling
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000); // Reduced to 8 seconds

    const response = await fetch('https://api.coingecko.com/api/v3/exchanges?per_page=10', {
      headers: {
        'User-Agent': 'LatencyTopologyVisualizer/1.0',
        'Accept': 'application/json',
        // Add cache control to help with rate limiting
        'Cache-Control': 'max-age=300'
      },
      signal: controller.signal
    }).finally(() => {
      clearTimeout(timeout);
    });

    if (!response.ok) {
      if (response.status === 429) {
        console.warn('CoinGecko rate limit hit, using cached/mock data');
        // Don't throw, fall through to mock data
      } else {
        throw new Error(`CoinGecko API failed: ${response.status}`);
      }
    } else {
      const exchanges = await response.json();
      console.log(`Successfully fetched ${exchanges.length} exchanges from CoinGecko`);
      
      // Cache the successful response
      cache = {
        data: exchanges,
        timestamp: Date.now()
      };
      
      return NextResponse.json(exchanges);
    }
  } catch (error) {
    console.warn('Exchange API failed, using enhanced mock data:', error instanceof Error ? error.message : 'Unknown error');
  }

  // Return enhanced mock data with cloud provider info
  const mockData = ENHANCED_MOCK_EXCHANGES.map(exchange => ({
    ...exchange,
    // Ensure all required fields are present
    trust_score: exchange.trust_score || 8,
    trade_volume_24h_btc: exchange.trade_volume_24h_btc || 1000000
  }));

  // Cache mock data too to avoid constant regeneration
  cache = {
    data: mockData,
    timestamp: Date.now()
  };

  console.log(`Using enhanced mock data with ${mockData.length} exchanges`);
  return NextResponse.json(mockData);
}