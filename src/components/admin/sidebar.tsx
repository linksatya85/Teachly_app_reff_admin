'use client';

import { useAppStore } from '@/store/app-store';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, Users, CreditCard, LogOut, GraduationCap, X, Copy, Check,
  Wallet, School, Shield, ArrowUpRight,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { apiPost } from '@/lib/api';

const schoolNavItems = [
  { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
  { id: 'users' as const, label: 'Referred Users', icon: Users },
  { id: 'plans' as const, label: 'Plans', icon: CreditCard },
  { id: 'withdrawals' as const, label: 'Withdrawals', icon: Wallet },
];

const superNavItems = [
  { id: 'super-dashboard' as const, label: 'Overview', icon: LayoutDashboard },
  { id: 'super-schools' as const, label: 'Manage Schools', icon: School },
];

export function Sidebar() {
  const { auth, currentPage, setPage, logout, sidebarOpen, setSidebarOpen } = useAppStore();
  const [copied, setCopied] = useState(false);
  const isSuperAdmin = auth.admin?.role === 'SUPER_ADMIN';
  const navItems = isSuperAdmin ? superNavItems : schoolNavItems;

  const handleCopyCode = () => {
    if (auth.admin?.referralCode) {
      navigator.clipboard.writeText(auth.admin.referralCode);
      setCopied(true);
      toast.success('Referral code copied!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleLogout = async () => {
    await apiPost('/api/auth/logout');
    logout();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 bg-primary rounded-xl shrink-0">
          <GraduationCap className="w-5 h-5 text-primary-foreground" />
        </div>
        <div className="min-w-0">
          <h2 className="font-semibold text-sm truncate">
            {isSuperAdmin ? 'Super Admin' : (auth.admin?.schoolName || auth.admin?.name || 'School Admin')}
          </h2>
          <p className="text-xs text-muted-foreground truncate">{auth.admin?.email}</p>
        </div>
        <Button variant="ghost" size="icon" className="ml-auto lg:hidden shrink-0" onClick={() => setSidebarOpen(false)}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Role Badge */}
      {isSuperAdmin && (
        <>
          <Separator />
          <div className="px-4 py-2">
            <Badge className="bg-primary text-primary-foreground border-0 gap-1.5">
              <Shield className="w-3 h-3" /> Super Admin Access
            </Badge>
          </div>
        </>
      )}

      {/* Referral Code (school admin only) */}
      {!isSuperAdmin && auth.admin?.referralCode && (
        <>
          <Separator />
          <div className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Your Referral Code</p>
            <button onClick={handleCopyCode} className="flex items-center gap-2 w-full p-3 bg-primary/5 hover:bg-primary/10 rounded-lg border border-primary/20 transition-colors group">
              <span className="font-mono font-bold text-sm text-primary tracking-wider flex-1 text-left">{auth.admin.referralCode}</span>
              {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />}
            </button>
          </div>
        </>
      )}

      <Separator />

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-2">
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <Button key={item.id} variant={isActive ? 'secondary' : 'ghost'}
                className={cn('w-full justify-start gap-3 h-10 px-3', isActive && 'bg-secondary font-medium')}
                onClick={() => setPage(item.id)}>
                <Icon className="w-4 h-4" />
                {item.label}
              </Button>
            );
          })}
        </nav>
      </ScrollArea>

      <Separator />

      {/* User & Logout */}
      <div className="p-3">
        <div className="flex items-center gap-3 p-2 mb-1">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <span className="text-xs font-semibold text-primary">
              {auth.admin?.name?.split(' ').map(n => n[0]).join('')}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{auth.admin?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{isSuperAdmin ? 'Super Admin' : 'School Admin'}</p>
          </div>
        </div>
        <Button variant="ghost" className="w-full justify-start gap-3 h-10 px-3 text-muted-foreground hover:text-destructive" onClick={handleLogout}>
          <LogOut className="w-4 h-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex w-64 border-r bg-card flex-col h-screen sticky top-0">{sidebarContent}</aside>
      {sidebarOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside className={cn('fixed left-0 top-0 z-50 w-64 h-full bg-card border-r lg:hidden transition-transform duration-300', sidebarOpen ? 'translate-x-0' : '-translate-x-full')}>{sidebarContent}</aside>
    </>
  );
}