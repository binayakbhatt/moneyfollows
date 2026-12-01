/**
 * Four compliance-safe trust highlight cards displayed below the calculator form.
 * Uses matched PSU & Private Bank peer comparisons (never a hardcoded 6.05% FD number).
 */
import { ShieldCheck, Lock, FileCheck2, TrendingUp } from 'lucide-react';

export function TrustStrip({ topPlan, hasSubmitted }) {
  const primaryPeer = topPlan?.smartBenchmarks?.primary;
  const beatsPeer = Boolean(
    hasSubmitted &&
      primaryPeer &&
      (topPlan?.finalMaturityValue || 0) > (primaryPeer.value || 0)
  );

  const fourthCard = hasSubmitted
    ? beatsPeer
      ? {
          title: 'Ahead of Bank Peer',
          subtitle: `Outperforms ${primaryPeer.label} over the same time frame`,
          highlight: true,
        }
      : {
          title: 'Fair Bank Comparison',
          subtitle: primaryPeer
            ? `Checked fairly against ${primaryPeer.label}`
            : 'Checked fairly against PSU & Private Bank rates',
          highlight: false,
        }
    : {
        title: 'PSU & Private Bank Check',
        subtitle: 'Every plan compared fairly against leading bank rates',
        highlight: false,
      };

  const items = [
    {
      icon: ShieldCheck,
      title: 'Govt.-Backed Safety',
      subtitle: 'Backed by Govt. of India small savings rules',
      highlight: false,
    },
    {
      icon: Lock,
      title: 'Zero Market Risk',
      subtitle: 'No stock market ups and downs; rates set by Ministry of Finance',
      highlight: false,
    },
    {
      icon: FileCheck2,
      title: 'Tax-Saving Options',
      subtitle: 'Includes 80C & tax-free EEE schemes where eligible',
      highlight: false,
    },
    {
      icon: TrendingUp,
      ...fourthCard,
    },
  ];

  return (
    <section
      aria-label="Key planning highlights"
      className="mx-auto grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {items.map(({ icon: Icon, title, subtitle, highlight }) => (
        <div
          key={title}
          className={`flex items-start gap-3 rounded-2xl border p-4 shadow-2xs transition-colors ${
            highlight
              ? 'border-[#F2B134] bg-[#FEF6E4]'
              : 'border-[#E5DFCE] bg-white'
          }`}
        >
          <span
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
              highlight
                ? 'bg-[#0B3B34] text-[#F2B134]'
                : 'bg-[#EDF6F3] text-[#0B3B34]'
            }`}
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
