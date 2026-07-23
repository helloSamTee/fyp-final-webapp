import { useState } from "react";

/**
 * Generic hook for typed localStorage read/write.
 * Persists state to localStorage under the given key, restoring
 * previously saved values on load with JSON serialization.
 *
 * @param key - The localStorage key to store under
 * @param defaultValue - Fallback value when no stored value exists
 * @returns A tuple of [storedValue, setValue]
 */
export function useLocalStorage<T>(key: string, defaultValue: T): [T, (value: T) => void] {
  const [stored, setStored] = useState<T>(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  const setValue = (value: T) => {
    setStored(value);
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Silently handle storage errors (e.g., quota exceeded)
    }
  };

  return [stored, setValue];
}
