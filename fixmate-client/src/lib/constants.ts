import {
  AirVent,
  CookingPot,
  Droplets,
  Laptop,
  Refrigerator,
  Smartphone,
  Tv,
  WashingMachine,
  type LucideIcon,
} from "lucide-react";

export const SERVICE_CATEGORIES: { name: string; icon: LucideIcon; blurb: string }[] = [
  { name: "Air Conditioner", icon: AirVent, blurb: "Cooling, servicing, gas refill" },
  { name: "Refrigerator", icon: Refrigerator, blurb: "Cooling issues, leaks, noise" },
  { name: "Washing Machine", icon: WashingMachine, blurb: "Drainage, spinning, control boards" },
  { name: "Television", icon: Tv, blurb: "Display, sound and smart TV fixes" },
  { name: "Laptop", icon: Laptop, blurb: "Screen, battery, keyboard, software" },
  { name: "Smartphone", icon: Smartphone, blurb: "Screens, batteries, charging ports" },
  { name: "Kitchen Appliance", icon: CookingPot, blurb: "Microwave, oven, blender repairs" },
  { name: "Water Purifier", icon: Droplets, blurb: "Filters, pumps and servicing" },
];

export const CATEGORY_NAMES = SERVICE_CATEGORIES.map((category) => category.name);

export const SERVICE_SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "title_asc", label: "Title: A to Z" },
] as const;

export const PAGE_SIZE = 9;
export const DASHBOARD_PAGE_SIZE = 10;

export const BOOKING_STATUS_OPTIONS = [
  { value: "requested", label: "Requested" },
  { value: "accepted", label: "Accepted" },
  { value: "in-progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
] as const;

export const ACTIVE_BOOKING_STATUSES = ["requested", "accepted", "in-progress"] as const;

export const ROLES = ["customer", "technician", "admin"] as const;

export const ROLE_LABEL = {
  customer: "Customer",
  technician: "Technician",
  admin: "Admin",
} as const;
