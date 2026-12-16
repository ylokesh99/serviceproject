import type { WorkerCategory } from "@/types";

export interface CategoryMeta {
  name: WorkerCategory;
  slug: string;
  description: string;
  typicalWage: string;
  iconName:
    | "Zap"
    | "Droplets"
    | "Hammer"
    | "Paintbrush"
    | "HardHat"
    | "BrickWall"
    | "Flame"
    | "Sparkles"
    | "Wind"
    | "Wrench"
    | "Trees"
    | "Package"
    | "Users";
  accentBg: string;
  accentText: string;
}

export const WORKER_CATEGORIES: CategoryMeta[] = [
  {
    name: "Electricians",
    slug: "electricians",
    description: "Wiring, MCB repairs, ceiling fans, inverter & switchboard setup",
    typicalWage: "₹350–₹900",
    iconName: "Zap",
    accentBg: "bg-amber-50",
    accentText: "text-amber-600",
  },
  {
    name: "Plumbers",
    slug: "plumbers",
    description: "Pipe leaks, tap fitting, bathroom & motor pump repairs",
    typicalWage: "₹300–₹850",
    iconName: "Droplets",
    accentBg: "bg-sky-50",
    accentText: "text-sky-600",
  },
  {
    name: "Carpenters",
    slug: "carpenters",
    description: "Furniture repair, doors, wardrobes, modular fittings & locks",
    typicalWage: "₹400–₹1,100",
    iconName: "Hammer",
    accentBg: "bg-orange-50",
    accentText: "text-orange-600",
  },
  {
    name: "Painters",
    slug: "painters",
    description: "Interior & exterior painting, wall putty, waterproofing",
    typicalWage: "₹700–₹1,000",
    iconName: "Paintbrush",
    accentBg: "bg-indigo-50",
    accentText: "text-indigo-600",
  },
  {
    name: "Construction Workers",
    slug: "construction-workers",
    description: "Site work, concrete mixing, renovation & heavy assistance",
    typicalWage: "₹600–₹850",
    iconName: "HardHat",
    accentBg: "bg-yellow-50",
    accentText: "text-yellow-700",
  },
  {
    name: "Masons",
    slug: "masons",
    description: "Brickwork, plastering, tiling, flooring & compound walls",
    typicalWage: "₹850–₹1,200",
    iconName: "BrickWall",
    accentBg: "bg-rose-50",
    accentText: "text-rose-600",
  },
  {
    name: "Welders",
    slug: "welders",
    description: "Gate fabrication, window grills, steel railings & arc welding",
    typicalWage: "₹800–₹1,200",
    iconName: "Flame",
    accentBg: "bg-red-50",
    accentText: "text-red-600",
  },
  {
    name: "House Cleaners",
    slug: "house-cleaners",
    description: "Deep home cleaning, kitchen, bathroom & move-in sanitization",
    typicalWage: "₹250–₹700",
    iconName: "Sparkles",
    accentBg: "bg-emerald-50",
    accentText: "text-emerald-600",
  },
  {
    name: "AC Technicians",
    slug: "ac-technicians",
    description: "Split/window AC servicing, gas refilling & cooling diagnostics",
    typicalWage: "₹450–₹1,200",
    iconName: "Wind",
    accentBg: "bg-cyan-50",
    accentText: "text-cyan-600",
  },
  {
    name: "Mechanics",
    slug: "mechanics",
    description: "Two-wheeler & car doorstep breakdown repair, servicing",
    typicalWage: "₹350–₹950",
    iconName: "Wrench",
    accentBg: "bg-slate-100",
    accentText: "text-slate-700",
  },
  {
    name: "Gardeners",
    slug: "gardeners",
    description: "Lawn trimming, terrace gardens, pruning & plant maintenance",
    typicalWage: "₹550–₹800",
    iconName: "Trees",
    accentBg: "bg-green-50",
    accentText: "text-green-700",
  },
  {
    name: "Delivery Helpers",
    slug: "delivery-helpers",
    description: "Shifting luggage, furniture loading, local parcel & tempo help",
    typicalWage: "₹500–₹800",
    iconName: "Package",
    accentBg: "bg-blue-50",
    accentText: "text-blue-700",
  },
  {
    name: "General Labourers",
    slug: "general-labourers",
    description: "Loading/unloading, warehouse help, event setup & daily errands",
    typicalWage: "₹500–₹750",
    iconName: "Users",
    accentBg: "bg-violet-50",
    accentText: "text-violet-600",
  },
];
