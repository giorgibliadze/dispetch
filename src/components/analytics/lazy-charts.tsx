"use client";
import dynamic from "next/dynamic";
const loading = () => (
  <div className="analytics-skeleton" role="status" aria-label="Loading" />
);
export const FinancialTrendChart = dynamic(
  () => import("./charts").then((m) => m.FinancialTrendChart),
  { loading, ssr: false },
);
export const BookingTrendChart = dynamic(
  () => import("./charts").then((m) => m.BookingTrendChart),
  { loading, ssr: false },
);
export const BookingStatusDonut = dynamic(
  () => import("./charts").then((m) => m.BookingStatusDonut),
  { loading, ssr: false },
);
export const BookingDemandHeatmap = dynamic(
  () => import("./charts").then((m) => m.BookingDemandHeatmap),
  { loading, ssr: false },
);
