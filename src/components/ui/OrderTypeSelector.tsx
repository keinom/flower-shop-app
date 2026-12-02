"use client";

import { useState } from "react";
import type { OrderType } from "@/types";
import { ORDER_TYPES, ORDER_TYPE_ICONS, ORDER_TYPE_COLORS } from "@/lib/constants";

interface OrderTypeSelectorProps {
  compact?: boolean;
  defaultValue?: OrderType;
  name?: string;
  onChange?: (type: OrderType) => void;
}

export function OrderTypeSelector({
  compact = false,
  defaultValue = "配達",
  name = "order_type",
  onChange,
}: OrderTypeSelectorProps) {
  const [selected, setSelected] = useState<OrderType>(defaultValue);

  return (
    <div>
      <input type="hidden" name={name} value={selected} />
      <div className={`grid gap-2 ${compact ? "grid-cols-4" : "grid-cols-2 sm:grid-cols-4"}`}>
        {ORDER_TYPES.map((type) => {
          const isSelected = selected === type;
          const colors = ORDER_TYPE_COLORS[type];
          return (
            <button
              key={type}
              aria-pressed={isSelected}
              type="button"
              onClick={() => { setSelected(type); onChange?.(type); }}
              className={`flex items-center gap-1.5 rounded-xl border-2 transition-all font-medium text-sm ${compact ? "min-h-11 justify-center whitespace-nowrap px-1 py-2 sm:px-2" : "flex-col px-2 py-3"} ${
                isSelected
                  ? `${colors.bg} ${colors.text} ${colors.border} shadow-sm`
                  : "bg-white text-gray-500 border-gray-200 hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              <span className={compact ? "hidden sm:inline" : "text-xl"}>{ORDER_TYPE_ICONS[type]}</span>
              <span>{type}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
