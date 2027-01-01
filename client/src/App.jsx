import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  FileCheck2,
  FileText,
  FolderKanban,
  FolderPlus,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  deleteCase,
  extractApiError,
  getAdminUsers,
  getAuditLogs,
  getCaseById,
  getCaseRequests,
  getCases,
  getCurrentUser,
  getDashboard,
  getHealth,
  getLawyers,
  getMasterItems,
  getPendingDocuments,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
  toggleAdminUserStatus,
  toggleLawyerStatus,
} from './services/api.js';
import LoginPage from './pages/LoginPage.jsx';
import SuperAdminDashboard from './pages/SuperAdminDashboard.jsx';
import SuperAdminUsersPage from './pages/SuperAdminUsersPage.jsx';
import MasterDataPage from './pages/MasterDataPage.jsx';
import AuditLogsPage from './pages/AuditLogsPage.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import DocumentApprovalsPage from './pages/DocumentApprovalsPage.jsx';
import CaseRequestsPage from './pages/CaseRequestsPage.jsx';
import LawyerDashboard from './pages/LawyerDashboard.jsx';
import UserDashboard from './pages/UserDashboard.jsx';
import CasesPage from './pages/CasesPage.jsx';
import CaseDetailPage from './pages/CaseDetailPage.jsx';
import LawyersPage from './pages/LawyersPage.jsx';
import Breadcrumbs from './components/Breadcrumbs.jsx';
import { RoleBadge } from './components/StatusBadge.jsx';
import CaseFormDialog from './components/CaseFormDialog.jsx';
import LawyerFormDialog from './components/LawyerFormDialog.jsx';
import UserFormDialog from './components/UserFormDialog.jsx';
import HearingUploadDialog from './components/HearingUploadDialog.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';

function getNavForRole(role) {
  switch (role) {
    case 'Super Admin':
      return [
        { id: 'dashboard', label: 'Executive Overview', Icon: ShieldCheck },
        { id: 'users', label: 'Users & Roles', Icon: Users },
        { id: 'master', label: 'Master Data', Icon: Database },
        { id: 'audit', label: 'System Audit Log', Icon: FileText },
        { id: 'cases', label: 'Global Cases', Icon: FolderKanban },
        { id: 'lawyers', label: 'Advocate Directory', Icon: Scale },
      ];
    case 'Admin':
      return [
        { id: 'dashboard', label: 'Legal Cell Dashboard', Icon: LayoutDashboard },
        { id: 'cases', label: 'Manage Cases', Icon: FolderKanban },
        { id: 'approvals', label: 'Document Approvals', Icon: FileCheck2 },
        { id: 'requests', label: 'Case Requests', Icon: FolderPlus },
        { id: 'lawyers', label: 'Panel Lawyers', Icon: Users },
      ];
    case 'Lawyer':
      return [
        { id: 'dashboard', label: 'Counsel Workbench', Icon: LayoutDashboard },
        { id: 'cases', label: 'My Assigned Cases', Icon: FolderKanban },
      ];
    case 'User':
    default:
      return [
        { id: 'dashboard', label: 'Case Tracker Portal', Icon: LayoutDashboard },
        { id: 'cases', label: 'Search All Cases', Icon: FolderKanban },
        { id: 'requests', label: 'Submit Case Request', Icon: FolderPlus },
        { id: 'lawyers', label: 'Advocate Contacts', Icon: Users },
      ];
  }
}

const VIEW_LABELS = {
  dashboard: 'Dashboard',
  cases: 'Court Cases',
  caseDetail: 'Case Dossier',
  lawyers: 'Panel Advocates',
  users: 'Users & Roles',
  master: 'Master Data (Courts & Categories)',
  audit: 'System Audit Log',
  approvals: 'Document Approvals',
  requests: 'Case Requests',
};

function BrandLogo({ imgError, onImgError }) {
  if (imgError) {
    return (
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-white/25 bg-white/10 text-white"
        aria-hidden="true"
      >
        <Scale className="h-5 w-5" />
      </div>
    );
  }
  return (
    <img
      src="/bsphcl-logo.png"
      alt="BSPHCL Crest"
      width={36}
      height={36}
      onError={onImgError}
      className="h-9 w-9 shrink-0 rounded border border-white bg-white object-contain p-0.5"
    />
  );
}

export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [activeView, setActiveView] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const [health, setHealth] = useState({ status: 'checking', database: 'connecting' });
  const [dashboardData, setDashboardData] = useState(null);
  const [cases, setCases] = useState([]);
  const [lawyers, setLawyers] = useState([]);
  const [courts, setCourts] = useState([]);
  const [categories, setCategories] = useState([]);

  // Role-specific data states
  const [adminUsers, setAdminUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [pendingDocs, setPendingDocs] = useState([]);
  const [caseRequests, setCaseRequests] = useState([]);

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');

  const [selectedCase, setSelectedCase] = useState(null);
  const [selectedCaseLoading, setSelectedCaseLoading] = useState(false);

  const [caseFilters, setCaseFilters] = useState({
    search: '',
    courtName: 'All',
    category: 'All',
    status: 'All',
    lawyerId: '',
    lawyerLabel: '',
  });

  // Modals
  const [caseDialogOpen, setCaseDialogOpen] = useState(false);
  const [editingCase, setEditingCase] = useState(null);
  const [lawyerDialogOpen, setLawyerDialogOpen] = useState(false);
  const [editingLawyer, setEditingLawyer] = useState(null);
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [hearingModalState, setHearingModalState] = useState({ open: false, caseItem: null, tab: 'hearing' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingCase, setDeletingCase] = useState(false);

  const [toast, setToast] = useState('');

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  const handleLogout = useCallback(() => {
    setStoredToken('');
    setAuthUser(null);
    setActiveView('dashboard');
    setSelectedCase(null);
    setDashboardData(null);
    setCases([]);
    setLawyers([]);
    setAdminUsers([]);
    setAuditLogs([]);
    setPendingDocs([]);
    setCaseRequests([]);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      handleLogout();
      setToast('Session expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  // Verify existing JWT on boot
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    getCurrentUser()
      .then((user) => {
        setAuthUser(user);
      })
      .catch(() => {
        setStoredToken('');
        setAuthUser(null);
      })
      .finally(() => {
        setAuthChecking(false);
      });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const role = authUser?.role || '';

  useEffect(() => {
    if (!authUser) {
      document.title = 'Sign In | BSPHCL CCMS';
      return;
    }
    if (activeView === 'caseDetail' && selectedCase?.caseNumber) {
      document.title = `${selectedCase.caseNumber} | BSPHCL CCMS (${role})`;
    } else {
      document.title = `${VIEW_LABELS[activeView] || 'Dashboard'} | BSPHCL CCMS (${role})`;
    }
  }, [authUser, role, activeView, selectedCase]);

  const loadRoleWorkspaceData = useCallback(async () => {
    if (!authUser) return;
    setDataLoading(true);
    setDataError('');

    try {
      const includeInactiveMaster = authUser.role === 'Super Admin';
      const [healthRes, dashRes, casesRes, lawyersRes, masterRes] = await Promise.all([
        getHealth().catch(() => ({ status: 'degraded', database: 'disconnected' })),
        getDashboard(),
        getCases(),
        getLawyers({ includeInactive: includeInactiveMaster ? 'true' : 'false' }),
        getMasterItems(includeInactiveMaster),
      ]);

      setHealth(healthRes);
      setDashboardData(dashRes);
      setCases(casesRes);
      setLawyers(lawyersRes);
      setCourts(masterRes.courts || []);
      setCategories(masterRes.categories || []);

      if (authUser.role === 'Super Admin') {
        const [usersRes, logsRes] = await Promise.all([
          getAdminUsers(),
          getAuditLogs({ limit: 100 }),
        ]);
        setAdminUsers(usersRes);
        setAuditLogs(logsRes);
      } else if (authUser.role === 'Admin') {
        const [docsRes, reqsRes] = await Promise.all([
          getPendingDocuments('All'),
          getCaseRequests(),
        ]);
        setPendingDocs(docsRes);
        setCaseRequests(reqsRes);
      } else if (authUser.role === 'User') {
        const reqsRes = await getCaseRequests();
        setCaseRequests(reqsRes);
      }
    } catch (err) {
      setDataError(extractApiError(err, 'Unable to load workspace data.'));
    } finally {
      setDataLoading(false);
    }
  }, [authUser]);

  useEffect(() => {
    if (authUser) {
      loadRoleWorkspaceData();
    }
  }, [authUser, loadRoleWorkspaceData]);

  const handleAuthenticated = (token, user) => {
    setStoredToken(token);
    setAuthUser(user);
    setActiveView('dashboard');
    setCaseFilters({
      search: '',
      courtName: 'All',
      category: 'All',
      status: 'All',
      lawyerId: '',
      lawyerLabel: '',
    });
    showToast(`Signed in as ${user.fullName} (${user.role})`);
  };

  const navigateTo = (viewId) => {
    setActiveView(viewId);
    setMobileMenuOpen(false);
  };

  const openCaseDetail = async (caseId) => {
    setActiveView('caseDetail');
    setMobileMenuOpen(false);
    setSelectedCaseLoading(true);
    try {
      const detail = await getCaseById(caseId);
      setSelectedCase(detail);
    } catch (err) {
      setSelectedCase(null);
      showToast(extractApiError(err, 'Access denied or case not found.'));
    } finally {
      setSelectedCaseLoading(false);
    }
  };

  const handleMutationSuccess = async (message, refreshCaseId = null) => {
    await loadRoleWorkspaceData();
    if (refreshCaseId && activeView === 'caseDetail') {
      try {
        const fresh = await getCaseById(refreshCaseId);
        setSelectedCase(fresh);
      } catch {
        setSelectedCase(null);
      }
    }
    if (message) showToast(message);
  };

  const handleConfirmDeleteCase = async () => {
    if (!deleteTarget?._id) return;
    setDeletingCase(true);
    try {
      const num = deleteTarget.caseNumber;
      await deleteCase(deleteTarget._id);
      setDeleteTarget(null);
      if (activeView === 'caseDetail' && selectedCase?._id === deleteTarget._id) {
        setSelectedCase(null);
        setActiveView('cases');
      }
      await handleMutationSuccess(`Deleted case ${num}`);
    } catch (err) {
      showToast(extractApiError(err, 'Unable to delete case.'));
    } finally {
      setDeletingCase(false);
    }
  };

  const handleToggleUserStatus = async (userItem) => {
    try {
      const updated = await toggleAdminUserStatus(userItem._id, !userItem.isActive);
      await handleMutationSuccess(
        `${updated.fullName} is now ${updated.isActive ? 'Active' : 'Inactive'}.`
      );
    } catch (err) {
      showToast(extractApiError(err, 'Failed to change account status.'));
    }
  };

  const handleToggleLawyerStatus = async (lawyerItem) => {
    try {
      const updated = await toggleLawyerStatus(lawyerItem._id, lawyerItem.isActive === false);
      await handleMutationSuccess(
        `${updated.fullName} ${updated.isActive ? 'activated' : 'deactivated'}.`
      );
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update lawyer status.'));
    }
  };

  const navItems = useMemo(() => getNavForRole(role), [role]);

  const breadcrumbItems = useMemo(() => {
    const base = [
      { label: 'Home', onClick: () => navigateTo('dashboard') },
      { label: `${role} Portal`, onClick: () => navigateTo('dashboard') },
    ];
    if (activeView === 'dashboard') {
      return [...base, { label: VIEW_LABELS.dashboard }];
    }
    if (activeView === 'caseDetail') {
      return [
        ...base,
        { label: 'Cases', onClick: () => navigateTo('cases') },
        { label: selectedCase?.caseNumber || 'Case Dossier' },
      ];
    }
    return [...base, { label: VIEW_LABELS[activeView] || activeView }];
  }, [role, activeView, selectedCase]);

  if (authChecking) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F8FAFC] text-xs font-semibold text-[#0F2A5C]">
        Verifying BSPHCL CCMS session…
      </div>
    );
  }

  if (!authUser) {
    return <LoginPage onAuthenticated={handleAuthenticated} />;
  }

  const isNavCurrent = (id) => {
    if (id === 'cases' && activeView === 'caseDetail') return true;
    return activeView === id;
  };

  const activeCourtsOnly = courts.filter((c) => c.isActive !== false);
  const activeCategoriesOnly = categories.filter((c) => c.isActive !== false);
  const activeLawyersOnly = lawyers.filter((l) => l.isActive !== false);

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900 lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Official Navy Sidebar (#0F2A5C) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between border-r border-[#0B1F44] bg-[#0F2A5C] text-white transition-transform lg:static lg:w-auto lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between border-b border-white/15 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <BrandLogo imgError={logoFailed} onImgError={() => setLogoFailed(true)} />
              <div>
                <p className="text-xs font-bold tracking-wide text-white">BSPHCL CCMS</p>
                <p className="text-[11px] text-slate-300">eCourts Legal Portal</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-white/20 text-white lg:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Primary" className="p-3">
            <ul className="space-y-1">
              {navItems.map((item) => {
                const { Icon } = item;
                const current = isNavCurrent(item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      aria-current={current ? 'page' : undefined}
                      className={`flex min-h-10 w-full items-center gap-2.5 rounded px-3 py-2 text-left text-xs font-semibold transition ${
                        current
                          ? 'border-l-4 border-white bg-[#0B1F44] text-white'
                          : 'text-slate-200 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {role === 'Admin' || role === 'Super Admin' ? (
            <div className="mx-3 mt-2 rounded border border-white/20 bg-[#0B1F44] p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Docket Action
              </p>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setEditingCase(null);
                  setCaseDialogOpen(true);
                }}
                className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded bg-white px-3 py-1.5 text-xs font-bold text-[#0F2A5C] hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Register New Case</span>
              </button>
            </div>
          ) : null}
        </div>

        <div className="border-t border-white/15 p-3.5 text-[11px] text-slate-200">
          <div className="flex items-center justify-between">
            <span className="font-semibold">Database Status</span>
            <span
              className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                health.database === 'connected'
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
                  : 'border-amber-400/50 bg-amber-500/20 text-amber-100'
              }`}
            >
              {health.database === 'connected' ? 'Atlas Live' : 'Checking'}
            </span>
          </div>
          <p className="mt-1 text-slate-300">Vidyut Bhawan · Patna</p>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex min-w-0 flex-col" {...(mobileMenuOpen ? { inert: '' } : {})}>
        {/* Top Institutional Header */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F2A5C] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2.5">
              <img
                src="/bsphcl-logo.png"
                alt="BSPHCL"
                width={32}
                height={32}
                className="hidden h-8 w-8 rounded border border-[#E2E8F0] object-contain p-0.5 sm:block"
              />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Bihar State Power Holding Company Limited
                </p>
                <p className="text-xs font-bold text-[#0F2A5C] sm:text-sm">
                  Court Case Management System (CCMS)
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1">
              <div className="text-right">
                <p className="text-xs font-bold text-slate-900">{authUser.fullName}</p>
                <p className="hidden text-[10px] text-slate-500 sm:block">{authUser.department}</p>
              </div>
              <RoleBadge role={authUser.role} />
            </div>

            <button
              type="button"
              onClick={loadRoleWorkspaceData}
              aria-label="Refresh data"
              className="inline-flex min-h-9 items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#0F2A5C]" aria-hidden="true" />
              <span className="hidden md:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-9 items-center gap-1 rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <div role="status" aria-live="polite" className="px-4 pt-3 sm:px-6">
          {toast ? (
            <div className="flex items-center justify-between gap-2 rounded border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>{toast}</span>
              </div>
              <button
                type="button"
                onClick={() => setToast('')}
                aria-label="Dismiss message"
                className="rounded p-0.5 text-emerald-800 hover:bg-emerald-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6">
          <Breadcrumbs items={breadcrumbItems} />

          {dataError ? (
            <div role="alert" className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-xs text-red-900">
              {dataError}
            </div>
          ) : null}

          {/* Role-Specific Dashboards */}
          {activeView === 'dashboard' && role === 'Super Admin' ? (
            <SuperAdminDashboard
              data={dashboardData}
              loading={dataLoading}
              onNavigate={navigateTo}
            />
          ) : null}

          {activeView === 'dashboard' && role === 'Admin' ? (
            <AdminDashboard
              data={dashboardData}
              loading={dataLoading}
              onOpenCase={openCaseDetail}
              onOpenNewCase={() => {
                setEditingCase(null);
                setCaseDialogOpen(true);
              }}
              onNavigate={navigateTo}
              onNavigateCasesStatus={(status) => {
                setCaseFilters({
                  search: '',
                  courtName: 'All',
                  category: 'All',
                  status,
                  lawyerId: '',
                  lawyerLabel: '',
                });
                navigateTo('cases');
              }}
            />
          ) : null}

          {activeView === 'dashboard' && role === 'Lawyer' ? (
            <LawyerDashboard
              user={authUser}
              data={dashboardData}
              cases={cases}
              loading={dataLoading}
              onOpenCase={openCaseDetail}
              onQuickHearing={(c) => setHearingModalState({ open: true, caseItem: c, tab: 'hearing' })}
              onQuickUploadPdf={(c) => setHearingModalState({ open: true, caseItem: c, tab: 'pdf' })}
              onNavigate={navigateTo}
            />
          ) : null}

          {activeView === 'dashboard' && role === 'User' ? (
            <UserDashboard
              user={authUser}
              data={dashboardData}
              cases={cases}
              loading={dataLoading}
              onOpenCase={openCaseDetail}
              onNavigate={navigateTo}
            />
          ) : null}

          {/* Super Admin Pages */}
          {activeView === 'users' && role === 'Super Admin' ? (
            <SuperAdminUsersPage
              users={adminUsers}
              loading={dataLoading}
              currentUserId={authUser._id}
              onCreateUser={() => {
                setEditingUser(null);
                setUserDialogOpen(true);
              }}
              onEditUser={(u) => {
                setEditingUser(u);
                setUserDialogOpen(true);
              }}
              onToggleStatus={handleToggleUserStatus}
            />
          ) : null}

          {activeView === 'master' && role === 'Super Admin' ? (
            <MasterDataPage
              courts={courts}
              categories={categories}
              onRefresh={(msg) => handleMutationSuccess(msg)}
            />
          ) : null}

          {activeView === 'audit' && role === 'Super Admin' ? (
            <AuditLogsPage logs={auditLogs} loading={dataLoading} />
          ) : null}

          {/* Admin Document Approvals */}
          {activeView === 'approvals' && (role === 'Admin' || role === 'Super Admin') ? (
            <DocumentApprovalsPage
              documents={pendingDocs}
              loading={dataLoading}
              onReviewed={(msg) => handleMutationSuccess(msg)}
              onOpenCase={openCaseDetail}
            />
          ) : null}

          {/* Case Requests (User & Admin/Super Admin) */}
          {activeView === 'requests' && role !== 'Lawyer' ? (
            <CaseRequestsPage
              role={role}
              requests={caseRequests}
              loading={dataLoading}
              courts={activeCourtsOnly}
              categories={activeCategoriesOnly}
              lawyers={activeLawyersOnly}
              onChanged={(msg) => handleMutationSuccess(msg)}
              onOpenCase={openCaseDetail}
            />
          ) : null}

          {/* Shared RBAC-Enforced Cases Table */}
          {activeView === 'cases' ? (
            <CasesPage
              role={role}
              cases={cases}
              loading={dataLoading}
              courts={activeCourtsOnly}
              categories={activeCategoriesOnly}
              filters={caseFilters}
              onFiltersChange={setCaseFilters}
              onOpenCase={openCaseDetail}
              onOpenNewCase={() => {
                setEditingCase(null);
                setCaseDialogOpen(true);
              }}
              onEditCase={(c) => {
                setEditingCase(c);
                setCaseDialogOpen(true);
              }}
              onDeleteCase={(c) => setDeleteTarget(c)}
              onQuickHearing={(c) => setHearingModalState({ open: true, caseItem: c, tab: 'hearing' })}
              onQuickUploadPdf={(c) => setHearingModalState({ open: true, caseItem: c, tab: 'pdf' })}
            />
          ) : null}

          {/* Shared RBAC-Enforced Case Detail */}
          {activeView === 'caseDetail' ? (
            <CaseDetailPage
              role={role}
              caseItem={selectedCase}
              loading={selectedCaseLoading}
              onBack={() => navigateTo('cases')}
              onEditCase={(c) => {
                setEditingCase(c);
                setCaseDialogOpen(true);
              }}
              onDeleteCase={(c) => setDeleteTarget(c)}
              onCaseUpdated={(updated, msg) => {
                setSelectedCase(updated);
                handleMutationSuccess(msg, null);
              }}
            />
          ) : null}

          {/* Panel Lawyers Directory */}
          {activeView === 'lawyers' && role !== 'Lawyer' ? (
            <LawyersPage
              role={role}
              lawyers={lawyers}
              loading={dataLoading}
              onAddLawyer={() => {
                setEditingLawyer(null);
                setLawyerDialogOpen(true);
              }}
              onEditLawyer={(l) => {
                setEditingLawyer(l);
                setLawyerDialogOpen(true);
              }}
              onToggleLawyerStatus={handleToggleLawyerStatus}
              onViewLawyerCases={(lawyer) => {
                setCaseFilters({
                  search: '',
                  courtName: 'All',
                  category: 'All',
                  status: 'All',
                  lawyerId: lawyer._id,
                  lawyerLabel: lawyer.fullName,
                });
                navigateTo('cases');
              }}
            />
          ) : null}
        </main>

        <footer className="border-t border-[#E2E8F0] bg-white px-6 py-2.5 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>BSPHCL Court Case Management System (CCMS) · Institutional RBAC Edition</span>
            <span>
              Logged in: {authUser.fullName} ({authUser.role})
            </span>
          </div>
        </footer>
      </div>

      {/* Modals */}
      <CaseFormDialog
        isOpen={caseDialogOpen}
        onClose={() => {
          setCaseDialogOpen(false);
          setEditingCase(null);
        }}
        initialCase={editingCase}
        lawyers={activeLawyersOnly}
        courts={activeCourtsOnly}
        categories={activeCategoriesOnly}
        onSaved={(saved, isEdit) =>
          handleMutationSuccess(
            isEdit ? `Updated case ${saved.caseNumber}` : `Registered case ${saved.caseNumber}`,
            saved._id
          )
        }
      />

      <LawyerFormDialog
        isOpen={lawyerDialogOpen}
        onClose={() => {
          setLawyerDialogOpen(false);
          setEditingLawyer(null);
        }}
        initialLawyer={editingLawyer}
        onSaved={(saved, isEdit) =>
          handleMutationSuccess(
            isEdit ? `Updated advocate ${saved.fullName}` : `Added advocate ${saved.fullName}`
          )
        }
      />

      <UserFormDialog
        isOpen={userDialogOpen}
        onClose={() => {
          setUserDialogOpen(false);
          setEditingUser(null);
        }}
        initialUser={editingUser}
        lawyers={lawyers}
        onSaved={(saved, isEdit) =>
          handleMutationSuccess(
            isEdit ? `Updated user ${saved.fullName}` : `Created user ${saved.fullName} (${saved.role})`
          )
        }
      />

      <HearingUploadDialog
        isOpen={hearingModalState.open}
        onClose={() => setHearingModalState({ open: false, caseItem: null, tab: 'hearing' })}
        caseItem={hearingModalState.caseItem}
        initialTab={hearingModalState.tab}
        onSaved={(updated, msg) => {
          if (selectedCase?._id === updated._id) setSelectedCase(updated);
          handleMutationSuccess(msg, null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteCase}
        title="Delete Court Case"
        message={
          deleteTarget
            ? `Are you sure you want to permanently remove ${deleteTarget.caseNumber} (${deleteTarget.title})?`
            : ''
        }
        isBusy={deletingCase}
      />
    </div>
  );
}
