/**
 * Collapsed drawer listing schemes that are currently ineligible for the user
 * or pending official rate verification, along with plain-English reasons.
 * Never ranked above eligible options.
 */
import { useState } from 'react';
import { ChevronDown, Ban } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function IneligibleDrawer({ ineligibleSchemes = [] }) {
  const [open, setOpen] = useState(false);

  if (!ineligibleSchemes.length) return null;

  return (
    <section
      aria-label="Ineligible schemes"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="ineligible-schemes-list"
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50 cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <Ban className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span className="text-sm font-extrabold text-slate-800">
            Not available for you (and why)
          </span>
          <Badge variant="slate">{ineligibleSchemes.length}</Badge>
        </div>

        <ChevronDown
          className={cn(
            'h-4 w-4 text-slate-500 transition-transform duration-200',
            open && 'rotate-180 text-slate-900'
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id="ineligible-schemes-list"
          className="divide-y divide-slate-100 border-t border-slate-100 px-5 py-2"
        >
          {ineligibleSchemes.map(({ scheme, reasons }) => (
            <div key={scheme.id} className="py-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-extrabold text-slate-900">{scheme.name}</p>
                <Badge variant="outline" className="text-[10px]">
                  {scheme.category}
                </Badge>
                {scheme.needs_verification && (
                  <Badge variant="amber" className="text-[10px]">
                    Rate Pending Verification
                  </Badge>
                )}
              </div>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                {reasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
