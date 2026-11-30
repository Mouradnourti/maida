import { CakeSlice, CookingPot, CupSoda, Flame, Sandwich, Soup } from "lucide-react";
import { cn } from "@/lib/format";

/*
 * Illustration used when a dish has no photo: a warm gradient per category with a
 * zellige-inspired pattern and an icon. A real photo (item.image) replaces it when set.
 */

const ART: Record<string, { from: string; to: string; Icon: typeof Soup }> = {
  starters: { from: "#f6c177", to: "#e8890c", Icon: Soup },
  tagines: { from: "#e9825c", to: "#a63c14", Icon: CookingPot },
  "couscous-grills": { from: "#d9b26f", to: "#8a5a1c", Icon: Flame },
  burgers: { from: "#f0a35e", to: "#b4501f", Icon: Sandwich },
  desserts: { from: "#f2b8a2", to: "#c2577a", Icon: CakeSlice },
  drinks: { from: "#9cc48a", to: "#3f5a2a", Icon: CupSoda },
};

export function DishArt({ category, image, name, className, iconSize = 40 }: {
  category: string; image?: string | null; name: string; className?: string; iconSize?: number;
}) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt={name} className={cn("object-cover", className)} loading="lazy" />;
  }
  const art = ART[category] ?? ART.starters;
  const { Icon } = art;
  return (
    <div
      role="img"
      aria-label={name}
      className={cn("relative grid place-items-center overflow-hidden", className)}
      style={{ background: `linear-gradient(135deg, ${art.from}, ${art.to})` }}
    >
      <svg className="absolute inset-0 h-full w-full opacity-[0.16]" aria-hidden="true">
        <defs>
          <pattern id={`z-${category}`} width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M14 0 L18 10 L28 14 L18 18 L14 28 L10 18 L0 14 L10 10 Z" fill="white" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#z-${category})`} />
      </svg>
      <span className="relative grid place-items-center rounded-full bg-white/20 p-4 ring-1 ring-white/30 backdrop-blur-[1px]">
        <Icon size={iconSize} strokeWidth={1.5} className="text-white drop-shadow" />
      </span>
    </div>
  );
}
