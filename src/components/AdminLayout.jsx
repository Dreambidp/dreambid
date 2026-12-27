import { Outlet } from 'react-router-dom';
import AdminNavbar from './AdminNavbar';
import AdminBottomNavigation from './AdminBottomNavigation';

function Layout() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-midnight-900 to-midnight-950 flex flex-col">
      <AdminNavbar />
      <main
        className="flex-grow max-w-7xl w-full min-w-0 mx-auto py-4 sm:py-8 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-8 pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:px-6 lg:px-8"
      >
        <Outlet />
      </main>
      <AdminBottomNavigation />
    </div>
  );
}

export default Layout;

