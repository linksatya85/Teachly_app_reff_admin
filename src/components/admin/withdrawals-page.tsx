'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAppStore } from '@/store/app-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  IndianRupee,
  Wallet,
  ArrowDownLeft,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  Building2,
  Smartphone,
  Trophy,
  Users,
  Target,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiGet, apiPost } from '@/lib/api';
import { format } from 'date-fns';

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

interface Withdrawal {
  id: string;
  amount: number;
  method: string;
  status: string;
  note: string | null;
  processedAt: string | null;
  createdAt: string;
}

const statusConfig: Record<string, { label: string; icon: typeof CheckCircle2; className: string }> = {
  COMPLETED: { label: 'Completed', icon: CheckCircle2, className: 'bg-emerald-100 text-emerald-700 border-0 hover:bg-emerald-100' },
  PENDING: { label: 'Pending', icon: Clock, className: 'bg-amber-100 text-amber-700 border-0 hover:bg-amber-100' },
  REJECTED: { label: 'Rejected', icon: XCircle, className: 'bg-red-100 text-red-700 border-0 hover:bg-red-100' },
};

const tierLabels: Record<string, { label: string; description: string }> = {
  BELOW: { label: 'Starter', description: 'Below threshold' },
  BRONZE: { label: 'Bronze', description: 'Growing partner' },
  SILVER: { label: 'Silver', description: 'Established partner' },
  GOLD: { label: 'Gold', description: 'Top partner' },
};

export function WithdrawalsPage() {
  const { setPage } = useAppStore();
  const [earnings, setEarnings] = useState<Earnings | null>(null);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  // Withdrawal form state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formAmount, setFormAmount] = useState('');
  const [formMethod, setFormMethod] = useState('BANK_TRANSFER');
  const [formNote, setFormNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchEarnings = useCallback(async () => {
    try {
      const res = await apiGet('/api/earnings');
      if (res.ok) setEarnings(await res.json());
    } catch (e) {
      console.error('Failed to fetch earnings', e);
    }
  }, []);

  const fetchWithdrawals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet('/api/withdrawals');
      if (res.ok) {
        const data = await res.json();
        setWithdrawals(data.withdrawals);
      }
    } catch (e) {
      console.error('Failed to fetch withdrawals', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPage('withdrawals');
    fetchEarnings();
    fetchWithdrawals();
  }, [fetchEarnings, fetchWithdrawals, setPage]);

  const handleSubmitWithdrawal = async () => {
    const amount = parseFloat(formAmount);
    if (!amount || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiPost('/api/withdrawals', { amount, method: formMethod, note: formNote });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || 'Failed to submit request');
        return;
      }

      toast.success('Withdrawal request submitted!');
      setDialogOpen(false);
      setFormAmount('');
      setFormNote('');
      fetchWithdrawals();
      fetchEarnings();
    } catch {
      toast.error('Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredWithdrawals = statusFilter
    ? withdrawals.filter((w) => w.status === statusFilter)
    : withdrawals;

  const tierInfo = tierLabels[earnings?.tier] ?? { label: earnings?.tier ?? 'Unknown', description: '' };
  const tierProgress = earnings ? Math.min((earnings.userCount / earnings.userThreshold) * 100, 100) : 0;

  if (loading && !earnings) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-4 w-24 mb-3" /><Skeleton className="h-8 w-20 mb-2" /></CardContent></Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2"><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
          <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Earnings Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold mt-1">₹{earnings?.totalRevenue.toLocaleString('en-IN') ?? '—'}</p>
                <p className="text-xs text-muted-foreground mt-1">From all referral subscriptions</p>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50">
                <IndianRupee className="w-5 h-5 text-emerald-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-3 text-xs">
              <span className="text-emerald-600 font-medium">
                {earnings?.commissionRate}% commission rate
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Total Earnings */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Earnings</p>
                <p className="text-2xl font-bold mt-1">₹{earnings?.totalEarnings.toLocaleString('en-IN') ?? '—'}</p>
                <p className="text-xs text-muted-foreground mt-1">Commission earned to date</p>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50">
                <IndianRupee className="w-5 h-5 text-amber-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-3 text-xs">
              <span className="text-amber-600 font-medium">
                From ₹{earnings?.totalRevenue.toLocaleString('en-IN') ?? '0'} revenue
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Available Balance */}
        <Card className="hover:shadow-md transition-shadow border-2 border-primary/20">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Available Balance</p>
                <p className="text-2xl font-bold mt-1 text-primary">₹{earnings?.availableBalance.toLocaleString('en-IN') ?? '—'}</p>
                <p className="text-xs text-muted-foreground mt-1">Ready to withdraw</p>
              </div>
              <div className="p-2.5 rounded-xl bg-primary/10">
                <Wallet className="w-5 h-5 text-primary" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-3 text-xs">
              {earnings && earnings.pendingAmount > 0 ? (
                <>
                  <Clock className="w-3 h-3 text-amber-600" />
                  <span className="text-amber-600 font-medium">
                    ₹{earnings.pendingAmount.toLocaleString('en-IN')} pending
                  </span>
                </>
              ) : (
                <span className="text-muted-foreground">No pending withdrawals</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Total Withdrawn */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Withdrawn</p>
                <p className="text-2xl font-bold mt-1">₹{earnings?.totalWithdrawn.toLocaleString('en-IN') ?? '—'}</p>
                <p className="text-xs text-muted-foreground mt-1">Successfully transferred</p>
              </div>
              <div className="p-2.5 rounded-xl bg-violet-50">
                <ArrowDownLeft className="w-5 h-5 text-violet-600" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-3 text-xs">
              <CheckCircle2 className="w-3 h-3 text-violet-600" />
              <span className="text-violet-600 font-medium">Transferred to your account</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Commission Tier Card + Quick Withdraw */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Commission Tier Info Card */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Commission Tier</CardTitle>
            <CardDescription>Your current tier and progress to the next level</CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-muted/50 rounded-xl">
                <Trophy className="w-5 h-5 mx-auto mb-1.5 text-primary" />
                <p className="text-xs text-muted-foreground">Current Tier</p>
                <p className="text-sm font-bold mt-0.5">{tierInfo.label}</p>
                <p className="text-[10px] text-muted-foreground">{tierInfo.description}</p>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-xl">
                <IndianRupee className="w-5 h-5 mx-auto mb-1.5 text-amber-600" />
                <p className="text-xs text-muted-foreground">Commission Rate</p>
                <p className="text-sm font-bold mt-0.5">{earnings?.commissionRate ?? 0}%</p>
                <p className="text-[10px] text-muted-foreground">Of revenue</p>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-xl">
                <Users className="w-5 h-5 mx-auto mb-1.5 text-violet-600" />
                <p className="text-xs text-muted-foreground">User Count</p>
                <p className="text-sm font-bold mt-0.5">{earnings?.userCount ?? 0}</p>
                <p className="text-[10px] text-muted-foreground">Active referrals</p>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-xl">
                <Target className="w-5 h-5 mx-auto mb-1.5 text-emerald-600" />
                <p className="text-xs text-muted-foreground">Threshold</p>
                <p className="text-sm font-bold mt-0.5">{earnings?.userThreshold ?? 0}</p>
                <p className="text-[10px] text-muted-foreground">Users for next tier</p>
              </div>
            </div>

            {/* Progress bar to next tier */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Progress to next tier</span>
                <span className="font-medium">
                  {earnings?.userCount ?? 0} / {earnings?.userThreshold ?? 0} users
                </span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary/80 to-primary rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(2, tierProgress)}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground text-right">
                {Math.round(tierProgress)}% complete
                {earnings && earnings.userCount < earnings.userThreshold && (
                  <> — {earnings.userThreshold - earnings.userCount} more users needed</>
                )}
                {earnings && earnings.userCount >= earnings.userThreshold && (
                  <> — Tier upgrade eligible!</>
                )}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Quick Withdraw Card */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Quick Withdraw</CardTitle>
            <CardDescription>Request a payout to your account</CardDescription>
          </CardHeader>
          <CardContent className="pt-2 space-y-4">
            <div className="text-center p-4 bg-primary/5 rounded-xl border border-primary/10">
              <p className="text-xs text-muted-foreground mb-1">Available to Withdraw</p>
              <p className="text-3xl font-bold text-primary">
                ₹{earnings?.availableBalance.toLocaleString('en-IN') ?? '0'}
              </p>
            </div>

            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-2 gap-2">
              {[500, 1000, 2500, 5000].map((amt) => (
                <Button
                  key={amt}
                  variant="outline"
                  size="sm"
                  className="h-9"
                  disabled={!earnings || amt > earnings.availableBalance}
                  onClick={() => {
                    setFormAmount(amt.toString());
                    setDialogOpen(true);
                  }}
                >
                  ₹{amt.toLocaleString('en-IN')}
                </Button>
              ))}
            </div>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <Button className="w-full" onClick={() => setDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Custom Withdrawal
              </Button>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Request Withdrawal</DialogTitle>
                  <DialogDescription>
                    Enter the amount and select your preferred payment method
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs text-muted-foreground">Available Balance</p>
                    <p className="text-xl font-bold">₹{earnings?.availableBalance.toLocaleString('en-IN') ?? '0'}</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount (₹)</Label>
                    <Input
                      id="amount"
                      type="number"
                      placeholder="Enter amount"
                      min={1}
                      max={earnings?.availableBalance ?? 0}
                      value={formAmount}
                      onChange={(e) => setFormAmount(e.target.value)}
                    />
                    {earnings && parseFloat(formAmount) > earnings.availableBalance && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Amount exceeds available balance
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Payment Method</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setFormMethod('BANK_TRANSFER')}
                        className={`p-3 rounded-lg border-2 text-left transition-colors ${
                          formMethod === 'BANK_TRANSFER'
                            ? 'border-primary bg-primary/5'
                            : 'border-muted hover:border-muted-foreground/30'
                        }`}
                      >
                        <Building2 className="w-5 h-5 mb-1.5 text-muted-foreground" />
                        <p className="text-sm font-medium">Bank Transfer</p>
                        <p className="text-xs text-muted-foreground">2-3 business days</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormMethod('UPI')}
                        className={`p-3 rounded-lg border-2 text-left transition-colors ${
                          formMethod === 'UPI'
                            ? 'border-primary bg-primary/5'
                            : 'border-muted hover:border-muted-foreground/30'
                        }`}
                      >
                        <Smartphone className="w-5 h-5 mb-1.5 text-muted-foreground" />
                        <p className="text-sm font-medium">UPI</p>
                        <p className="text-xs text-muted-foreground">Instant transfer</p>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="note">Note (optional)</Label>
                    <Textarea
                      id="note"
                      placeholder="Any additional details..."
                      value={formNote}
                      onChange={(e) => setFormNote(e.target.value)}
                      rows={2}
                    />
                  </div>
                </div>
                <DialogFooter className="gap-2 sm:gap-0">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSubmitWithdrawal}
                    disabled={submitting || !formAmount || parseFloat(formAmount) <= 0 || (earnings ? parseFloat(formAmount) > earnings.availableBalance : true)}
                  >
                    {submitting ? 'Submitting...' : `Withdraw ₹${parseInt(formAmount || '0').toLocaleString('en-IN')}`}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>

      {/* Withdrawal History */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Withdrawal History</CardTitle>
              <CardDescription>
                {withdrawals.length} withdrawal request{withdrawals.length !== 1 ? 's' : ''}
              </CardDescription>
            </div>
            <Select value={statusFilter || 'all'} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40 h-9">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead className="hidden sm:table-cell">Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Date</TableHead>
                  <TableHead className="hidden lg:table-cell">Note</TableHead>
                  <TableHead className="hidden lg:table-cell">Processed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-6" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
                      <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredWithdrawals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12">
                      <div className="text-muted-foreground">
                        <Wallet className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="font-medium">No withdrawals found</p>
                        <p className="text-sm mt-1">Your withdrawal history will appear here</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredWithdrawals.map((w, idx) => {
                    const sc = statusConfig[w.status] || statusConfig.PENDING;
                    const StatusIcon = sc.icon;
                    return (
                      <TableRow key={w.id} className="hover:bg-muted/50">
                        <TableCell className="text-muted-foreground text-xs">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-semibold">
                          ₹{w.amount.toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <div className="flex items-center gap-2 text-sm">
                            {w.method === 'UPI' ? (
                              <Smartphone className="w-3.5 h-3.5 text-muted-foreground" />
                            ) : (
                              <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                            )}
                            {w.method === 'UPI' ? 'UPI' : 'Bank Transfer'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={sc.className}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {sc.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                          {format(new Date(w.createdAt), 'dd MMM yyyy')}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-sm text-muted-foreground max-w-32 truncate">
                          {w.note || '—'}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                          {w.processedAt ? format(new Date(w.processedAt), 'dd MMM yyyy') : '—'}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}