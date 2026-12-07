import { lazy, Suspense, type ComponentType } from "react";
import { createBrowserRouter } from "react-router";
import { CircleNotch as Loader2 } from "@phosphor-icons/react";
import AppShell from "./components/AppShell";
import Home from "./pages/public/Home";
import {
  RedirectIfAuth,
  RequireAdmin,
  RequireCustomer,
} from "@/components/guards/RouteGuards";

const Auth = lazy(() => import("./pages/public/Auth"));
const Booking = lazy(() => import("./pages/customer/Booking"));
const CustomerDashboard = lazy(() => import("./pages/customer/CustomerDashboard"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const BookingDetail = lazy(() => import("./pages/customer/BookingDetail"));
const PaymentSuccess = lazy(() => import("./pages/public/PaymentSuccess"));

function RouteFallback() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-6">
      <Loader2 size={28} className="animate-spin text-[#BE346E]" />
      <p className="text-xs font-medium text-[#6E5D58]">Memuat halaman...</p>
    </div>
  );
}

function withSuspense(LazyComponent: ComponentType) {
  return function SuspendedRoute() {
    return (
      <Suspense fallback={<RouteFallback />}>
        <LazyComponent />
      </Suspense>
    );
  };
}

function RootErrorBoundary() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[#FCF7F9]">
      <div className="glass-panel max-w-md w-full p-8">
        <span className="text-xs font-bold uppercase tracking-widest text-[#BE346E] block mb-2">
          Mayesha Baby Spa
        </span>
        <h2 className="text-xl font-bold text-[#3A2622] mb-2">Sedang Memuat Halaman</h2>
        <p className="text-[#6E5D58] text-sm mb-6 leading-relaxed">
          Sistem sedang memperbarui sesi Anda. Jika halaman belum terbuka otomatis, silakan klik tombol di bawah.
        </p>
        <button
          type="button"
          onClick={() => {
            window.location.href = "/dashboard";
          }}
          className="btn-primary w-full cursor-pointer"
        >
          Lanjut ke Dashboard
        </button>
      </div>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: AppShell,
    ErrorBoundary: RootErrorBoundary,
    children: [
      // ── Public ───────────────────────────────────────────────────────────
      { index: true, Component: Home },

      // ── Auth (redirect to dashboard if already logged in) ─────────────
      {
        Component: RedirectIfAuth,
        children: [
          { path: "auth", Component: withSuspense(Auth) },
        ],
      },

      // ── Customer-only routes ──────────────────────────────────────────
      {
        Component: RequireCustomer,
        children: [
          { path: "reservasi",               Component: withSuspense(Booking) },
          { path: "dashboard",               Component: withSuspense(CustomerDashboard) },
          { path: "dashboard/reservasi/:id", Component: withSuspense(BookingDetail) },
          { path: "pembayaran-sukses",       Component: withSuspense(PaymentSuccess) },
        ],
      },

      // ── Admin-only routes ─────────────────────────────────────────────
      {
        Component: RequireAdmin,
        children: [
          { path: "admin", Component: withSuspense(AdminDashboard) },
        ],
      },
    ],
  },
]);
