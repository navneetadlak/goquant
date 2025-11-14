// lib/hooks/useLatencyData.ts - UPDATED
import { useState, useEffect, useCallback, useRef } from 'react';
import { ExchangeServer, LatencyData, HistoricalLatency } from '../../types';
import { apiService } from '../services/apiService';

export function useLatencyData() {
  const [exchanges, setExchanges] = useState<ExchangeServer[]>([]);
  const [latencyData, setLatencyData] = useState<LatencyData[]>([]);
  const [historicalData, setHistoricalData] = useState<HistoricalLatency[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  // Refs to prevent unnecessary re-renders and track intervals
  const exchangeFetchRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const latencyFetchRef = useRef<NodeJS.Timeout | undefined>(undefined);
  const isMountedRef = useRef(true);

  // Debounced fetch functions
  const refetchExchanges = useCallback(async () => {
    if (exchangeFetchRef.current) {
      clearTimeout(exchangeFetchRef.current);
    }

    exchangeFetchRef.current = setTimeout(async () => {
      try {
        const data = await apiService.fetchExchangeData();
        if (isMountedRef.current) {
          setExchanges(data);
          setError(null);
        }
      } catch (err) {
        if (isMountedRef.current) {
          setError('Failed to fetch exchanges');
          console.error('Exchange fetch error:', err);
        }
      }
    }, 1000); // Debounce by 1 second
  }, []);

  const refetchLatency = useCallback(async () => {
    if (latencyFetchRef.current) {
      clearTimeout(latencyFetchRef.current);
    }

    latencyFetchRef.current = setTimeout(async () => {
      try {
        const targets = exchanges.map(ex => ex.id);
        if (targets.length === 0) return;

        const data = await apiService.fetchLatencyData(targets);
        if (isMountedRef.current) {
          setLatencyData(data);
          setLastUpdate(new Date());
          setError(null);
        }
      } catch (err) {
        if (isMountedRef.current) {
          setError('Failed to fetch latency data');
          console.error('Latency fetch error:', err);
        }
      }
    }, 2000); // Debounce by 2 seconds
  }, [exchanges]);

  const fetchHistorical = useCallback(async (from: string, to: string, timeframe: string) => {
    try {
      const data = await apiService.fetchHistoricalData(from, to, timeframe as any);
      if (isMountedRef.current) {
        setHistoricalData(data);
      }
    } catch (err) {
      console.error('Historical data fetch error:', err);
    }
  }, []);

  // Initial data load - only once
  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoading(true);
      try {
        // Fetch exchanges first
        const exchangeData = await apiService.fetchExchangeData();
        if (!isMountedRef.current) return;
        
        setExchanges(exchangeData);
        
        // Then fetch latency data for those exchanges
        const targets = exchangeData.map(ex => ex.id);
        const latencyData = await apiService.fetchLatencyData(targets);
        if (!isMountedRef.current) return;
        
        setLatencyData(latencyData);
        setLastUpdate(new Date());
        setError(null);
      } catch (err) {
        if (isMountedRef.current) {
          setError('Failed to load initial data');
          console.error('Initial data load error:', err);
        }
      } finally {
        if (isMountedRef.current) {
          setIsLoading(false);
        }
      }
    };

    loadInitialData();

    return () => {
      isMountedRef.current = false;
      if (exchangeFetchRef.current) clearTimeout(exchangeFetchRef.current);
      if (latencyFetchRef.current) clearTimeout(latencyFetchRef.current);
    };
  }, []);

  // Real-time updates with proper intervals
  useEffect(() => {
    if (exchanges.length === 0) return;

    // Update latency data every 30 seconds instead of constantly
    const latencyInterval = setInterval(() => {
      refetchLatency();
    }, 30000); // 30 seconds

    return () => {
      clearInterval(latencyInterval);
    };
  }, [exchanges, refetchLatency]);

  return {
    exchanges,
    latencyData,
    historicalData,
    isLoading,
    error,
    lastUpdate,
    refetchExchanges,
    refetchLatency,
    fetchHistorical,
  };
}