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
import { Skeleton } from '@/components/ui/skeleton';
import { Check, Crown, Zap, Shield, Star, Users } from 'lucide-react';
import { apiGet } from '@/lib/api';

interface Plan {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration: number;
  features: string[];
  subscriberCount: number;
  popularity: number;
}

const planIcons: Record<string, typeof Check> = {
  Basic: Star,
  Standard: Zap,
  Premium: Crown,
  'Annual Pass': Shield,
};

const planColors: Record<string, { border: string; iconBg: string; iconText: string }> = {
  Basic: { border: 'border-slate-200', iconBg: 'bg-slate-100', iconText: 'text-slate-700' },
  Standard: { border: 'border-emerald-200', iconBg: 'bg-emerald-100', iconText: 'text-emerald-700' },
  Premium: { border: 'border-violet-200', iconBg: 'bg-violet-100', iconText: 'text-violet-700' },
  'Annual Pass': { border: 'border-amber-200', iconBg: 'bg-amber-100', iconText: 'text-amber-700' },
};

export function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const res = await apiGet('/api/plans');
        if (res.ok) {
          const data = await res.json();
          setPlans(data.plans);
        }
      } catch (e) {
        console.error('Failed to fetch plans', e);
      } finally {
        setLoading(false);
      }
    };
    fetchPlans();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6 space-y-4">
              <Skeleton className="h-10 w-10 rounded-xl mx-auto" />
              <Skeleton className="h-5 w-24 mx-auto" />
              <Skeleton className="h-8 w-20 mx-auto" />
              <Skeleton className="h-3 w-16 mx-auto" />
              {Array.from({ length: 4 }).map((_, j) => (
                <Skeleton key={j} className="h-4 w-full" />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const totalSubscribers = plans.reduce((sum, p) => sum + p.subscriberCount, 0);

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 rounded-xl p-6 border border-primary/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Available Plans</h2>
            <p className="text-sm text-muted-foreground">
              {plans.length} plans with {totalSubscribers} total subscribers via your referral code
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="w-4 h-4" />
            <span>Total Revenue: <span className="font-semibold text-foreground">
              ₹{plans.reduce((sum, p) => sum + p.price * p.subscriberCount, 0).toLocaleString('en-IN')}
            </span></span>
          </div>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((plan) => {
          const Icon = planIcons[plan.name] || Check;
          const colors = planColors[plan.name] || planColors.Basic;
          const pct = totalSubscribers > 0 ? Math.round((plan.subscriberCount / totalSubscribers) * 100) : 0;

          return (
            <Card
              key={plan.id}
              className={`relative hover:shadow-lg transition-shadow ${colors.border} border-2`}
            >
              {plan.name === 'Premium' && (
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground border-0 shadow-sm">
                    Most Popular
                  </Badge>
                </div>
              )}
              <CardContent className="p-6 pt-7">
                {/* Icon & Name */}
                <div className="text-center mb-4">
                  <div className={`w-12 h-12 rounded-xl ${colors.iconBg} flex items-center justify-center mx-auto mb-3`}>
                    <Icon className={`w-6 h-6 ${colors.iconText}`} />
                  </div>
                  <h3 className="font-bold text-lg">{plan.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {plan.description}
                  </p>
                </div>

                {/* Price */}
                <div className="text-center mb-4">
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-3xl font-bold">₹{plan.price.toLocaleString('en-IN')}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    per {plan.duration} month{plan.duration > 1 ? 's' : ''}
                  </p>
                </div>

                {/* Subscribers */}
                <div className="flex items-center justify-center gap-1 mb-4 text-sm">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium">{plan.subscriberCount}</span>
                  <span className="text-muted-foreground">subscribers</span>
                  <span className="text-muted-foreground">({pct}%)</span>
                </div>

                {/* Features */}
                <div className="space-y-2">
                  {plan.features.map((feature, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{feature}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}