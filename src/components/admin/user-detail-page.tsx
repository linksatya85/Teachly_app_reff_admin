'use client';

import { useEffect, useState } from 'react';
import { useAppStore, Page } from '@/store/app-store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  CreditCard,
  CheckCircle2,
  XCircle,
  Clock,
  Hash,
} from 'lucide-react';
import { format } from 'date-fns';
import { apiGet } from '@/lib/api';

interface Subscription {
  id: string;
  planName: string;
  amount: number;
  status: string;
  startDate: string;
  endDate: string;
}

interface UserDetail {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  avatar: string | null;
  createdAt: string;
}

export function UserDetailPage() {
  const { selectedUserId, setPage } = useAppStore();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!selectedUserId) return;
    const fetchUser = async () => {
      setLoading(true);
      try {
        const res = await apiGet(`/api/users/${selectedUserId}`);
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setSubscriptions(data.subscriptions);
        }
      } catch (e) {
        console.error('Failed to fetch user', e);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [selectedUserId]);

  const handleBack = () => setPage('users');

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <Badge className="bg-emerald-100 text-emerald-700 border-0 hover:bg-emerald-100">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Active
          </Badge>
        );
      case 'EXPIRED':
        return (
          <Badge className="bg-amber-100 text-amber-700 border-0 hover:bg-amber-100">
            <Clock className="w-3 h-3 mr-1" /> Expired
          </Badge>
        );
      case 'CANCELLED':
        return (
          <Badge variant="destructive" className="border-0">
            <XCircle className="w-3 h-3 mr-1" /> Cancelled
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getUserStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <Badge className="bg-emerald-100 text-emerald-700 border-0 hover:bg-emerald-100">
            Active User
          </Badge>
        );
      case 'INACTIVE':
        return (
          <Badge className="bg-amber-100 text-amber-700 border-0 hover:bg-amber-100">
            Inactive
          </Badge>
        );
      case 'SUSPENDED':
        return (
          <Badge variant="destructive" className="border-0">
            Suspended
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card>
            <CardContent className="p-6 space-y-4">
              <Skeleton className="h-16 w-16 rounded-full mx-auto" />
              <Skeleton className="h-6 w-32 mx-auto" />
              <Skeleton className="h-4 w-48 mx-auto" />
              <Skeleton className="h-4 w-40 mx-auto" />
              <Separator />
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardContent className="p-6">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="mb-6">
                  <Skeleton className="h-5 w-40 mb-3" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">User not found</p>
        <Button variant="outline" onClick={handleBack} className="mt-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Users
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:text-foreground"
        onClick={handleBack}
      >
        <ArrowLeft className="w-4 h-4 mr-1" />
        Back to Users
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <Card>
          <CardContent className="p-6">
            {/* Avatar */}
            <div className="text-center mb-4">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl font-bold text-primary">
                  {user.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
                </span>
              </div>
              <h2 className="text-xl font-bold">{user.name}</h2>
              <div className="mt-2">{getUserStatusBadge(user.status)}</div>
            </div>

            <Separator className="my-4" />

            {/* Details */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                <span>{user.phone || 'Not provided'}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                <span>Joined {format(new Date(user.createdAt), 'dd MMM yyyy')}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Hash className="w-4 h-4 text-muted-foreground shrink-0" />
                <span className="font-mono text-xs">{user.id.slice(0, 12)}...</span>
              </div>
            </div>

            <Separator className="my-4" />

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-lg font-bold">{subscriptions.length}</p>
                <p className="text-xs text-muted-foreground">Subscriptions</p>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-lg font-bold">
                  ₹{subscriptions.reduce((sum, s) => sum + s.amount, 0).toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-muted-foreground">Total Spent</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Subscription History */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Subscription History
            </CardTitle>
            <CardDescription>
              All purchases made using your referral code
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0 space-y-4">
            {subscriptions.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                No subscriptions found
              </p>
            ) : (
              subscriptions.map((sub, idx) => (
                <div
                  key={sub.id}
                  className="border rounded-xl p-5 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold">{sub.planName} Plan</h3>
                        {getStatusBadge(sub.status)}
                        {idx === 0 && (
                          <Badge variant="outline" className="text-xs">
                            Current
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground mt-2">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(sub.startDate), 'dd MMM yyyy')} — {format(new Date(sub.endDate), 'dd MMM yyyy')}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-2xl font-bold">
                        ₹{sub.amount.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}