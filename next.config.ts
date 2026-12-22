import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  serverExternalPackages: ["pdfkit", "exceljs"],
  outputFileTracingIncludes: {
    "/api/management/bookings/*/invoice": ["./assets/invoice-fonts/**/*"],
  },
  experimental: { authInterrupts: true },
};
export default config;
