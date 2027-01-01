import { ChevronRight, Home } from 'lucide-react';

export default function Breadcrumbs({ items = [], onNavigate }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex items-center text-xs text-slate-600">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              {index > 0 ? (
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              ) : (
                <Home className="h-3.5 w-3.5 text-[#0F2A5C]" aria-hidden="true" />
              )}
              {isLast || !item.onClick ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={isLast ? 'font-semibold text-[#0F2A5C]' : 'text-slate-600'}
                >
                  {item.label}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => (onNavigate ? onNavigate(item) : item.onClick())}
                  className="font-medium text-slate-600 hover:text-[#0F2A5C] hover:underline"
                >
                  {item.label}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
