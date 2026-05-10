import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  HiHome, HiSearch, HiMoon, HiSun, HiLogout, HiUser,
  HiChat, HiPhotograph, HiPlusCircle, HiBell,
} from 'react-icons/hi';
import { logout } from '../../redux/slices/authSlice.js';
import { toggleDarkMode, setCreatePostOpen } from '../../redux/slices/uiSlice.js';
import api from '../../services/api.js';
import toast from 'react-hot-toast';

export default function Sidebar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);
  const { darkMode } = useSelector(s => s.ui);
  const { unreadCount } = useSelector(s => s.notifications);
  const { refreshToken } = useSelector(s => s.auth);

  const handleLogout = async () => {
    try { await api.post('/auth/logout', { refreshToken }); } catch {}
    dispatch(logout());
    navigate('/login');
    toast.success('Logged out');
  };

  const navItems = [
    { to: '/', icon: HiHome, label: 'Home' },
    { to: '/explore', icon: HiSearch, label: 'Explore' },
    { to: '/chat', icon: HiChat, label: 'Messages' },
  ];

  return (
    <aside className="fixed left-0 top-0 h-full w-64 xl:w-72 bg-white dark:bg-slate-800 border-r border-slate-100 dark:border-slate-700 hidden md:flex flex-col z-30 shadow-sm">
      {/* Logo */}
      <div className="p-6 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-400 to-purple-500 flex items-center justify-center shadow-md">
            <HiPhotograph className="text-white text-lg" />
          </div>
          <span className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Vibe</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Icon className="text-xl flex-shrink-0" />
            <span className="text-sm font-semibold">{label}</span>
            {label === 'Messages' && unreadCount > 0 && (
              <span className="ml-auto bg-brand-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </NavLink>
        ))}

        {/* Create Post */}
        <button onClick={() => dispatch(setCreatePostOpen(true))} className="nav-link w-full text-left">
          <HiPlusCircle className="text-xl flex-shrink-0" />
          <span className="text-sm font-semibold">Create Post</span>
        </button>

        {/* Profile */}
        {user && (
          <NavLink to={`/profile/${user.username}`} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <div className="w-6 h-6 rounded-full overflow-hidden flex-shrink-0">
              {user.avatar?.url
                ? <img src={user.avatar.url} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full bg-gradient-to-br from-brand-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                    {user.username?.[0]?.toUpperCase()}
                  </div>
              }
            </div>
            <span className="text-sm font-semibold truncate">Profile</span>
          </NavLink>
        )}
      </nav>

      {/* Bottom Actions */}
      <div className="px-3 py-4 border-t border-slate-100 dark:border-slate-700 space-y-1">
        <button onClick={() => dispatch(toggleDarkMode())} className="nav-link w-full text-left">
          {darkMode ? <HiSun className="text-xl text-yellow-400" /> : <HiMoon className="text-xl" />}
          <span className="text-sm font-semibold">{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <button onClick={handleLogout} className="nav-link w-full text-left text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10">
          <HiLogout className="text-xl" />
          <span className="text-sm font-semibold">Logout</span>
        </button>
      </div>

      {/* User Profile Mini */}
      {user && (
        <div className="px-4 py-4 border-t border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0">
              {user.avatar?.url
                ? <img src={user.avatar.url} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full bg-gradient-to-br from-brand-400 to-purple-500 flex items-center justify-center text-white text-sm font-bold">
                    {user.username?.[0]?.toUpperCase()}
                  </div>
              }
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{user.fullName || user.username}</p>
              <p className="text-xs text-slate-400 truncate">@{user.username}</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
