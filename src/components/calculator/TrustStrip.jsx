/**
 * Four compliance-safe trust highlight cards displayed below the calculator form.
 */
import { ShieldCheck, Lock, FileCheck2, CalendarCheck2 } from 'lucide-react';

export function TrustStrip() {
  const items = [
    {
      icon: ShieldCheck,
      title: 'Govt.-Backed Safety',
      subtitle: 'Backed by Govt. of India small savings rules',
    },
    {
      icon: Lock,
      title: 'Zero Market Risk',
      subtitle: 'No stock market ups and downs; rates set by Ministry of Finance',
    },
    {
      icon: FileCheck2,
      title: 'Tax-Saving Options',
      subtitle: 'Includes 80C & tax-free EEE schemes where eligible',
    },
    {
      icon: CalendarCheck2,
      title: 'Official Quarterly Rates',
      subtitle: 'Synced to latest Ministry of Finance notified rates',
    },
  ];

  return (
    <section
      aria-label="Key planning highlights"
      className="mx-auto grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {items.map(({ icon: Icon, title, subtitle }) => (
        <div
          key={title}
          className="flex items-start gap-3 rounded-2xl border border-[#E5DFCE] bg-white p-4 shadow-2xs"
        >
          <span
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EDF6F3] text-[#0B3B34]"
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#0B3B34]">{title}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-[#3D5C56]">{subtitle}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
