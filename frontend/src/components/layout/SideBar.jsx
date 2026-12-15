import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BrandHeader } from './BrandHeader.jsx';
import { NAV_CONFIG } from '../../config/navConfig.js';
import { getMenuType, getHomePath } from '../../config/menuHelper.js';
import { selectUser } from '../../store/AuthSlice.js';
import { MENU_TYPES } from '../../constants/menuTypes.js';
import { useHasUnread } from '../../features/messages/useHasUnread.js';

export default function Sidebar({ open, onClose }) {
  const user = useSelector(selectUser);
  const menuType = getMenuType(user);
  const items = NAV_CONFIG[menuType] ?? [];

  const hasUnread = useHasUnread();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-sidebar flex-col gap-4 border-r border-line bg-page p-3 shadow-float transition-transform lg:static lg:translate-x-0 lg:shadow-none ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <BrandHeader size="sm" to={getHomePath(user)} />

        <nav className="flex flex-col gap-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-control px-3 py-2 text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-line ${
                    isActive
                      ? 'bg-accent-soft font-medium text-accent-ink'
                      : 'text-ink-soft hover:bg-surface'
                  }`
                }
              >
                <Icon size={18} stroke={1.75} />
                <span>{item.label}</span>
                {/* {item.badgeKey === 'pendingLsps' && pendingCount > 0 && (
                  <span className="ml-auto rounded-full bg-danger px-1.5 text-caption text-white">
                    {pendingCount}
                  </span>
                )} */}
                {item.id === 'messages' && hasUnread && (
                  <>
                    <span className="ml-auto h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                    <span className="sr-only">New messages</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
