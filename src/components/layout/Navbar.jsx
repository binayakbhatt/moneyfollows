/**
 * Sticky global navigation bar using the warm cream & deep forest brand identity.
 * Displays only public educational strategy & scheme reference routes.
 * Internal Catalog Control Desk is intentionally omitted from public navigation.
 */
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Calculator, BookOpen, Sliders, FileText, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  {
    to: '/',
    label: 'Smart Return Maximizer',
    icon: Calculator,
    end: true,
  },
  {
    to: '/schemes',
    label: 'Explore Schemes & Policies',
    icon: BookOpen,
  },
  {
    to: '/create-strategy',
    label: 'Create Own Strategy',
    icon: Sliders,
  },
  {
    to: '/blog',
    label: 'Strategy Blog',
    icon: FileText,
  },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E5DFCE] bg-[#FAF7EE]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-4 sm:px-6">
        <NavLink
          to="/"
          className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3B34]"
          aria-label="moneyfollows.com Home"
        >
          <BrandLogo />
        </NavLink>

        <nav aria-label="Primary Navigation" className="hidden items-center gap-1.5 md:flex">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors',
                  isActive
                    ? 'bg-[#0B3B34] text-[#FAF7EE] shadow-xs'
                    : 'text-[#3D5C56] hover:bg-[#EFEAD8] hover:text-[#0B3B34]'
                )
              }
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-sheet"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DFCE] bg-white text-[#0B3B34] hover:bg-[#F2EDE0] md:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden">
          <div
            className="fixed inset-0 top-[68px] z-30 bg-[#0B3B34]/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <nav
            id="mobile-nav-sheet"
            aria-label="Mobile Navigation"
            className="relative z-40 border-b border-[#E5DFCE] bg-[#FAF7EE] px-4 py-4 shadow-lg"
          >
            <div className="flex flex-col gap-1.5">
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-colors',
                      isActive
                        ? 'bg-[#0B3B34] text-[#FAF7EE]'
                        : 'text-[#3D5C56] hover:bg-[#EFEAD8] hover:text-[#0B3B34]'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
