import apiClient from "@/lib/axios";
import type { ApiResponse, RecommendationResponse, Service, Therapist } from "@/types/api.types";

const SERVICES_CACHE_KEY = "mayesha_services_cache_v1";
const THERAPISTS_CACHE_KEY = "mayesha_therapists_cache_v1";
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

let servicesMemoryCache: CacheEntry<Service[]> | null = null;
let therapistsMemoryCache: CacheEntry<Therapist[]> | null = null;
let servicesInFlight: Promise<Service[]> | null = null;
let therapistsInFlight: Promise<Therapist[]> | null = null;

function readCache<T>(mem: CacheEntry<T> | null, storageKey: string): T | null {
  const now = Date.now();
  if (mem && now - mem.timestamp < CACHE_TTL_MS) {
    return mem.data;
  }
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (parsed && Array.isArray(parsed.data) && now - parsed.timestamp < CACHE_TTL_MS) {
      return parsed.data;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeCache<T>(storageKey: string, data: T): CacheEntry<T> {
  const entry: CacheEntry<T> = { data, timestamp: Date.now() };
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(entry));
  } catch {
    // Ignore quota errors
  }
  return entry;
}

export function invalidateServicesCache(): void {
  servicesMemoryCache = null;
  try {
    sessionStorage.removeItem(SERVICES_CACHE_KEY);
  } catch {
    // Ignore
  }
}

export function invalidateTherapistsCache(): void {
  therapistsMemoryCache = null;
  try {
    sessionStorage.removeItem(THERAPISTS_CACHE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Get all active services (public — cached in memory & sessionStorage for instant navigation).
 */
export const getServices = async (forceRefresh = false): Promise<Service[]> => {
  if (!forceRefresh) {
    const cached = readCache(servicesMemoryCache, SERVICES_CACHE_KEY);
    if (cached) {
      servicesMemoryCache = { data: cached, timestamp: Date.now() };
      return cached;
    }
    if (servicesInFlight) return servicesInFlight;
  }

  servicesInFlight = apiClient
    .get<ApiResponse<Service[]>>("/services")
    .then((res) => {
      const list = res.data.data;
      servicesMemoryCache = writeCache(SERVICES_CACHE_KEY, list);
      return list;
    })
    .finally(() => {
      servicesInFlight = null;
    });

  return servicesInFlight;
};

/**
 * Get all active therapists (authenticated — cached in memory & sessionStorage).
 */
export const getTherapists = async (forceRefresh = false): Promise<Therapist[]> => {
  if (!forceRefresh) {
    const cached = readCache(therapistsMemoryCache, THERAPISTS_CACHE_KEY);
    if (cached) {
      therapistsMemoryCache = { data: cached, timestamp: Date.now() };
      return cached;
    }
    if (therapistsInFlight) return therapistsInFlight;
  }

  therapistsInFlight = apiClient
    .get<ApiResponse<Therapist[]>>("/therapists")
    .then((res) => {
      const list = res.data.data;
      therapistsMemoryCache = writeCache(THERAPISTS_CACHE_KEY, list);
      return list;
    })
    .finally(() => {
      therapistsInFlight = null;
    });

  return therapistsInFlight;
};

/**
 * Get personalized service recommendations for logged-in customer (CBF).
 * Returns top-N services with similarity_score. is_cold_start = true if no history.
 */
export const getRecommendations = async (topN = 3): Promise<RecommendationResponse> => {
  const res = await apiClient.get<RecommendationResponse>(`/recommendations?top=${topN}`);
  return res.data;
};

// ─── Admin Service CRUD ───────────────────────────────────────────────────────

export const adminGetServices = async (): Promise<Service[]> => {
  const res = await apiClient.get<ApiResponse<Service[]>>("/admin/services");
  return res.data.data;
};

export const adminGetService = async (id: number): Promise<Service> => {
  const res = await apiClient.get<ApiResponse<Service>>(`/admin/services/${id}`);
  return res.data.data;
};

export const adminCreateService = async (
  payload: Omit<Service, "id" | "similarity_score" | "created_at" | "updated_at"> & {
    similarity_score?: number | null;
  }
): Promise<Service> => {
  const res = await apiClient.post<ApiResponse<Service>>("/admin/services", payload);
  invalidateServicesCache();
  return res.data.data;
};

export const adminUpdateService = async (
  id: number,
  payload: Partial<Omit<Service, "id" | "created_at" | "updated_at">>
): Promise<Service> => {
  const res = await apiClient.put<ApiResponse<Service>>(`/admin/services/${id}`, payload);
  invalidateServicesCache();
  return res.data.data;
};

export const adminDeleteService = async (id: number): Promise<void> => {
  await apiClient.delete(`/admin/services/${id}`);
  invalidateServicesCache();
};

// ─── Admin Therapist CRUD ─────────────────────────────────────────────────────

export const adminGetTherapists = async (): Promise<Therapist[]> => {
  const res = await apiClient.get<ApiResponse<Therapist[]>>("/admin/therapists");
  return res.data.data;
};

export const adminCreateTherapist = async (
  payload: Omit<Therapist, "id" | "created_at" | "updated_at">
): Promise<Therapist> => {
  const res = await apiClient.post<ApiResponse<Therapist>>("/admin/therapists", payload);
  invalidateTherapistsCache();
  return res.data.data;
};

export const adminUpdateTherapist = async (
  id: number,
  payload: Partial<Omit<Therapist, "id" | "created_at" | "updated_at">>
): Promise<Therapist> => {
  const res = await apiClient.put<ApiResponse<Therapist>>(`/admin/therapists/${id}`, payload);
  invalidateTherapistsCache();
  return res.data.data;
};

export const adminDeleteTherapist = async (id: number): Promise<void> => {
  await apiClient.delete(`/admin/therapists/${id}`);
  invalidateTherapistsCache();
};
