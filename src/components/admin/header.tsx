'use client';

import { useAppStore } from '@/store/app-store';
import { Button } from '@/components/ui/button';
import { Menu, Bell } from 'lucide-react';

export function Header() {
  const { currentPage, setSidebarOpen } = useAppStore();

  const titles: Record<string, string> = {
    dashboard: 'Dashboard', users: 'Referred Users', 'user-detail': 'User Details',
    plans: 'Subscription Plans', withdrawals: 'Withdrawals',
    'super-dashboard': 'Super Admin Overview', 'super-schools': 'Manage Schools',
    'school-detail': 'School Details',
  };

  return (
    <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-sm border-b">
      <div className="flex items-center gap-4 h-14 px-4 md:px-6">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSidebarOpen(true)}>
          <Menu className="w-5 h-5" />
        </Button>
        <h1 className="font-semibold text-lg">{titles[currentPage] || 'Dashboard'}</h1>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full" />
          </Button>
        </div>
      </div>
    </header>
  );
}