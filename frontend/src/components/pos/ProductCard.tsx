import { Coffee, Croissant, Plus } from "lucide-react";
import type { MenuItem } from "../../types/menu";
import { formatUsd } from "../../utils/formatCurrency";

interface Props {
  item: MenuItem;
  onAdd: (item: MenuItem) => void;
}

export default function ProductCard({ item, onAdd }: Props) {
  const Icon = item.item_type === "drink" ? Coffee : Croissant;

  return (
    <button
      className="group cursor-pointer overflow-hidden rounded-3xl border border-latte bg-white p-3 text-left transition sm:p-4 duration-200 enabled:hover:-translate-y-1 enabled:hover:border-coffee enabled:hover:shadow-lg enabled:hover:shadow-coffee/10 enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
      onClick={() => onAdd(item)}
      disabled={!item.is_available}
    >
      {item.picture_url ? (
        <img
          className="h-24 w-full object-contain sm:h-32 transition-transform duration-300 group-enabled:group-hover:scale-105"
          src={item.picture_url}
          alt=""
        />
      ) : (
        <span className="grid h-24 place-items-center text-coffee sm:h-32 transition-transform duration-300 group-enabled:group-hover:scale-110">
          <Icon className="size-12 sm:size-16" strokeWidth={1.25} aria-hidden />
        </span>
      )}

      <span className="mt-3 flex items-end justify-between gap-2">
        <span>
          <span className="block text-sm leading-tight font-bold sm:text-base">
            {item.name}
          </span>
          <span className="mt-0.5 block text-sm sm:text-base">
            {item.is_available ? formatUsd(item.base_price) : "Sold out"}
          </span>
        </span>
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-coffee sm:size-11 transition duration-200 group-enabled:group-hover:rotate-90 group-enabled:group-hover:bg-coffee group-enabled:group-hover:text-white">
          <Plus size={20} aria-hidden />
        </span>
      </span>
    </button>
  );
}
