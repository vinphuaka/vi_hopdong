import React from 'react';
import { ShoppingBag, Store, CheckCircle2 } from 'lucide-react';

const ROLES = [
  {
    value: 'BUYER',
    label: 'Bên Mua',
    subtitle: 'Bảo vệ người mua hàng',
    Icon: ShoppingBag,
  },
  {
    value: 'SELLER',
    label: 'Bên Bán',
    subtitle: 'Bảo vệ nhà cung cấp',
    Icon: Store,
  },
];

export function RoleSelector({ value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2 block text-xs font-semibold text-[#475569]">
        Vai trò của bạn
      </legend>
      <div className="grid grid-cols-2 gap-3">
        {ROLES.map(({ value: roleVal, label, subtitle, Icon }) => {
          const selected = value === roleVal;
          return (
            <button
              key={roleVal}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(roleVal)}
              className={`relative flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F] ${
                selected
                  ? 'border-[#FF751F] bg-[#FFF7ED]/70'
                  : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  selected ? 'bg-[#FF751F] text-white' : 'bg-[#F1F5F9] text-[#475569]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 pr-4">
                <div className="text-sm font-bold text-[#0F172A]">{label}</div>
                <div className="truncate text-xs text-[#64748B]">{subtitle}</div>
              </div>
              {selected ? (
                <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-[#FF751F]" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
