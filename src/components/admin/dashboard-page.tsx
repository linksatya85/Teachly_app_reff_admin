'use client';

import { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Users,
  IndianRupee,
  CreditCard,
  TrendingUp,
  UserCheck,
  CalendarCheck,
  Wallet,
  ArrowDownLeft,
} from 'lucide-react';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Bar, BarChart, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import { apiGet } from '@/lib/api';
import { useAppStore } from '@/store/app-store';
import { format, parseISO } from 'date-fns';

interface DashboardStats {
  totalUsers: number;
  totalRevenue: number;
  activeSubscriptions: number;
  totalEarnings: number;
  totalWithdrawn: number;
  pendingWithdrawalAmount: number;
  availableBalance: number;
}

interface ChartDataPoint {
  month: string;
  count: number;
  revenue: number;
}

interface ChartResponse {
  chartData: ChartDataPoint[];
}

interface RecentSubscription {
  id: string;
  userName: string;
  planName: string;
  amount: number;
  startDate: string;
  status: string;
}

interface RecentResponse {
  recentSubscriptions: RecentSubscription[];
}

interface Earnings {
  totalEarnings: number;
  totalRevenue: number;
  totalWithdrawn: number;
  pendingAmount: number;
  availableBalance: number;
  commissionRate: number;
  tier: string;
  userCount: number;
  userThreshold: number;
}

function formatMonth(monthStr: string): string {
  try {
    return format(parseISO(monthStr + '-01'), 'MMM yyyy');
  } catch {
    return monthStr;
  }
}

export function DashboardPage() {
  const admin = useAppStore((s) => s.auth.admin);
  const { setPage } = useAppStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [earnings, setEarnings] = useState<Earnings | null>(null);
  const [recent, setRecent] = useState<RecentSubscription[]>([]);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, recentRes, chartRes, earningsRes] = await Promise.all([
          apiGet('/api/dashboard/stats'),
          apiGet('/api/dashboard/recent'),
          apiGet('/api/dashboard/chart'),
          apiGet('/api/earnings'),
        ]);

        if (statsRes.ok) {
          const data = await statsRes.json();
          setStats(data);
        }
        if (recentRes.ok) {
          const data: RecentResponse = await recentRes.json();
          setRecent(data.recentSubscriptions);
        }
        if (chartRes.ok) {
          const data: ChartResponse = await chartRes.json();
          setChartData(data.chartData);
        }
        if (earningsRes.ok) {
          const data = await earningsRes.json();
          setEarnings(data);
        }
      } catch (e) {
        console.error('Failed to fetch dashboard data', e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-24 mb-3" />
                <Skeleton className="h-8 w-20 mb-2" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardContent className="p-6">
              <Skeleton className="h-4 w-40 mb-4" />
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-32 mb-4" />
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const barChartData = chartData.map((d) => ({
    month: formatMonth(d.month),
    revenue: d.revenue,
    users: d.count,
  }));

  const chartConfig = {
    revenue: { label: 'Revenue (₹)', color: 'var(--chart-1)' },
    users: { label: 'New Users', color: 'var(--chart-2)' },
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <Badge
            variant="default"
            className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0"
          >
            <UserCheck className="w-3 h-3 mr-1" /> Active
          </Badge>
        );
      case 'EXPIRED':
        return (
          <Badge
            variant="secondary"
            className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0"
          >
            <CalendarCheck className="w-3 h-3 mr-1" /> Expired
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const availableBalance =
    stats?.availableBalance ?? earnings?.availableBalance ?? 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 rounded-xl p-6 border border-primary/10">
        <h2 className="text-xl font-semibold">
          Welcome back, {admin?.name?.split(' ')[0]}! 👋
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          {admin?.schoolName || 'Admin'} — Here&apos;s your referral performance
          overview
        </p>
      </div>

      {/* Revenue & Earnings Banner */}
      {earnings && (
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 via-card to-card overflow-hidden relative">
          <div className="absolute right-0 top-0 w-64 h-full bg-gradient-to-l from-primary/5 to-transparent pointer-events-none" />
          <CardContent className="p-5 relative">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 sm:gap-6">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Total Revenue
                </p>
                <p className="text-2xl font-bold mt-1">
                  ₹{earnings.totalRevenue.toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Total Earnings
                </p>
                <p className="text-2xl font-bold mt-1">
                  ₹{earnings.totalEarnings.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {earnings.commissionRate}% commission
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Available Balance
                </p>
                <p className="text-2xl font-bold mt-1 text-primary">
                  ₹{earnings.availableBalance.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  ₹{earnings.pendingAmount.toLocaleString('en-IN')} pending
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Commission Tier
                </p>
                <div className="mt-1.5">
                  <Badge
                    variant={
                      earnings.tier === 'ABOVE' ? 'default' : 'secondary'
                    }
                    className={
                      earnings.tier === 'ABOVE'
                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0'
                        : 'bg-amber-100 text-amber-700 hover:bg-amber-100 border-0'
                    }
                  >
                    <TrendingUp className="w-3 h-3 mr-1" />
                    {earnings.tier} {earnings.commissionRate}%
                  </Badge>
                  <div className="mt-1.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-0.5">
                      <span>{earnings.userCount} users</span>
                      <span>{earnings.userThreshold} threshold</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden w-24">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          earnings.userCount >= earnings.userThreshold
                            ? 'bg-emerald-500'
                            : 'bg-amber-500'
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (earnings.userCount / earnings.userThreshold) * 100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-start sm:items-end justify-end">
                <Button
                  variant="default"
                  className="w-full sm:w-auto"
                  onClick={() => setPage('withdrawals')}
                >
                  <Wallet className="w-4 h-4 mr-2" />
                  Withdraw Funds
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats && (
          <>
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Total Users
                    </p>
                    <p className="text-2xl font-bold mt-1">
                      {stats.totalUsers}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.activeSubscriptions} active subscriptions
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50">
                    <Users className="w-5 h-5 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Total Revenue
                    </p>
                    <p className="text-2xl font-bold mt-1">
                      ₹{stats.totalRevenue.toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Earned ₹
                      {earnings?.totalEarnings?.toLocaleString('en-IN') ?? '0'}{' '}
                      ({earnings?.commissionRate ?? 15}%)
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50">
                    <IndianRupee className="w-5 h-5 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Active Subscriptions
                    </p>
                    <p className="text-2xl font-bold mt-1">
                      {stats.activeSubscriptions}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.totalUsers} total users
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-violet-50">
                    <CreditCard className="w-5 h-5 text-violet-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Available Balance
                    </p>
                    <p className="text-2xl font-bold mt-1">
                      ₹{availableBalance.toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.pendingWithdrawalAmount > 0
                        ? `₹${stats.pendingWithdrawalAmount.toLocaleString('en-IN')} pending withdrawal`
                        : `₹${stats.totalWithdrawn.toLocaleString('en-IN')} withdrawn`}
                    </p>
                  </div>
                  <div
                    className={`p-2.5 rounded-xl ${
                      availableBalance >= 0 ? 'bg-emerald-50' : 'bg-rose-50'
                    }`}
                  >
                    {availableBalance >= 0 ? (
                      <TrendingUp className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <ArrowDownLeft className="w-5 h-5 text-rose-600" />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Revenue Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenue Overview</CardTitle>
            <CardDescription>
              Monthly referral revenue &amp; new signups
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <ChartContainer config={chartConfig} className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData} barGap={4}>
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                  />
                  <YAxis
                    yAxisId="revenue"
                    orientation="left"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                    tickFormatter={(v) =>
                      `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`
                    }
                  />
                  <YAxis
                    yAxisId="users"
                    orientation="right"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    yAxisId="revenue"
                    dataKey="revenue"
                    fill="var(--chart-1)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    yAxisId="users"
                    dataKey="users"
                    fill="var(--chart-2)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Commission Tier Card */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Commission Tier</CardTitle>
            <CardDescription>
              Your tier progress &amp; commission details
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            {earnings ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Current Tier</span>
                  <Badge
                    variant={
                      earnings.tier === 'ABOVE' ? 'default' : 'secondary'
                    }
                    className={
                      earnings.tier === 'ABOVE'
                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 text-sm px-3 py-1'
                        : 'bg-amber-100 text-amber-700 hover:bg-amber-100 border-0 text-sm px-3 py-1'
                    }
                  >
                    {earnings.tier === 'ABOVE' ? (
                      <TrendingUp className="w-3.5 h-3.5 mr-1.5" />
                    ) : (
                      <ArrowDownLeft className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    {earnings.tier}
                  </Badge>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      Users toward threshold
                    </span>
                    <span className="font-medium">
                      {earnings.userCount} / {earnings.userThreshold}
                    </span>
                  </div>
                  <div className="h-3 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        earnings.userCount >= earnings.userThreshold
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (earnings.userCount / earnings.userThreshold) * 100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {earnings.userCount >= earnings.userThreshold
                      ? 'Threshold reached! You are on the higher commission tier.'
                      : `${earnings.userThreshold - earnings.userCount} more users needed for the next tier.`}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">Commission</p>
                    <p className="text-lg font-bold">{earnings.commissionRate}%</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">Total Earned</p>
                    <p className="text-lg font-bold">
                      ₹{earnings.totalEarnings.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">Withdrawn</p>
                    <p className="text-lg font-bold">
                      ₹{earnings.totalWithdrawn.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">Pending</p>
                    <p className="text-lg font-bold">
                      ₹{earnings.pendingAmount.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
                No earnings data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recent Subscriptions</CardTitle>
          <CardDescription>
            Latest users who purchased via your referral code
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-3 font-medium text-muted-foreground">
                    User
                  </th>
                  <th className="pb-3 font-medium text-muted-foreground hidden sm:table-cell">
                    Plan
                  </th>
                  <th className="pb-3 font-medium text-muted-foreground">
                    Amount
                  </th>
                  <th className="pb-3 font-medium text-muted-foreground hidden md:table-cell">
                    Date
                  </th>
                  <th className="pb-3 font-medium text-muted-foreground">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {recent.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b last:border-0 hover:bg-muted/50 transition-colors"
                  >
                    <td className="py-3">
                      <p className="font-medium">{item.userName}</p>
                    </td>
                    <td className="py-3 hidden sm:table-cell">
                      {item.planName}
                    </td>
                    <td className="py-3 font-medium">
                      ₹{item.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 text-muted-foreground hidden md:table-cell">
                      {format(new Date(item.startDate), 'dd MMM yyyy')}
                    </td>
                    <td className="py-3">{getStatusBadge(item.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}