import {
  CarFront,
  ChartColumn,
  ClipboardList,
  ClipboardPlus,
  History,
  IdCard,
  LayoutDashboard,
  MessagesSquare,
  Settings,
  Tags,
  Truck,
  UserCheck,
  UserRound,
  UsersRound,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { heroCopy, type HeroCopyKey } from "@/lib/hero-copy";
import type { Locale } from "@/lib/platform-i18n";

type Entry = [LucideIcon, HeroCopyKey];

const management: Record<string, Entry> = {
  dashboard: [LayoutDashboard, "dashboardIntro"],
  bookings: [ClipboardList, "bookingsIntro"],
  "contact-messages": [MessagesSquare, "contactMessagesIntro"],
  drivers: [Truck, "driversIntro2"],
  customers: [UsersRound, "customersIntro"],
  prices: [Tags, "pricesIntro"],
  services: [Wrench, "servicesIntro"],
  finance: [Wallet, "financeIntro"],
  analytics: [ChartColumn, "dashboardIntro"],
  employees: [IdCard, "employeesIntro"],
  "vehicle-categories": [CarFront, "vehicleCategoriesIntro"],
  settings: [Settings, "settingsIntro"],
  audit: [History, "auditIntro"],
  "registered-customers": [UserCheck, "registeredCustomersIntro"],
};
const records: Record<string, Entry> = {
  bookings: [ClipboardList, "bookingRecordIntro"],
  drivers: [Truck, "driverRecordIntro"],
  customers: [UserRound, "customerRecordIntro"],
  "registered-customers": [UserCheck, "registeredCustomerRecordIntro"],
};
const driver: Record<string, Entry> = {
  dashboard: [LayoutDashboard, "driverDashboardIntro"],
  bookings: [ClipboardList, "driverBookingsIntro"],
  profile: [UserRound, "driverProfileIntro"],
  settings: [Settings, "driverSettingsIntro"],
};

/** Icon and short description for a workspace section's page banner. */
export function sectionHero(
  area: "management" | "driver",
  section: string,
  id: string | undefined,
  language: Locale,
) {
  const entry =
    area === "driver"
      ? id
        ? records.bookings
        : driver[section]
      : id === "new"
        ? ([ClipboardPlus, "bookingNewIntro"] as Entry)
        : id
          ? records[section]
          : management[section];
  if (!entry) return {};
  const [Icon, key] = entry;
  return {
    icon: <Icon size={22} strokeWidth={1.8} aria-hidden="true" />,
    description: heroCopy(language)(key),
  };
}
