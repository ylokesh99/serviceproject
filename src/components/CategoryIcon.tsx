import React from "react";
import {
  BrickWall,
  Droplets,
  Flame,
  Hammer,
  HardHat,
  Package,
  Paintbrush,
  Sparkles,
  Trees,
  Users,
  Wind,
  Wrench,
  Zap,
} from "lucide-react";
import type { CategoryMeta } from "@/data/categories";

export function CategoryIcon({
  name,
  className = "w-6 h-6",
}: {
  name: CategoryMeta["iconName"];
  className?: string;
}) {
  switch (name) {
    case "Zap":
      return <Zap className={className} />;
    case "Droplets":
      return <Droplets className={className} />;
    case "Hammer":
      return <Hammer className={className} />;
    case "Paintbrush":
      return <Paintbrush className={className} />;
    case "HardHat":
      return <HardHat className={className} />;
    case "BrickWall":
      return <BrickWall className={className} />;
    case "Flame":
      return <Flame className={className} />;
    case "Sparkles":
      return <Sparkles className={className} />;
    case "Wind":
      return <Wind className={className} />;
    case "Wrench":
      return <Wrench className={className} />;
    case "Trees":
      return <Trees className={className} />;
    case "Package":
      return <Package className={className} />;
    case "Users":
      return <Users className={className} />;
    default:
      return <Wrench className={className} />;
  }
}
