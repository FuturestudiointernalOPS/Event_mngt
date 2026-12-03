import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { tabClass } from './button-styles';

export interface TabItem {
  key: string;
  label: string;
  /** Route tab: rendered as a link. Omit for a state tab driven by `value`/`onChange`. */
  to?: string;
  end?: boolean;
}

interface TabsProps {
  items: TabItem[];
  ariaLabel: string;
  value?: string;
  onChange?: (key: string) => void;
  /** `night` for the aubergine platform header. */
  tone?: 'light' | 'night';
  className?: string;
}

/**
 * The one tab bar: events, settings, the platform console and the participant space.
 * It scrolls sideways on small screens instead of wrapping onto several lines.
 */
export function Tabs({ items, ariaLabel, value, onChange, tone = 'light', className }: TabsProps): JSX.Element {
  return (
    <nav aria-label={ariaLabel} className={cn('overflow-x-auto', tone === 'light' && 'border-b border-line', className)}>
      <ul className="flex gap-6">
        {items.map((item) => (
          <li key={item.key}>
            {item.to ? (
              <NavLink to={item.to} end={item.end} className={({ isActive }) => tabClass(isActive, tone)}>
                {item.label}
              </NavLink>
            ) : (
              <button
                type="button"
                onClick={() => onChange?.(item.key)}
                aria-current={value === item.key ? 'page' : undefined}
                className={tabClass(value === item.key, tone)}
              >
                {item.label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
