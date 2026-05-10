import { NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { HiHome, HiSearch, HiChat, HiPlusCircle, HiUser } from 'react-icons/hi';
import { setCreatePostOpen } from '../../redux/slices/uiSlice.js';

export default function MobileNav() {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const { unreadCount } = useSelector(s => s.notifications);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700 flex md:hidden z-30 px-2 pb-safe">
      {[
        { to: '/', icon: HiHome, end: true },
        { to: '/explore', icon: HiSearch },
        { onClick: () => dispatch(setCreatePostOpen(true)), icon: HiPlusCircle, special: true },
        { to: '/chat', icon: HiChat, badge: unreadCount },
        { to: user ? `/profile/${user.username}` : '/login', icon: HiUser },
      ].map((item, i) => {
        const Icon = item.icon;
        if (item.onClick) {
          return (
            <button key={i} onClick={item.onClick} className="flex-1 flex flex-col items-center justify-center py-3">
              <Icon className="text-2xl text-brand-500" />
            </button>
          );
        }
        return (
          <NavLink key={i} to={item.to} end={item.end} className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center py-3 relative ${isActive ? 'text-brand-500' : 'text-slate-400'}`
          }>
            <Icon className="text-2xl" />
            {item.badge > 0 && (
              <span className="absolute top-2 right-1/4 bg-brand-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                {item.badge > 9 ? '9+' : item.badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}
