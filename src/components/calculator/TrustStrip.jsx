/**
 * Four compliance-safe trust highlight cards displayed below the calculator form.
 * Obeys Indian financial disclosure standards: benchmark comparisons are strictly conditional,
 * and tax/sovereign statements cite exact statutory scope without blanket claims.
 */
import { ShieldCheck, Lock, FileCheck2, TrendingUp } from 'lucide-react';
import { formatPercent } from '@/lib/formatters';

export function TrustStrip({ settings, topPlan, hasSubmitted }) {
  const bankFdRate = settings?.bank_fd_general_rate ?? 6.05;
  const beatsBankFd = Boolean(hasSubmitted && topPlan?.benchmarks?.beatsBankFd);

  const fourthCard = hasSubmitted
    ? beatsBankFd
      ? {
          title: 'Higher Than Bank FD Benchmark',
          subtitle: `${formatPercent(topPlan.effectiveAnnualReturn)} vs. ${formatPercent(
            topPlan.benchmarks.bankFdRate
          )} Bank FD benchmark`,
          highlight: true,
        }
      : {
          title: 'Transparent FD Benchmark',
          subtitle: `Compared fairly against ${formatPercent(
            topPlan?.benchmarks?.bankFdRate ?? bankFdRate
          )} Bank FD`,
          highlight: false,
        }
    : {
        title: `Compared vs. ${formatPercent(bankFdRate)} Bank FD`,
        subtitle: 'Apples-to-apples check across identical horizons',
        highlight: false,
      };

  const items = [
    {
      icon: ShieldCheck,
      title: 'National Small Savings',
      subtitle: 'Backed by Govt. of India small savings rules',
      highlight: false,
    },
    {
      icon: Lock,
      title: 'Non-Market Linked',
      subtitle: 'No stock market ups and downs; rates set by Ministry of Finance',
      highlight: false,
    },
    {
      icon: FileCheck2,
      title: '80C & EEE Provisions',
      subtitle: 'Tax-saving options available; check your tax regime',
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
