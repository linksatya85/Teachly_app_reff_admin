import { create } from 'zustand';

export type Page =
  | 'dashboard'
  | 'users'
  | 'user-detail'
  | 'plans'
  | 'withdrawals'
  | 'super-dashboard'
  | 'super-schools'
  | 'school-detail';

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  referralCode: string | null;
  schoolName: string | null;
}

interface AuthState {
  admin: AdminUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AppState {
  auth: AuthState;
  currentPage: Page;
  selectedUserId: string | null;
  selectedSchoolId: string | null;
  sidebarOpen: boolean;

  setAuth: (admin: AdminUser | null) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  setPage: (page: Page) => void;
  setSelectedUserId: (id: string | null) => void;
  setSelectedSchoolId: (id: string | null) => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  auth: { admin: null, isAuthenticated: false, isLoading: true },
  currentPage: 'dashboard',
  selectedUserId: null,
  selectedSchoolId: null,
  sidebarOpen: false,

  setAuth: (admin) => set({ auth: { admin, isAuthenticated: !!admin, isLoading: false } }),
  logout: () => set({ auth: { admin: null, isAuthenticated: false, isLoading: false }, currentPage: 'dashboard', selectedUserId: null, selectedSchoolId: null }),
  setLoading: (loading) => set((state) => ({ auth: { ...state.auth, isLoading: loading } })),
  setPage: (page) => set({ currentPage: page, sidebarOpen: false }),
  setSelectedUserId: (id) => set({ selectedUserId: id, currentPage: 'user-detail', sidebarOpen: false }),
  setSelectedSchoolId: (id) => set({ selectedSchoolId: id, currentPage: 'school-detail', sidebarOpen: false }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));