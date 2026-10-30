import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { IconMenu2 } from '@tabler/icons-react';
import UserMenu from './UserMenu';
import { getTopbarEntry } from '../../config/topbarConfig';
import {getMenuType} from '../../config/menuHelper'
import { selectUser } from '../../store/AuthSlice';

export default function Topbar({ onMenuClick }) {
  const { pathname } = useLocation();
  const user = useSelector(selectUser);
  const menuType = getMenuType(user);

  const { title, actions } = getTopbarEntry(pathname);
  const visibleActions = actions.filter(
    (a) => !a.visibleTo || a.visibleTo.includes(menuType)
  );

  return (
    <header className="flex h-topbar shrink-0 items-center gap-3 border-b border-line bg-surface px-6">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open menu"
        className="rounded-control p-1 text-ink-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-line lg:hidden"
      >
        <IconMenu2 size={20} />
      </button>

      <h1 className="text-title text-ink">{title}</h1>

      <div className="ml-auto flex items-center gap-3">
        {visibleActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              to={action.to}
              className="inline-flex items-center gap-1.5 rounded-control bg-accent px-3 py-2 text-small font-medium text-white hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-line"
            >
              {Icon && <Icon size={16} />}
              {action.label}
            </Link>
          );
        })}
        <UserMenu />
      </div>
    </header>
  );
}