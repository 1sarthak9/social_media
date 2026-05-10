import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import MobileNav from './MobileNav.jsx';
import RightPanel from './RightPanel.jsx';
import CreatePostModal from '../post/CreatePostModal.jsx';
import { useSelector } from 'react-redux';

export default function MainLayout() {
  const { createPostOpen } = useSelector(s => s.ui);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex">
      {/* Left Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main className="flex-1 ml-0 md:ml-64 xl:ml-72 mr-0 xl:mr-80 min-h-screen">
        <div className="max-w-2xl mx-auto px-4 py-6 pb-24 md:pb-6">
          <Outlet />
        </div>
      </main>

      {/* Right Panel */}
      <RightPanel />

      {/* Mobile Bottom Nav */}
      <MobileNav />

      {/* Create Post Modal */}
      {createPostOpen && <CreatePostModal />}
    </div>
  );
}
