import { Coffee, Croissant, LayoutGrid } from "lucide-react";

interface Props {
  name: string;
  itemCount: number;
  soldOutCount: number;
  kind: "all" | "drink" | "food";
  selected: boolean;
  onClick: () => void;
}

const icons = { all: LayoutGrid, drink: Coffee, food: Croissant };

export default function CategoryCard({
  name,
  itemCount,
  soldOutCount,
  kind,
  selected,
  onClick,
}: Props) {
  const Icon = icons[kind];

  return (
    <button
      className={`group relative min-w-48 flex-1 cursor-pointer overflow-hidden rounded-3xl p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] ${
        selected ? "bg-coffee text-white" : "bg-white"
      }`}
      onClick={onClick}
      aria-pressed={selected}
    >
      <span
        className={`inline-block rounded-full border px-3 py-1 text-sm ${
          soldOutCount > 0
            ? "border-danger bg-danger text-white"
            : "border-current"
        }`}
      >
        {soldOutCount > 0 ? `${soldOutCount} sold out` : "Available"}
      </span>
      <span className="mt-6 block text-xl font-bold">{name}</span>
      <span className="block text-sm">
        {itemCount} {itemCount === 1 ? "item" : "items"}
      </span>
      <Icon
        className="absolute -right-3 -bottom-4 opacity-15 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
        size={104}
        aria-hidden
      />
    </button>
  );
}
