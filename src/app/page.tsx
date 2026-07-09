'use client';

import { useEffect, useState } from 'react';
import { useAppStore, Page } from '@/store/app-store';
import { LoginPage } from '@/components/admin/login-page';
import { Sidebar } from '@/components/admin/sidebar';
import { Header } from '@/components/admin/header';
import { DashboardPage } from '@/components/admin/dashboard-page';
import { UsersListPage } from '@/components/admin/users-list-page';
import { UserDetailPage } from '@/components/admin/user-detail-page';
import { PlansPage } from '@/components/admin/plans-page';
import { WithdrawalsPage } from '@/components/admin/withdrawals-page';
import { SuperDashboardPage } from '@/components/admin/super-admin/super-dashboard-page';
import { SchoolsListPage } from '@/components/admin/super-admin/schools-list-page';
import { SchoolDetailPage } from '@/components/admin/super-admin/school-detail-page';
import { Loader2 } from 'lucide-react';
import { apiGet } from '@/lib/api';

function PageRouter({ page }: { page: Page }) {
  switch (page) {
    case 'dashboard': return <DashboardPage />;
    case 'users': return <UsersListPage />;
    case 'user-detail': return <UserDetailPage />;
    case 'plans': return <PlansPage />;
    case 'withdrawals': return <WithdrawalsPage />;
    case 'super-dashboard': return <SuperDashboardPage />;
    case 'super-schools': return <SchoolsListPage />;
    case 'school-detail': return <SchoolDetailPage />;
    default: return <DashboardPage />;
  }
}

function getInitialPage(role: string | undefined): Page {
  if (role === 'SUPER_ADMIN') return 'super-dashboard';
  return 'dashboard';
}

export default function Home() {
  const { auth, setAuth, setLoading, currentPage, setPage } = useAppStore();
  const [initialCheck, setInitialCheck] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await apiGet('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setAuth(data.admin);
          setPage(getInitialPage(data.admin?.role));
        } else {
          setAuth(null);
        }
      } catch {
        setAuth(null);
      } finally {
        setLoading(false);
        setInitialCheck(false);
      }
    };
    checkAuth();
  }, [setAuth, setLoading, setPage, initialCheck]);

  if (auth.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!auth.isAuthenticated) return <LoginPage />;

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          <PageRouter page={currentPage} />
        </main>
        <footer className="border-t py-3 px-4 md:px-6">
          <p className="text-xs text-center text-muted-foreground">
            School Admin Dashboard — Referral Management System
          </p>
        </footer>
      </div>
    </div>
  );
}