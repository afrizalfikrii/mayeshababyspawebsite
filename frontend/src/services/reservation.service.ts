import apiClient from "@/lib/axios";
import type {
  ApiResponse,
  CreateReservationPayload,
  PaginatedApiResponse,
  PaginationMeta,
  Reservation,
  Review,
  SlotAvailability,
} from "@/types/api.types";

// ─── Customer ─────────────────────────────────────────────────────────────────

/**
 * Get current customer's reservations.
 */
export const getMyReservations = async (): Promise<Reservation[]> => {
  const res = await apiClient.get<ApiResponse<Reservation[]>>("/reservations");
  return res.data.data;
};

/**
 * Create a new reservation.
 */
export const createReservation = async (
  payload: CreateReservationPayload
): Promise<Reservation> => {
  const res = await apiClient.post<ApiResponse<Reservation>>("/reservations", payload);
  return res.data.data;
};

/**
 * Upload payment proof (QRIS screenshot).
 * Sends multipart/form-data.
 */
export const uploadPaymentProof = async (
  reservationId: number,
  file: File
): Promise<Reservation> => {
  const formData = new FormData();
  formData.append("payment_proof", file);

  const res = await apiClient.post<ApiResponse<Reservation>>(
    `/reservations/${reservationId}/upload-proof`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return res.data.data;
};

/**
 * Customer: Reschedule active reservation to a new date and start time.
 */
export const customerRescheduleReservation = async (
  reservationId: number,
  payload: { reservation_date: string; start_time: string; notes?: string }
): Promise<Reservation> => {
  const res = await apiClient.post<ApiResponse<Reservation>>(
    `/reservations/${reservationId}/reschedule`,
    payload
  );
  return res.data.data;
};

/**
 * Get slot availability for a given date and service.
 * Used to render dynamic slot buttons (available / almost full / full) in the booking form.
 */
export const getSlotAvailability = async (
  date: string,
  serviceId: number
): Promise<SlotAvailability> => {
  const res = await apiClient.get<ApiResponse<SlotAvailability>>("/slot-availability", {
    params: { date, service_id: serviceId },
  });
  return res.data.data;
};

// ─── Admin ────────────────────────────────────────────────────────────────────

/**
 * Fetch one paginated page of reservations (admin). Optional filters: status, date, page, per_page.
 */
export const adminGetReservationsPage = async (filters?: {
  status?: string;
  date?: string;
  page?: number;
  per_page?: number;
}): Promise<{ items: Reservation[]; meta: PaginationMeta }> => {
  const res = await apiClient.get<PaginatedApiResponse<Reservation[]>>(
    "/admin/reservations",
    { params: filters }
  );
  const items = res.data.data ?? [];
  const meta: PaginationMeta = res.data.meta ?? {
    current_page: 1,
    last_page: 1,
    per_page: items.length || 20,
    total: items.length,
  };
  return { items, meta };
};

/**
 * List all reservations (admin) across all server pages so tables, revenue stats,
 * Excel exports, and PDF print views always operate on the complete dataset.
 */
export const adminGetReservations = async (filters?: {
  status?: string;
  date?: string;
}): Promise<Reservation[]> => {
  const firstPage = await adminGetReservationsPage({
    ...filters,
    page: 1,
    per_page: 100,
  });

  if (firstPage.meta.last_page <= 1) {
    return firstPage.items;
  }

  const remainingPages = Array.from(
    { length: firstPage.meta.last_page - 1 },
    (_, idx) =>
      adminGetReservationsPage({
        ...filters,
        page: idx + 2,
        per_page: 100,
      }).then((pageRes) => pageRes.items)
  );

  const rest = await Promise.all(remainingPages);
  return [firstPage.items, ...rest].flat();
};

/**
 * Verify (confirm, cancel, or complete) a reservation by admin.
 */
export const adminVerifyReservation = async (
  reservationId: number,
  action: "confirmed" | "cancelled" | "completed"
): Promise<Reservation> => {
  const res = await apiClient.post<ApiResponse<Reservation>>(
    `/admin/reservations/${reservationId}/verify`,
    { action }
  );
  return res.data.data;
};



/**
 * Admin: Reschedule an existing reservation to a new date and time.
 * Called after admin coordinates the new schedule with the customer (e.g., via WhatsApp).
 */
export const adminRescheduleReservation = async (
  reservationId: number,
  payload: { reservation_date: string; start_time: string; notes?: string }
): Promise<Reservation> => {
  const res = await apiClient.post<ApiResponse<Reservation>>(
    `/admin/reservations/${reservationId}/reschedule`,
    payload
  );
  return res.data.data;
};

/**
 * Fetch admin summary statistics.
 */
export const adminGetStats = async (): Promise<{
  today_bookings: number;
  total_customers: number;
  completed_sessions: number;
  total_revenue: number;
}> => {
  const res = await apiClient.get<ApiResponse<any>>("/admin/stats");
  return res.data.data;
};

// Kirim ulasan/review untuk booking tertentu
export const submitReview = async (
  reservationId: number,
  payload: { rating: number; comment?: string }
): Promise<Review> => {
  const res = await apiClient.post<ApiResponse<Review>>(
    `/reservations/${reservationId}/reviews`,
    payload
  );
  return res.data.data;
};

// Ambil data ulasan terbaru untuk ditaruh di homepage
export const getPublicReviews = async (): Promise<Review[]> => {
  const res = await apiClient.get<ApiResponse<Review[]>>("/reviews");
  return res.data.data;
};
