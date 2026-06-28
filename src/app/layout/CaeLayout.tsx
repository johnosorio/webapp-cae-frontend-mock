import { Outlet } from 'react-router-dom';
import { SidebarProvider } from '@/components/ui/sidebar';
import { CaeSidebar } from './CaeSidebar';
import { CaeTopbar } from './CaeTopbar';

function getSidebarDefaultOpen(): boolean {
  const match = document.cookie.match(/(?:^|;\s*)sidebar_state=([^;]+)/);
  return match ? match[1] !== 'false' : true;
}

export function CaeLayout() {
  const defaultOpen = getSidebarDefaultOpen();

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <CaeSidebar />
      <div className="flex h-full w-full min-w-0 flex-col">
        <CaeTopbar />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </SidebarProvider>
  );
}
