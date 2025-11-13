// lib/hooks/useLatencyData.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import { ExchangeServer, LatencyData, HistoricalLatency } from '../types';
import { apiService } from '../services/apiService';

// Safe console for both server and client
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

export function useLatencyData() {
  const [exchanges, setExchanges] = useState<ExchangeServer[]>([]);
  const [latencyData, setLatencyData] = useState<LatencyData[]>([]);
  const [historicalData, setHistoricalData] = useState<HistoricalLatency[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const fetchExchanges = useCallback(async () => {
    try {
      setError(null);
      const exchangeData = await apiService.fetchExchangeData();
      setExchanges(exchangeData);
      return exchangeData;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load exchange data';
      setError(errorMessage);
      safeConsole.error('Error fetching exchanges:', err);
      return [];
    }
  }, []);

  const fetchLatency = useCallback(async (exchangeList?: ExchangeServer[]) => {
    const targetExchanges = exchangeList || exchanges;
    if (targetExchanges.length === 0) return;

    try {
      setError(null);
      const targets = targetExchanges.slice(0, 10).map(ex => ex.id); // Limit to 10 for performance
      const latencyResults = await apiService.fetchLatencyData(targets);
      setLatencyData(latencyResults);
      setLastUpdate(new Date());
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load latency data';
      setError(errorMessage);
      safeConsole.error('Error fetching latency:', err);
    }
  }, [exchanges]);

  const fetchHistorical = useCallback(async (from: string, to: string, timeframe: string) => {
    try {
      setError(null);
      const historical = await apiService.fetchHistoricalData(from, to, timeframe as any);
      setHistoricalData(historical);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load historical data';
      setError(errorMessage);
      safeConsole.error('Error fetching historical data:', err);
    }
  }, []);

  // Cleanup function
  const cleanup = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }
  }, []);

  // Initial data load
  useEffect(() => {
    let mounted = true;

    const initializeData = async () => {
      setIsLoading(true);
      const exchangeData = await fetchExchanges();
      
      if (mounted && exchangeData.length > 0) {
        await fetchLatency(exchangeData);
      }
      
      if (mounted) {
        setIsLoading(false);
      }
    };

    initializeData();

    return () => {
      mounted = false;
      cleanup();
    };
  }, [fetchExchanges, fetchLatency, cleanup]);

  // Real-time updates via WebSocket with proper cleanup
  useEffect(() => {
    if (exchanges.length === 0) return;

    const handleWebSocketMessage = (data: any) => {
      // Handle real-time latency updates
      if (data.type === 'latency_update') {
        setLatencyData(prev => {
          const filtered = prev.filter(item => 
            !(item.from === data.from && item.to === data.to)
          );
          return [...filtered, data];
        });
        setLastUpdate(new Date());
      }
    };

    const handleWebSocketError = (wsError: string) => {
      safeConsole.error('WebSocket error:', wsError);
      setError('Real-time connection lost. Using periodic updates.');
      
      // Fallback to periodic HTTP requests
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      
      intervalRef.current = setInterval(() => {
        fetchLatency();
      }, 10000);
    };

    const handleWebSocketReconnect = () => {
      safeConsole.log('WebSocket reconnected');
      setError(null);
      
      // Clear fallback interval if WebSocket reconnects
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };

    // Set up WebSocket connection
    cleanupRef.current = apiService.connectWebSocket(
      handleWebSocketMessage,
      handleWebSocketError,
      handleWebSocketReconnect
    );

    // Cleanup on unmount or when exchanges change
    return () => {
      cleanup();
    };
  }, [exchanges, fetchLatency, cleanup]);

  // Cleanup on component unmount
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return {
    exchanges,
    latencyData,
    historicalData,
    isLoading,
    error,
    lastUpdate,
    refetchExchanges: fetchExchanges,
    refetchLatency: fetchLatency,
    fetchHistorical
  };
}