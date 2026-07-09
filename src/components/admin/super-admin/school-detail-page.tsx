'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft, Copy, Check, Users, UserCheck, IndianRupee,
  TrendingUp, Phone, Building2, Save, Loader2, Shield,
} from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import { toast } from 'sonner';
import { apiGet, apiPut } from '@/lib/api';
import { format } from 'date-fns';

interface SchoolStats {
  userCount: number;
  revenue: number;
  monthlyRevenue: MonthlyRevenueItem[];
  recentSubscriptions: RecentSubscription[];
}

interface RecentSubscription {
  id: string;
  userName: string;
  planName: string;
  amount: number;
  status: string;
  startDate: string;
}

interface MonthlyRevenueItem {
  month: string;
  revenue: number;
}

interface SchoolDetail {
  id: string;
  name: string;
  email: string;
  referralCode: string | null;
  address: string | null;
  contactPhone: string | null;
  isActive: boolean;
  commissionBelow: number;
  commissionAbove: number;
  userThreshold: number;
  bankName: string | null;
  bankAccount: string | null;
  bankIfsc: string | null;
  upiId: string | null;
  createdAt: string;
  updatedAt: string;
  stats: SchoolStats;
}

export function SchoolDetailPage() {
  const { setPage, selectedSchoolId } = useAppStore();
  const [school, setSchool] = useState<SchoolDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const [commissionBelow, setCommissionBelow] = useState(0);
  const [commissionAbove, setCommissionAbove] = useState(0);
  const [userThreshold, setUserThreshold] = useState(0);
  const [editReferralCode, setEditReferralCode] = useState('');

  const fetchSchool = useCallback(async () => {
    if (!selectedSchoolId) return;
    try {
      const res = await apiGet(`/api/super/schools/${selectedSchoolId}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setSchool(data.school);
      setCommissionBelow(data.school.commissionBelow);
      setCommissionAbove(data.school.commissionAbove);
      setUserThreshold(data.school.userThreshold);
      setEditReferralCode(data.school.referralCode || '');
    } catch (e) {
      console.error(e);
      toast.error('Failed to load school data');
    } finally {
      setLoading(false);
    }
  }, [selectedSchoolId]);

  useEffect(() => { setLoading(true); fetchSchool(); }, [fetchSchool]);

  const handleSave = async () => {
    if (!selectedSchoolId) return;
    setSaving(true);
    try {
      const res = await apiPut(`/api/super/schools/${selectedSchoolId}`, { commissionBelow, commissionAbove, userThreshold, referralCode: editReferralCode || null });
      if (!res.ok) throw new Error('Failed to update');
      toast.success('Saved successfully!');
      fetchSchool();
    } catch (e) {
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3"><Skeleton className="h-9 w-9 rounded-lg" /><Skeleton className="h-6 w-48" /></div>
        <Card><CardContent className="p-6"><div className="flex items-start gap-4"><Skeleton className="h-16 w-16 rounded-xl" /><div className="flex-1"><Skeleton className="h-6 w-64 mb-2" /><Skeleton className="h-4 w-40 mb-1" /><Skeleton className="h-4 w-48" /></div></div></CardContent></Card>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <Card key={i}><CardContent className="p-5"><Skeleton className="h-4 w-24 mb-3" /><Skeleton className="h-8 w-20" /></CardContent></Card>)}</div>
      </div>
    );
  }

  if (!school) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <p className="text-muted-foreground">School not found</p>
        <Button variant="outline" onClick={() => setPage('super-schools')}><ArrowLeft className="w-4 h-4 mr-2" />Back to Schools</Button>
      </div>
    );
  }

  const isAbove = school.stats.userCount >= school.userThreshold;
  const rate = isAbove ? school.commissionAbove : school.commissionBelow;
  const progress = Math.min(100, (school.stats.userCount / school.userThreshold) * 100);
  const earnings = (school.stats.revenue * rate) / 100;
  const monthlyRev = school.stats?.monthlyRevenue || [];
  const maxRev = Math.max(...monthlyRev.map((m: { revenue: number }) => m.revenue), 1);

  const statCards = [
    { title: 'Users', value: school.stats.userCount, subtitle: `of ${school.userThreshold} threshold`, icon: Users, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { title: 'Revenue', value: `\u20B9${school.stats.revenue.toLocaleString('en-IN')}`, subtitle: 'Total collected', icon: IndianRupee, color: 'text-violet-600', bg: 'bg-violet-50' },
    { title: 'Earnings', value: `\u20B9${Math.round(earnings).toLocaleString('en-IN')}`, subtitle: `${rate}% commission`, icon: TrendingUp, color: 'text-rose-600', bg: 'bg-rose-50' },
    { title: 'Tier', value: `${Math.round(progress)}%`, subtitle: isAbove ? 'Above threshold' : 'Below threshold', icon: UserCheck, color: 'text-amber-600', bg: 'bg-amber-50' },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE': return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0">Active</Badge>;
      case 'EXPIRED': return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0">Expired</Badge>;
      case 'CANCELLED': return <Badge variant="destructive" className="border-0">Cancelled</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setPage('super-schools')}><ArrowLeft className="w-4 h-4" /></Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">School Details</h1>
          <p className="text-muted-foreground text-sm mt-0.5">View performance and edit commission settings</p>
        </div>
      </div>

      {/* Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="p-4 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0"><Building2 className="w-8 h-8" /></div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                <h2 className="text-xl font-semibold truncate">{school.name}</h2>
                {school.isActive ? <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 w-fit">Active</Badge> : <Badge variant="secondary" className="w-fit">Inactive</Badge>}
              </div>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-sm text-muted-foreground">Referral Code:</span>
                <code className="px-2 py-0.5 bg-muted rounded text-sm font-mono font-medium">{school.referralCode || '—'}</code>
                {school.referralCode && <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { navigator.clipboard.writeText(school.referralCode!); setCopied(true); toast.success('Copied!'); setTimeout(() => setCopied(false), 2000); }}>
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /><span>{school.contactPhone || '—'}</span></div>
                {school.address && <div className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /><span className="truncate max-w-[300px]">{school.address}</span></div>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => { const Icon = card.icon; return (
          <Card key={card.title} className="hover:shadow-md transition-shadow"><CardContent className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-muted-foreground">{card.title}</p><p className="text-2xl font-bold mt-1">{card.value}</p><p className="text-xs text-muted-foreground mt-1">{card.subtitle}</p></div><div className={`p-2.5 rounded-xl ${card.bg}`}><Icon className={`w-5 h-5 ${card.color}`} /></div></div></CardContent></Card>
        ); })}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="commission"><Shield className="w-3.5 h-3.5 mr-1.5" />Commission</TabsTrigger>
          <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-4">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Shield className="w-4 h-4" />Tier Status</CardTitle></CardHeader>
            <CardContent className="pt-0">
              <div className={`rounded-lg p-4 border ${isAbove ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                <div className="flex items-center gap-2 mb-2">
                  {isAbove ? <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0">ABOVE THRESHOLD</Badge> : <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0">BELOW THRESHOLD</Badge>}
                  <span className="text-sm text-muted-foreground">Current: <span className="font-semibold text-foreground">{rate}%</span></span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{school.stats.userCount} of {school.userThreshold} users</span><span className="font-medium">{Math.round(progress)}%</span></div>
                  <Progress value={progress} className={`h-2.5 ${isAbove ? '[&>div]:bg-emerald-500' : '[&>div]:bg-amber-500'}`} />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Monthly Revenue</CardTitle></CardHeader>
            <CardContent className="pt-0">
              {monthlyRev.length > 0 ? (
                <div className="flex items-end gap-2 h-48 sm:h-56">
                  {monthlyRev.map((item: { month: string; revenue: number }, i) => {
                    const h = maxRev > 0 ? (item.revenue / maxRev) * 100 : 0;
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                        <span className="text-xs font-medium text-muted-foreground hidden sm:block">{item.revenue >= 1000 ? `\u20B9${(item.revenue / 1000).toFixed(0)}k` : `\u20B9${item.revenue}`}</span>
                        <div className="w-full rounded-t-md bg-primary/80 hover:bg-primary transition-colors min-h-[4px]" style={{ height: `${Math.max(h, 3)}%` }} />
                        <span className="text-[10px] sm:text-xs text-muted-foreground font-medium">{item.month}</span>
                      </div>
                    );
                  })}
                </div>
              ) : <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">No revenue data</div>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="commission" className="space-y-6 mt-4">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Edit Commission &amp; Referral Code</CardTitle><CardDescription>Modify commission rates and referral code for this school</CardDescription></CardHeader>
            <CardContent className="pt-0 space-y-5">
              <div className={`rounded-lg p-4 border ${isAbove ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                <div className="flex items-center gap-2 mb-2">
                  {isAbove ? <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0">ABOVE</Badge> : <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0">BELOW</Badge>}
                  <span className="text-sm text-muted-foreground">Earning <span className="font-semibold text-foreground">{rate}%</span> on &#8377;{school.stats.revenue.toLocaleString('en-IN')}</span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{school.stats.userCount} of {school.userThreshold} users</span><span className="font-medium">{Math.round(progress)}%</span></div>
                  <Progress value={progress} className={`h-2.5 ${isAbove ? '[&>div]:bg-emerald-500' : '[&>div]:bg-amber-500'}`} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Referral Code</label>
                  <Input value={editReferralCode} onChange={(e) => setEditReferralCode(e.target.value.toUpperCase())} className="font-mono" placeholder="e.g. DPA2024" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Below Threshold (%)</label>
                  <div className="relative">
                    <Input type="number" min={0} max={100} step={0.5} value={commissionBelow} onChange={(e) => setCommissionBelow(parseFloat(e.target.value) || 0)} className="pr-8" />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">%</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Above Threshold (%)</label>
                  <div className="relative">
                    <Input type="number" min={0} max={100} step={0.5} value={commissionAbove} onChange={(e) => setCommissionAbove(parseFloat(e.target.value) || 0)} className="pr-8" />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">%</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">User Threshold</label>
                  <Input type="number" min={1} step={1} value={userThreshold} onChange={(e) => setUserThreshold(parseInt(e.target.value) || 0)} />
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</> : <><Save className="w-4 h-4 mr-2" />Save Changes</>}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Bank Info */}
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Bank / Payment Details</CardTitle></CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {[
                  ['Bank Name', school.bankName],
                  ['Account No.', school.bankAccount],
                  ['IFSC Code', school.bankIfsc],
                  ['UPI ID', school.upiId],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-muted/50 p-3">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="font-medium mt-0.5">{value || 'Not set'}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subscriptions" className="mt-4">
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Recent Subscriptions</CardTitle></CardHeader>
            <CardContent className="pt-0">
              <div className="max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead className="hidden sm:table-cell">Plan</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(school.stats?.recentSubscriptions || []).map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell className="font-medium">{sub.userName}</TableCell>
                        <TableCell className="hidden sm:table-cell">{sub.planName}</TableCell>
                        <TableCell className="font-medium">&#8377;{sub.amount.toLocaleString('en-IN')}</TableCell>
                        <TableCell>{getStatusBadge(sub.status)}</TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground">{format(new Date(sub.startDate), 'dd MMM yyyy')}</TableCell>
                      </TableRow>
                    ))}
                    {school.stats.recentSubscriptions.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No subscriptions</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}