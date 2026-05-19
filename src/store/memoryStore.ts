import { Product } from '../types';

export interface RateLimitData {
  timestamps: number[]; // Sliding window of timestamps in ms
  rejectedCount: number; // Cumulative rejected count
}

// Store for rate limiting Part 1
export const rateLimitStore = new Map<string, RateLimitData>();

// Stores for product catalog Part 2
export const productStore: Product[] = []; // List to maintain order for fast pagination
export const productSkuMap = new Map<string, string>(); // Maps SKU to Product ID for O(1) duplicate checks
export const productStoreMap = new Map<string, Product>(); // Maps Product ID to Product for O(1) detail lookup
