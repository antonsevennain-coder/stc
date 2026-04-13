import React from 'react';
import { Bell, X } from 'lucide-react';

export default function ModuleNotificationCenter({
  scopeAttribute,
  unreadCount,
  hasPulse = false,
  activeIconClassName,
  idleIconClassName,
  ringClassName,
  buttonClassName,
  indicatorClassName,
  pulseClassName,
  buttonLabel,
  isOpen,
  onToggle,
  onClose,
  headerEyebrow,
  headerTitle,
  items,
  onClear,
  onOpenItem,
  getItemMeta,
  getItemActionLabel,
  emptyTitle,
  emptyDescription,
}) {
  const scopeAttributes = scopeAttribute
    ? { [`data-${scopeAttribute}-notification-center`]: 'true' }
    : {};

  return (
    <div className="relative flex items-center justify-end" {...scopeAttributes}>
      <button
        type="button"
        onClick={onToggle}
        className={`inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-white/15 ${buttonClassName || ''}`}
      >
        <span className="relative inline-flex">
          {unreadCount > 0 && hasPulse && <span className={`absolute -inset-1 rounded-full animate-ping ${pulseClassName || 'border border-rose-300/70 bg-rose-200/25'}`} />}
          <Bell className={`h-4 w-4 ${unreadCount > 0 ? activeIconClassName : idleIconClassName}`} />
          {unreadCount > 0 && <span className={`absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-300 ring-2 ${ringClassName} ${indicatorClassName || ''} ${hasPulse ? 'animate-pulse' : ''}`} />}
        </span>
        <span>{buttonLabel}</span>
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full z-30 mt-3 flex max-h-[min(80vh,32rem)] w-[min(92vw,360px)] flex-col rounded-3xl border border-slate-200 bg-white p-4 text-slate-800 shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{headerEyebrow}</p>
              <p className="mt-1 text-sm font-black text-slate-900">{headerTitle}</p>
            </div>
            <div className="flex items-center gap-2">
              {items.length > 0 && (
                <button type="button" onClick={onClear} className="rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600 transition-colors hover:bg-slate-50">
                  Bersihkan
                </button>
              )}
              <button type="button" onClick={onClose} className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-2 overscroll-contain">
            {items.length > 0 ? items.map((item) => {
              const itemMeta = getItemMeta(item);
              const ItemIcon = itemMeta.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className={`w-full rounded-2xl border px-3.5 py-3 text-left transition-colors ${itemMeta.cardClass}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`rounded-xl p-2 ${itemMeta.iconBadgeClass}`}>
                      <ItemIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-[0.18em] ${itemMeta.badgeClass}`}>{itemMeta.label}</span>
                        <span className="text-[11px] text-slate-500">{item.createdAt}</span>
                      </div>
                      <p className="mt-2 text-sm font-medium leading-relaxed text-slate-800">{item.message || item.description}</p>
                      <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">{getItemActionLabel(item)}</p>
                    </div>
                  </div>
                </button>
              );
            }) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center">
                <Bell className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-bold text-slate-700">{emptyTitle}</p>
                <p className="mt-1 text-xs text-slate-500">{emptyDescription}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}