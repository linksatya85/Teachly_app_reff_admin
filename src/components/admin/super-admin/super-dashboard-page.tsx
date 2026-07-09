'use client';

import { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  School,
  Users,
  IndianRupee,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import { apiGet } from '@/lib/api';

interface SuperStats {
  totalSchools: number;
  totalUsers: number;
  totalRevenue: number;
  totalEarnings: number;
}

interface SchoolRow {
  id: string;
  name: string;
  referralCode: string;
  isActive: boolean;
  contactEmail: string;
  contactPhone: string;
  commissionBelow: number;
  commissionAbove: number;
  userThreshold: number;
  userCount: number;
  revenue: number;
  currentTier: string;
  currentRate: number;
  earnings: number;
}

export function SuperDashboardPage() {
  const { setSelectedSchoolId } = useAppStore();
  const [stats, setStats] = useState<SuperStats | null>(null);
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, schoolsRes] = await Promise.all([
          apiGet('/api/super/stats'),
          apiGet('/api/super/schools'),
        ]);

        if (statsRes.ok) setStats(await statsRes.json());
        if (schoolsRes.ok) { const data = await schoolsRes.json(); setSchools(data.schools); }
      } catch (e) {
        console.error('Failed to fetch super admin data', e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-6 w-48 mb-1" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <Skeleton className="h-4 w-24 mb-3" />
                <Skeleton className="h-8 w-20 mb-2" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader className="pb-3">
            <Skeleton className="h-5 w-48 mb-1" />
            <Skeleton className="h-4 w-72" />
          </CardHeader>
          <CardContent className="pt-0">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full mb-2" />
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  const statCards = stats
    ? [
        {
          title: 'Total Schools',
          value: stats.totalSchools,
          subtitle: 'Registered schools',
          icon: School,
          trend: `${stats.totalUsers} total users`,
          color: 'text-emerald-600',
          bg: 'bg-emerald-50',
        },
        {
          title: 'Total Users',
          value: stats.totalUsers,
          subtitle: 'Across all schools',
          icon: Users,
          trend: `In ${stats.totalSchools} schools`,
          color: 'text-amber-600',
          bg: 'bg-amber-50',
        },
        {
          title: 'Total Revenue',
          value: `₹${stats.totalRevenue.toLocaleString('en-IN')}`,
          subtitle: 'Total collected',
          icon: IndianRupee,
          trend: `₹${stats.totalEarnings.toLocaleString('en-IN')} earnings`,
          color: 'text-violet-600',
          bg: 'bg-violet-50',
        },
        {
          title: 'Total Earnings',
          value: `₹${stats.totalEarnings.toLocaleString('en-IN')}`,
          subtitle: 'Platform commission',
          icon: TrendingUp,
          trend: `${((stats.totalEarnings / stats.totalRevenue) * 100).toFixed(1)}% avg rate`,
          color: 'text-rose-600',
          bg: 'bg-rose-50',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Super Admin Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Overview of all schools, users, revenue, and commission performance
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      {card.title}
                    </p>
                    <p className="text-2xl font-bold mt-1">{card.value}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {card.subtitle}
                    </p>
                  </div>
                  <div className={`p-2.5 rounded-xl ${card.bg}`}>
                    <Icon className={`w-5 h-5 ${card.color}`} />
                  </div>
                </div>
                <div className="flex items-center gap-1 mt-3 text-xs">
                  <ArrowUpRight className="w-3 h-3 text-emerald-600" />
                  <TrendingUp className="w-3 h-3 text-emerald-600" />
                  <span className="text-emerald-600 font-medium">
                    {card.trend}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* School Commission Overview Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">School Commission Overview</CardTitle>
          <CardDescription>
            All registered schools with their commission tiers and performance
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="max-h-[480px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>School Name</TableHead>
                  <TableHead className="hidden md:table-cell">Referral Code</TableHead>
                  <TableHead className="hidden sm:table-cell">Users</TableHead>
                  <TableHead className="hidden md:table-cell">Revenue</TableHead>
                  <TableHead className="hidden lg:table-cell">Commission</TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead className="hidden xl:table-cell">Progress</TableHead>
                  <TableHead className="hidden sm:table-cell">Earnings</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schools.map((school) => {
                  const progress = Math.min(100, (school.userCount / school.userThreshold) * 100);
                  return (
                  <TableRow
                    key={school.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedSchoolId(school.id)}
                  >
                    <TableCell className="font-medium">
                      {school.name}
                      <p className="text-xs text-muted-foreground md:hidden mt-0.5">
                        {school.referralCode}
                      </p>
                    </TableCell>
                    <TableCell className="hidden md:table-cell font-mono text-xs">
                      {school.referralCode}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {school.userCount}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      ₹{school.revenue.toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-xs">
                      {school.commissionBelow}% / {school.commissionAbove}%
                    </TableCell>
                    <TableCell>
                      {school.currentTier === 'ABOVE' ? (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0">
                          ABOVE
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0">
                          BELOW
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      <div className="flex items-center gap-2 min-w-[100px]">
                        <Progress value={progress} className="h-2 flex-1" />
                        <span className="text-xs text-muted-foreground w-8 text-right">
                          {Math.round(progress)}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell font-medium">
                      ₹{school.earnings.toLocaleString('en-IN')}
                    </TableCell>
                  </TableRow>
                  );
                })}
                {schools.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No schools found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}