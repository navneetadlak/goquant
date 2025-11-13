// app/api/exchanges/route.ts
import { NextResponse } from 'next/server';

// Enhanced mock exchange data with more details
const ENHANCED_MOCK_EXCHANGES = [
  {
    id: 'binance',
    name: 'Binance',
    country: 'Japan',
    trust_score: 10,
    trade_volume_24h_btc: 5000000,
    year_established: 2017,
    url: 'https://binance.com',
    image: 'https://assets.coingecko.com/markets/images/52/small/binance.jpg'
  },
  {
    id: 'coinbase',
    name: 'Coinbase',
    country: 'United States',
    trust_score: 10,
    trade_volume_24h_btc: 3000000,
    year_established: 2012,
    url: 'https://coinbase.com',
    image: 'https://assets.coingecko.com/markets/images/23/small/Coinbase_Coin_Primary.png'
  },
  {
    id: 'kraken',
    name: 'Kraken',
    country: 'United States',
    trust_score: 9,
    trade_volume_24h_btc: 2000000,
    year_established: 2011,
    url: 'https://kraken.com',
    image: 'https://assets.coingecko.com/markets/images/29/small/kraken.jpg'
  },
  {
    id: 'okx',
    name: 'OKX',
    country: 'Singapore',
    trust_score: 9,
    trade_volume_24h_btc: 4000000,
    year_established: 2017,
    url: 'https://okx.com',
    image: 'https://assets.coingecko.com/markets/images/521/small/OKX.png'
  },
  {
    id: 'bybit',
    name: 'Bybit',
    country: 'Hong Kong',
    trust_score: 8,
    trade_volume_24h_btc: 2500000,
    year_established: 2018,
    url: 'https://bybit.com',
    image: 'https://assets.coingecko.com/markets/images/698/small/bybit_icon.png'
  },
  {
    id: 'bitfinex',
    name: 'Bitfinex',
    country: 'United Kingdom',
    trust_score: 8,
    trade_volume_24h_btc: 1500000,
    year_established: 2012,
    url: 'https://bitfinex.com',
    image: 'https://assets.coingecko.com/markets/images/4/small/Bitfinex.png'
  },
  {
    id: 'huobi',
    name: 'Huobi',
    country: 'South Korea',
    trust_score: 8,
    trade_volume_24h_btc: 3500000,
    year_established: 2013,
    url: 'https://huobi.com',
    image: 'https://assets.coingecko.com/markets/images/25/small/huobi.jpg'
  },
  {
    id: 'gateio',
    name: 'Gate.io',
    country: 'Japan',
    trust_score: 7,
    trade_volume_24h_btc: 1200000,
    year_established: 2013,
    url: 'https://gate.io',
    image: 'https://assets.coingecko.com/markets/images/60/small/gate.io.jpg'
  },
  {
    id: 'kucoin',
    name: 'KuCoin',
    country: 'Singapore',
    trust_score: 7,
    trade_volume_24h_btc: 1800000,
    year_established: 2017,
    url: 'https://kucoin.com',
    image: 'https://assets.coingecko.com/markets/images/61/small/kucoin.jpg'
  },
  {
    id: 'bitstamp',
    name: 'Bitstamp',
    country: 'United Kingdom',
    trust_score: 9,
    trade_volume_24h_btc: 800000,
    year_established: 2011,
    url: 'https://bitstamp.net',
    image: 'https://assets.coingecko.com/markets/images/9/small/bitstamp.jpg'
  }
];

export async function GET() {
  try {
    // Try CoinGecko API with better error handling
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10 seconds

    const response = await fetch('https://api.coingecko.com/api/v3/exchanges?per_page=20', {
      headers: {
        'User-Agent': 'LatencyTopologyVisualizer/1.0',
        'Accept': 'application/json'
      },
      signal: controller.signal
    }).finally(() => {
      clearTimeout(timeout);
    });

    if (!response.ok) {
      throw new Error(`CoinGecko API failed: ${response.status}`);
    }

    const exchanges = await response.json();
    
    console.log(`Successfully fetched ${exchanges.length} exchanges from CoinGecko`);
    return NextResponse.json(exchanges);
  } catch (error) {
    console.warn('Exchange API failed, using enhanced mock data:', error instanceof Error ? error.message : 'Unknown error');
    
    // Return enhanced mock data
    console.log(`Using enhanced mock data with ${ENHANCED_MOCK_EXCHANGES.length} exchanges`);
    return NextResponse.json(ENHANCED_MOCK_EXCHANGES);
  }
}