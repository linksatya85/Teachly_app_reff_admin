'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Card,
  CardContent,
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  School,
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  Users,
  IndianRupee,
  Copy,
  Check,
  Loader2,
  ToggleLeft,
  ToggleRight,
  Mail,
  Phone,
  Save,
  X,
  ArrowUpDown,
} from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import { toast } from 'sonner';
import { apiGet, apiPost, apiPut, apiDelete } from '@/lib/api';

interface SchoolRow {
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
  userCount: number;
  revenue: number;
  currentTier: string;
  currentRate: number;
  earnings: number;
  createdAt: string;
}

interface SchoolFormData {
  name: string;
  email: string;
  password: string;
  referralCode: string;
  address: string;
  contactPhone: string;
  commissionBelow: number;
  commissionAbove: number;
  userThreshold: number;
}

const emptyForm: SchoolFormData = {
  name: '',
  email: '',
  password: '',
  referralCode: '',
  address: '',
  contactPhone: '',
  commissionBelow: 15,
  commissionAbove: 25,
  userThreshold: 5000,
};

export function SchoolsListPage() {
  const { setSelectedSchoolId } = useAppStore();
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [filteredSchools, setFilteredSchools] = useState<SchoolRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortField, setSortField] = useState<string>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Dialogs
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState<SchoolRow | null>(null);

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editReferralCode, setEditReferralCode] = useState('');
  const [editBelow, setEditBelow] = useState(0);
  const [editAbove, setEditAbove] = useState(0);
  const [editThreshold, setEditThreshold] = useState(0);
  const [savingInline, setSavingInline] = useState(false);

  // Form
  const [form, setForm] = useState<SchoolFormData>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchSchools = useCallback(async () => {
    try {
      const res = await apiGet('/api/super/schools');
      if (res.ok) {
        const data = await res.json();
        setSchools(data.schools);
      }
    } catch (e) {
      console.error('Failed to fetch schools', e);
      toast.error('Failed to load schools');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchools();
  }, [fetchSchools]);

  useEffect(() => {
    let filtered = schools;
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.referralCode?.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.contactPhone?.includes(q)
      );
    }
    if (statusFilter === 'active') filtered = filtered.filter((s) => s.isActive);
    if (statusFilter === 'inactive') filtered = filtered.filter((s) => !s.isActive);

    filtered = [...filtered].sort((a, b) => {
      const aVal = a[sortField as keyof SchoolRow] ?? '';
      const bVal = b[sortField as keyof SchoolRow] ?? '';
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return sortOrder === 'asc'
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });

    setFilteredSchools(filtered);
  }, [schools, search, statusFilter, sortField, sortOrder]);

  const toggleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleCopyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success('Referral code copied!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // ─── Inline Editing ─────────────────────────────────
  const startInlineEdit = (school: SchoolRow) => {
    setEditingId(school.id);
    setEditReferralCode(school.referralCode || '');
    setEditBelow(school.commissionBelow);
    setEditAbove(school.commissionAbove);
    setEditThreshold(school.userThreshold);
  };

  const cancelInlineEdit = () => {
    setEditingId(null);
  };

  const saveInlineEdit = async (id: string) => {
    setSavingInline(true);
    try {
      const res = await apiPut(`/api/super/schools/${id}`, {
          referralCode: editReferralCode || null,
          commissionBelow: editBelow,
          commissionAbove: editAbove,
          userThreshold: editThreshold,
        });
      if (!res.ok) throw new Error('Failed to update');
      toast.success('Updated successfully!');
      setEditingId(null);
      fetchSchools();
    } catch (e) {
      console.error(e);
      toast.error('Failed to save changes');
    } finally {
      setSavingInline(false);
    }
  };

  // ─── Dialog Handlers ────────────────────────────────
  const openAddDialog = () => {
    setForm(emptyForm);
    setShowAddDialog(true);
  };

  const openEditDialog = (school: SchoolRow) => {
    setSelectedSchool(school);
    setForm({
      name: school.name,
      email: school.email,
      password: '',
      referralCode: school.referralCode || '',
      address: school.address || '',
      contactPhone: school.contactPhone || '',
      commissionBelow: school.commissionBelow,
      commissionAbove: school.commissionAbove,
      userThreshold: school.userThreshold,
    });
    setShowEditDialog(true);
  };

  const openDeleteDialog = (school: SchoolRow) => {
    setSelectedSchool(school);
    setShowDeleteDialog(true);
  };

  const handleCreateSchool = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      toast.error('Name, email, and password are required');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiPost('/api/super/schools', form);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create');
      }
      toast.success('School created successfully!');
      setShowAddDialog(false);
      fetchSchools();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to create';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateSchool = async () => {
    if (!selectedSchool) return;
    setSubmitting(true);
    try {
      const res = await apiPut(`/api/super/schools/${selectedSchool.id}`, form);
      if (!res.ok) throw new Error('Failed to update');
      toast.success('School updated successfully!');
      setShowEditDialog(false);
      fetchSchools();
    } catch (e) {
      toast.error('Failed to update school');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSchool = async () => {
    if (!selectedSchool) return;
    setSubmitting(true);
    try {
      const res = await apiDelete(`/api/super/schools/${selectedSchool.id}`);
      if (!res.ok) throw new Error('Failed to delete');
      toast.success('School deleted!');
      setShowDeleteDialog(false);
      fetchSchools();
    } catch (e) {
      toast.error('Failed to delete school');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (school: SchoolRow) => {
    try {
      const res = await apiPut(`/api/super/schools/${school.id}`, { isActive: !school.isActive });
      if (!res.ok) throw new Error('Failed to toggle');
      toast.success(`School ${!school.isActive ? 'activated' : 'deactivated'}`);
      fetchSchools();
    } catch (e) {
      toast.error('Failed to update status');
    }
  };

  const updateForm = (field: keyof SchoolFormData, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div><Skeleton className="h-6 w-48 mb-1" /><Skeleton className="h-4 w-72" /></div>
          <Skeleton className="h-10 w-40" />
        </div>
        <Card><CardContent className="p-6">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full mb-2" />)}</CardContent></Card>
      </div>
    );
  }

  const activeSchools = schools.filter((s) => s.isActive).length;
  const totalRevenue = schools.reduce((sum, s) => sum + s.revenue, 0);
  const totalEarnings = schools.reduce((sum, s) => sum + s.earnings, 0);
  const totalUsers = schools.reduce((sum, s) => sum + s.userCount, 0);

  const renderFormFields = (isEdit: boolean) => (
    <div className="grid gap-4 py-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>School Name *</Label>
          <Input placeholder="e.g. Delhi Public Academy" value={form.name} onChange={(e) => updateForm('name', e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Email *</Label>
          <Input type="email" placeholder="admin@school.edu" value={form.email} onChange={(e) => updateForm('email', e.target.value)} />
        </div>
      </div>
      {!isEdit && (
        <div className="space-y-2">
          <Label>Password *</Label>
          <Input type="password" placeholder="Set initial password" value={form.password} onChange={(e) => updateForm('password', e.target.value)} />
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Referral Code</Label>
          <Input placeholder="e.g. DPA2024" value={form.referralCode} onChange={(e) => updateForm('referralCode', e.target.value.toUpperCase())} className="font-mono" />
        </div>
        <div className="space-y-2">
          <Label>Contact Phone</Label>
          <Input placeholder="+91 98765 43210" value={form.contactPhone} onChange={(e) => updateForm('contactPhone', e.target.value)} />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Address</Label>
        <Input placeholder="Full address" value={form.address} onChange={(e) => updateForm('address', e.target.value)} />
      </div>
      <div className="pt-2 border-t">
        <p className="text-sm font-medium mb-3">Commission Configuration</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Below Threshold (%)</Label>
            <div className="relative">
              <Input type="number" min={0} max={100} step={0.5} value={form.commissionBelow} onChange={(e) => updateForm('commissionBelow', parseFloat(e.target.value) || 0)} className="pr-8" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">%</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Above Threshold (%)</Label>
            <div className="relative">
              <Input type="number" min={0} max={100} step={0.5} value={form.commissionAbove} onChange={(e) => updateForm('commissionAbove', parseFloat(e.target.value) || 0)} className="pr-8" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">%</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label>User Threshold</Label>
            <Input type="number" min={1} step={1} value={form.userThreshold} onChange={(e) => updateForm('userThreshold', parseInt(e.target.value) || 0)} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Below threshold: {form.commissionBelow}% commission | Above: {form.commissionAbove}% commission
        </p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manage Schools</h1>
          <p className="text-muted-foreground text-sm mt-1">
            View &amp; edit school commissions, referral codes, and details
          </p>
        </div>
        <Button onClick={openAddDialog} className="w-fit">
          <Plus className="w-4 h-4 mr-2" />Add School
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Active Schools', value: `${activeSchools}/${schools.length}`, icon: School, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { title: 'Total Users', value: totalUsers, icon: Users, color: 'text-amber-600', bg: 'bg-amber-50' },
          { title: 'Total Revenue', value: `\u20B9${totalRevenue.toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-violet-600', bg: 'bg-violet-50' },
          { title: 'Total Earnings', value: `\u20B9${Math.round(totalEarnings).toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-rose-600', bg: 'bg-rose-50' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${card.bg}`}><Icon className={`w-4 h-4 ${card.color}`} /></div>
                  <div>
                    <p className="text-xs text-muted-foreground">{card.title}</p>
                    <p className="text-lg font-bold">{card.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search by name, code, email, phone..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <div className="flex gap-2">
              {(['all', 'active', 'inactive'] as const).map((f) => (
                <Button key={f} variant={statusFilter === f ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(f)} className="capitalize">{f}</Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Schools Table */}
      <Card>
        <CardContent className="p-0">
          <div className="max-h-[600px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button className="flex items-center gap-1" onClick={() => toggleSort('name')}>School <ArrowUpDown className="w-3 h-3" /></button>
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    <button className="flex items-center gap-1" onClick={() => toggleSort('referralCode')}>Referral Code <ArrowUpDown className="w-3 h-3" /></button>
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">Contact</TableHead>
                  <TableHead>
                    <button className="flex items-center gap-1" onClick={() => toggleSort('userCount')}>Users <ArrowUpDown className="w-3 h-3" /></button>
                  </TableHead>
                  <TableHead className="hidden md:table-cell">Revenue</TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead className="text-center">Commission Config</TableHead>
                  <TableHead className="hidden xl:table-cell">Progress</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSchools.map((school) => {
                  const progress = Math.min(100, (school.userCount / school.userThreshold) * 100);
                  const isEditing = editingId === school.id;

                  return (
                    <TableRow key={school.id} className={isEditing ? 'bg-primary/5' : ''}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0"><School className="w-4 h-4" /></div>
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate max-w-[180px]">{school.name}</p>
                            <p className="text-xs text-muted-foreground truncate max-w-[180px]">{school.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <Input className="h-8 w-28 font-mono text-xs" value={editReferralCode} onChange={(e) => setEditReferralCode(e.target.value.toUpperCase())} />
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">{school.referralCode || '—'}</code>
                            {school.referralCode && (
                              <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={(e) => { e.stopPropagation(); handleCopyCode(school.referralCode!, school.id); }}>
                                {copiedId === school.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                              </Button>
                            )}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="space-y-0.5 text-xs text-muted-foreground">
                          {school.contactPhone && <div className="flex items-center gap-1"><Phone className="w-3 h-3 shrink-0" />{school.contactPhone}</div>}
                          {school.address && <div className="truncate max-w-[160px]">{school.address}</div>}
                        </div>
                      </TableCell>
                      <TableCell><span className="font-medium">{school.userCount}</span></TableCell>
                      <TableCell className="hidden md:table-cell"><span className="font-medium">&#8377;{school.revenue.toLocaleString('en-IN')}</span></TableCell>
                      <TableCell>
                        {school.currentTier === 'ABOVE' ? (
                          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0">ABOVE</Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0">BELOW</Badge>
                        )}
                      </TableCell>
                      {/* Commission Config - Inline Editable */}
                      <TableCell className="text-center">
                        {isEditing ? (
                          <div className="flex flex-col gap-1.5 min-w-[180px]">
                            <div className="flex items-center gap-1.5">
                              <Label className="text-[10px] text-muted-foreground w-8 shrink-0">Below</Label>
                              <div className="relative flex-1">
                                <Input type="number" min={0} max={100} step={0.5} className="h-7 pr-6 text-xs" value={editBelow} onChange={(e) => setEditBelow(parseFloat(e.target.value) || 0)} />
                                <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">%</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Label className="text-[10px] text-muted-foreground w-8 shrink-0">Above</Label>
                              <div className="relative flex-1">
                                <Input type="number" min={0} max={100} step={0.5} className="h-7 pr-6 text-xs" value={editAbove} onChange={(e) => setEditAbove(parseFloat(e.target.value) || 0)} />
                                <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">%</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Label className="text-[10px] text-muted-foreground w-8 shrink-0">Thresh</Label>
                              <Input type="number" min={1} step={1} className="h-7 text-xs flex-1" value={editThreshold} onChange={(e) => setEditThreshold(parseInt(e.target.value) || 0)} />
                            </div>
                            <div className="flex gap-1 mt-1">
                              <Button size="sm" className="h-7 text-xs flex-1" onClick={() => saveInlineEdit(school.id)} disabled={savingInline}>
                                {savingInline ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}Save
                              </Button>
                              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={cancelInlineEdit}><X className="w-3 h-3" /></Button>
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs space-y-0.5">
                            <div>Below: <span className="font-semibold">{school.commissionBelow}%</span> | Above: <span className="font-semibold">{school.commissionAbove}%</span></div>
                            <div className="text-muted-foreground">Threshold: {school.userThreshold} users</div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="hidden xl:table-cell">
                        <div className="flex items-center gap-2 min-w-[100px]">
                          <Progress value={progress} className="h-2 flex-1" />
                          <span className="text-xs text-muted-foreground w-8 text-right">{Math.round(progress)}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleToggleActive(school)} title={school.isActive ? 'Deactivate' : 'Activate'}>
                          {school.isActive ? <ToggleRight className="w-4 h-4 text-emerald-600" /> : <ToggleLeft className="w-4 h-4 text-muted-foreground" />}
                        </Button>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          {!isEditing && (
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startInlineEdit(school)} title="Edit Commission & Code">
                              <Edit2 className="w-4 h-4" />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedSchoolId(school.id)} title="View Details">
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditDialog(school)} title="Edit Full Details">
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => openDeleteDialog(school)} title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredSchools.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-12">
                      <div className="space-y-2">
                        <School className="w-10 h-10 mx-auto text-muted-foreground/40" />
                        <p className="text-muted-foreground">No schools found</p>
                        <Button variant="outline" size="sm" onClick={openAddDialog}><Plus className="w-4 h-4 mr-1" />Add your first school</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Add Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New School</DialogTitle>
            <DialogDescription>Create a school admin account with commission settings</DialogDescription>
          </DialogHeader>
          {renderFormFields(false)}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
            <Button onClick={handleCreateSchool} disabled={submitting}>
              {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating...</> : 'Create School'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit School</DialogTitle>
            <DialogDescription>Update school details and commission configuration</DialogDescription>
          </DialogHeader>
          {renderFormFields(true)}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>Cancel</Button>
            <Button onClick={handleUpdateSchool} disabled={submitting}>
              {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving...</> : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete School</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{selectedSchool?.name}</strong>? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteSchool} disabled={submitting} className="bg-destructive text-white hover:bg-destructive/90">
              {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Deleting...</> : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}