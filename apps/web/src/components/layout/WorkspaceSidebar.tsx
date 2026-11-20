import { Link, NavLink } from 'react-router-dom';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { cn } from '@/lib/cn';
import { NavIcon, type NavIconName } from './nav-icons';

export interface SidebarItem {
  to: string;
  label: string;
  end: boolean;
  icon: NavIconName;
}

export interface WorkspaceSidebarProps {
  organizationName: string;
  items: SidebarItem[];
  securityLabel: string;
  securityTo: string;
  signOutLabel: string;
  onSignOut: () => void;
  signingOut: boolean;
  platformLabel?: string;
  themeLabel: string;
  themeState: string;
  locale: string;
  onLocaleChange: (locale: 'fr' | 'en') => void;
}

/** Left navigation of the organiser workspace: brand, links, account actions. */
export function WorkspaceSidebar(props: WorkspaceSidebarProps): JSX.Element {
  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-line bg-brand-surface md:sticky md:top-0 md:h-screen md:w-64 md:border-b-0 md:border-r">
      <div className="flex items-center gap-3 px-5 py-5">
        <BrandLogo />
      </div>
      <p className="mx-5 mb-2 flex items-center gap-2 truncate rounded-lg bg-primary-soft px-3 py-1.5 text-xs font-semibold text-brand-link">
        {props.organizationName}
      </p>

      <nav aria-label="Workspace" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="flex gap-1 overflow-x-auto md:flex-col">
          {props.items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 whitespace-nowrap rounded-brand px-3 py-2.5 text-sm font-medium transition',
                    isActive
                      ? 'bg-brand-primary text-on-primary'
                      : 'text-muted hover:bg-primary-soft hover:text-brand-text',
                  )
                }
              >
                <NavIcon name={item.icon} />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {props.platformLabel ? (
        <Link
          to="/platform"
          className="mx-4 mb-2 flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-brand-link hover:bg-primary-soft"
        >
          <NavIcon name="access" />
          {props.platformLabel}
        </Link>
      ) : null}
      <div className="mx-4 mb-3 flex items-center justify-between rounded-lg bg-primary-soft px-3 py-2">
        <span className="flex items-center gap-2 text-xs text-muted">
          <span className="flex -space-x-1">
            <span className="h-3.5 w-3.5 rounded-full bg-brand-primary ring-2 ring-brand-surface" />
            <span className="h-3.5 w-3.5 rounded-full bg-brand-secondary ring-2 ring-brand-surface" />
            <span className="h-3.5 w-3.5 rounded-full bg-brand-accent ring-2 ring-brand-surface" />
          </span>
          {props.themeLabel}
        </span>
        <span className="text-[11px] font-semibold text-accent-strong">{props.themeState}</span>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="locale-switcher">
            Langue
          </label>
          <select
            id="locale-switcher"
            value={props.locale}
            onChange={(e) => props.onLocaleChange(e.target.value === 'en' ? 'en' : 'fr')}
            className="h-8 rounded-card border border-line bg-brand-surface px-2 text-xs"
          >
            <option value="fr">FR</option>
            <option value="en">EN</option>
          </select>
          <ThemeToggle />
          <Link to={props.securityTo} className="text-xs text-muted hover:text-brand-text hover:underline">
            {props.securityLabel}
          </Link>
        </div>
        <button
          type="button"
          onClick={props.onSignOut}
          disabled={props.signingOut}
          className="rounded-brand px-2 py-1 text-xs font-medium text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-60"
        >
          {props.signOutLabel}
        </button>
      </div>
    </aside>
  );
}
