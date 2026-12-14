import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { IconUser, IconLogout } from '@tabler/icons-react';
import Avatar from '../ui/Avatar';
import { ROUTES } from '../../constants/routes';
import { selectUser } from '../../store/AuthSlice';
import { logout } from '../../store/AuthSlice';
export default function UserMenu() {
  const user = useSelector(selectUser);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    const onEscape = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [open]);

  const handleLogout = async () => {
    try {
      await dispatch(logout()).unwrap();
      navigate('/');
    } catch (error) {
      console.error('logout error:', error);
    }
  };

  const itemClass =
    'flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-body text-ink-soft hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-line cursor-pointer';

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open user menu"
        className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-line"
      >
        <Avatar name={user?.data?.name} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-48 rounded-banner border border-line bg-surface p-1 shadow-float"
        >
          <div className="px-3 py-2 text-small text-ink-muted ">{user?.name}</div>
          <Link
            to={ROUTES.PROFILE}
            role="menuitem"
            onClick={() => setOpen(false)}
            className={itemClass}
          >
            <IconUser size={16} /> Profile
          </Link>
          <button type="button" role="menuitem" onClick={handleLogout} className={itemClass}>
            <IconLogout size={16} /> Log out
          </button>
        </div>
      )}
    </div>
  );
}
