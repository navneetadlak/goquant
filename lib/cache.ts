// lib/cache.ts - NEW FILE
const cache = new Map();

export class SimpleCache {
  static set(key: string, value: any, ttl: number = 300000) { // 5 minutes default
    cache.set(key, {
      value,
      expiry: Date.now() + ttl
    });
  }

  static get(key: string) {
    const item = cache.get(key);
    if (!item) return null;
    
    if (Date.now() > item.expiry) {
      cache.delete(key);
      return null;
    }
    
    return item.value;
  }

  static delete(key: string) {
    cache.delete(key);
  }

  static clear() {
    cache.clear();
  }
}