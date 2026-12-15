import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './SideBar.jsx';
import Topbar from './TopBar.jsx'; 
import SocketBridge from '../../app/SocketBridge';
export default function Shell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-surface text-ink">
      <SocketBridge />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
