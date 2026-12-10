import { paths } from '@/lib/paths';
import type { CSSProperties } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useI18n } from '@/app/providers/I18nProvider';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { IconButton } from '@/components/ui/button';
import { navItemClass } from '@/components/ui/button-styles';
import { cn } from '@/lib/cn';
import { NavIcon, type NavIconName } from './nav-icons';
import { SidebarResizer } from './SidebarResizer';
import { COLLAPSED_WIDTH, useSidebarSize } from './use-sidebar-size';

export interface SidebarItem {
  to: string;
  label: string;
  end: boolean;
  icon: NavIconName;
}

export interface WorkspaceSidebarProps {
  organizationName: string;
  items: SidebarItem[];
  platformLabel?: string;
}

/**
 * Brand and sections. A column on the left that can be folded to icons and resized; a
 * scrollable strip on small screens, where neither applies.
 */
export function WorkspaceSidebar(props: WorkspaceSidebarProps): JSX.Element {
  const { t } = useI18n();
  const { width, collapsed, setWidth, toggle } = useSidebarSize();
  const text = cn(collapsed && 'md:sr-only');
  const toggleLabel = collapsed ? t('sidebar.expand') : t('sidebar.collapse');

  return (
    <aside
      style={{ '--sidebar-width': `${collapsed ? COLLAPSED_WIDTH : width}px` } as CSSProperties}
      className="relative flex shrink-0 items-center gap-3 border-b border-line bg-brand-surface px-4 py-3 md:sticky md:top-0 md:h-screen md:w-[var(--sidebar-width)] md:flex-col md:items-stretch md:gap-6 md:border-b-0 md:border-r md:py-6"
    >
      <div className={cn('flex min-w-0 shrink-0 items-center gap-3', collapsed && 'md:flex-col')}>
        <BrandLogo avatar />
        <span className={cn('hidden min-w-0 flex-1 truncate text-sm font-semibold text-brand-text md:block', text)}>
          {props.organizationName}
        </span>
        <IconButton label={toggleLabel} aria-expanded={!collapsed} className="hidden md:inline-flex" onClick={toggle}>
          <svg viewBox="0 0 24 24" className={cn('h-5 w-5 transition-transform', collapsed && 'rotate-180')} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </IconButton>
      </div>

      <nav aria-label="Workspace" className="min-w-0 flex-1 overflow-x-auto md:overflow-y-auto md:overflow-x-hidden">
        <ul className="flex gap-1 md:flex-col">
          {props.items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) => navItemClass(isActive, collapsed ? 'md:justify-center md:px-0' : undefined)}
              >
                <NavIcon name={item.icon} />
                <span className={cn('truncate', text)}>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {props.platformLabel ? (
        <Link
          to={paths.platform}
          title={props.platformLabel}
          className={cn('flex shrink-0 items-center gap-2 rounded-brand border border-control px-3 py-2 text-xs font-semibold text-brand-link hover:bg-primary-soft', collapsed && 'md:justify-center md:px-0')}
        >
          <NavIcon name="access" />
          <span className={text}>{props.platformLabel}</span>
        </Link>
      ) : null}

      {collapsed ? null : <SidebarResizer width={width} onResize={setWidth} label={t('sidebar.resize')} />}
    </aside>
  );
}
