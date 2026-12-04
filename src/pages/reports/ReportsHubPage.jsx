/**
 * src/pages/reports/ReportsHubPage.jsx
 * Central Reports Hub displaying available report modules and catalogs.
 * Live API only — groups reports by business area and filters based on user permissions.
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  RefreshCw,
  AlertCircle,
  Search,
  FileText,
} from 'lucide-react';
import { PageHeader, Card, Button, Input } from '../../components/ui';
import { IconChartBar } from '../../constants/icons';
import { useAuthContext } from '../../context/AuthContext';
import { hasRolePermission } from '../../constants/roles';
import { reportService } from '../../services';
import { REPORT_CONFIGS } from './reportConfigs';

const SHOW_LEGACY_CATALOG = true;

const HIDDEN_LEGACY_SLUGS = new Set([
  'project-status',
  'project-cost',
  'tax-summary',
  'product-sales',
]);

const EXTRA_INDIVIDUAL_REPORTS = [
  {
    code: 'RPT-EXPIRY',
    name: 'Quotation Expiry Alert',
    description: 'Open quotations whose validity ends within the next 7, 15, or 30 days.',
    area: 'Orders',
    endpoint: '/api/reports/quotation-expiry',
  },
  {
    code: 'RPT-MIS',
    name: 'Monthly Sales MIS',
    description: 'Month-by-month inquiries, quotations, orders, revenue, conversion %, and MoM growth.',
    area: 'Sales & CRM',
    endpoint: '/api/reports/monthly-mis',
  },
  {
    code: 'RPT-DORMANT',
    name: 'Dormant Clients',
    description: 'Clients with no orders for 3, 6, or 12+ months, sorted longest inactive first.',
    area: 'Master Directories',
    endpoint: '/api/reports/dormant-clients',
  },
  {
    code: 'RPT-ACTIVITY',
    name: 'Sales Activity & Meeting Log',
    description: 'Chronological log of inquiry activities, quotation negotiations, deal negotiations, and meetings.',
    area: 'Sales & CRM',
    endpoint: '/api/reports/sales-activity',
  },
  {
    code: 'RPT-CYCLE',
    name: 'Sales Cycle Duration',
    description: 'Stage-by-stage days from Inquiry to Deal, Quotation, and Confirmed Order.',
    area: 'Sales & CRM',
    endpoint: '/api/reports/sales-cycle',
  },
];

// Role access matrix mapped by endpoint slug
const REPORT_ROLE_ACCESS = {
  'inquiry-register': ['ADMIN', 'MANAGER', 'USER'],
  'pending-follow-up': ['ADMIN', 'MANAGER', 'USER'],
  'sales-funnel': ['ADMIN', 'MANAGER'],
  'lost-business': ['ADMIN', 'MANAGER'],
  'lead-source-performance': ['ADMIN', 'MANAGER'],
  'deal-pipeline': ['ADMIN', 'MANAGER', 'USER'],
  'quotation-register': ['ADMIN', 'MANAGER', 'USER'],
  'price-discount': ['ADMIN', 'MANAGER'],
  'order-book': ['ADMIN', 'MANAGER'],
  'pending-delivery': ['ADMIN', 'MANAGER'],
  'product-sales': ['ADMIN', 'MANAGER'],
  'tax-summary': ['ADMIN', 'MANAGER'],
  'client-business': ['ADMIN', 'MANAGER', 'USER'],
  'salesperson-scorecard': ['ADMIN', 'MANAGER', 'USER'],
  'project-status': ['ADMIN', 'MANAGER'],
  'project-cost': ['ADMIN', 'MANAGER'],
  'pending-approvals': ['ADMIN', 'MANAGER', 'USER'],
  'approval-history': ['ADMIN', 'MANAGER'],
  'client-directory': ['ADMIN', 'MANAGER', 'USER'],
  'vendor-compliance': ['ADMIN', 'MANAGER', 'PROCUREMENT'],
  'product-catalogue': ['ADMIN', 'MANAGER', 'USER'],
  'quotation-expiry': ['ADMIN', 'MANAGER', 'USER'],
  'monthly-mis': ['ADMIN', 'MANAGER'],
  'dormant-clients': ['ADMIN', 'MANAGER', 'USER'],
  'sales-activity': ['ADMIN', 'MANAGER', 'USER'],
  'sales-cycle': ['ADMIN', 'MANAGER'],
};

// Fixed display order of business areas
const AREA_ORDER = [
  'Sales & CRM',
  'Quotations & Orders',
  'People & Scorecards',
  'Projects',
  'Approvals & Governance',
  'Master Directories',
];

// Extract slug from endpoint path
const getSlug = (endpoint = '') => endpoint.split('/').filter(Boolean).pop();

// Convert backend API endpoint to frontend route
const toFrontendRoute = (endpoint = '') => `/reports/${getSlug(endpoint)}`;

// Evaluate role access for a specific report
const checkReportAccess = (report, user) => {
  const slug = getSlug(report.endpoint);
  const allowed = REPORT_ROLE_ACCESS[slug] || ['ADMIN', 'MANAGER'];
  const userRoles = user?.roles?.length ? user.roles : (user?.primaryRole ? [user.primaryRole] : []);
  return hasRolePermission(userRoles, allowed);
};

export default function ReportsHubPage() {
  const navigate = useNavigate();
  const { user } = useAuthContext();

  const [catalog, setCatalog] = useState([]);
  const [isLoading, setIsLoading] = useState(SHOW_LEGACY_CATALOG);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('ALL');

  const fetchCatalog = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await reportService.getReportCatalog();
      setCatalog(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load reports catalog:', err);
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (SHOW_LEGACY_CATALOG) fetchCatalog();
  }, [fetchCatalog]);

  // Filter reports by role and search query, then group by area
  const groupedReports = useMemo(() => {
    const baseList = Array.isArray(catalog) ? [...catalog] : [];
    const existingSlugs = new Set(baseList.map((r) => getSlug(r.endpoint)));
    EXTRA_INDIVIDUAL_REPORTS.forEach((extra) => {
      if (!existingSlugs.has(getSlug(extra.endpoint))) {
        baseList.push(extra);
      }
    });
    if (baseList.length === 0) return {};

    const q = searchQuery.trim().toLowerCase();

    // 1. Exclude hidden slugs & apply role permission filter
    const accessible = baseList.filter(
      (r) => !HIDDEN_LEGACY_SLUGS.has(getSlug(r.endpoint)) && checkReportAccess(r, user)
    );

    // 2. Search filter
    const filtered = q
      ? accessible.filter(
        (r) =>
          r.name?.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q) ||
          r.code?.toLowerCase().includes(q) ||
          (REPORT_CONFIGS[getSlug(r.endpoint)]?.title || '').toLowerCase().includes(q)
      )
      : accessible;

    // 3. Group by business area
    const groups = {};
    filtered.forEach((report) => {
      const area = report.area || 'Other Reports';
      if (!groups[area]) groups[area] = [];
      groups[area].push(report);
    });

    return groups;
  }, [catalog, user, searchQuery]);

  // Sort areas according to predefined display order
  const sortedAreas = useMemo(() => {
    const keys = Object.keys(groupedReports);
    return keys.sort((a, b) => {
      const idxA = AREA_ORDER.indexOf(a);
      const idxB = AREA_ORDER.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [groupedReports]);

  const effectiveFolder =
    selectedFolder === 'ALL' || (groupedReports[selectedFolder]?.length || 0) > 0
      ? selectedFolder
      : 'ALL';

  return (
    <div className="w-full space-y-6 pb-12">
      <PageHeader
        title="Reports"
        subtitle="Operational, commercial, and governance reports across live ERP modules."
        icon={<IconChartBar size={24} className="text-primary" />}
        actions={
          <div className="w-full sm:w-64">
            <Input
              size="sm"
              placeholder="Search reports..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search size={14} className="text-text-muted" />}
            />
          </div>
        }
      />

      {/* Loading Skeletons */}
      {SHOW_LEGACY_CATALOG && isLoading && (
        <div className="space-y-8">
          {[1, 2].map((sectionIdx) => (
            <div key={sectionIdx} className="space-y-4">
              <div className="h-6 w-48 bg-surface rounded animate-pulse" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((cardIdx) => (
                  <div
                    key={cardIdx}
                    className="h-36 rounded-card border border-border bg-card p-4 animate-pulse space-y-3"
                  >
                    <div className="flex justify-between items-center">
                      <div className="h-4 w-32 bg-surface rounded" />
                      <div className="h-4 w-10 bg-surface rounded" />
                    </div>
                    <div className="h-3 w-full bg-surface rounded" />
                    <div className="h-3 w-3/4 bg-surface rounded" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {SHOW_LEGACY_CATALOG && !isLoading && error && (
        <Card padding="lg" className="border border-danger/20 bg-danger/5 shadow-2xs">
          <div className="flex flex-col items-center justify-center py-12 text-center max-w-md mx-auto">
            <div className="w-12 h-12 rounded-xl bg-danger/10 text-danger flex items-center justify-center mb-4">
              <AlertCircle size={28} />
            </div>
            <h3 className="text-base font-bold text-heading">Failed to Load Reports Catalog</h3>
            <p className="text-xs text-text-muted mt-2">
              {error?.message || 'Unable to fetch the report catalog from the server.'}
            </p>
            <div className="mt-6">
              <Button
                variant="primary"
                size="sm"
                onClick={fetchCatalog}
                icon={<RefreshCw size={14} />}
              >
                Retry
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Empty Search Result */}
      {SHOW_LEGACY_CATALOG && !isLoading && !error && sortedAreas.length === 0 && (
        <Card padding="lg" className="border border-border bg-card text-center py-12">
          <div className="max-w-sm mx-auto space-y-2">
            <FileText size={32} className="mx-auto text-text-muted/60" />
            <h3 className="text-sm font-semibold text-heading">No Reports Found</h3>
            <p className="text-xs text-text-muted">
              {searchQuery
                ? `No reports matched "${searchQuery}". Try a different keyword.`
                : 'No reports are currently available for your user account.'}
            </p>
            {searchQuery && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setSearchQuery('')}
                className="mt-2"
              >
                Clear Search
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Zoho-style Module Folder Tabs */}
      {SHOW_LEGACY_CATALOG && !isLoading && !error && sortedAreas.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          {['ALL', ...sortedAreas].map((folder) => {
            const isActive = effectiveFolder === folder;
            const count =
              folder === 'ALL'
                ? sortedAreas.reduce((sum, a) => sum + (groupedReports[a]?.length || 0), 0)
                : groupedReports[folder]?.length || 0;
            return (
              <button
                key={folder}
                type="button"
                onClick={() => setSelectedFolder(folder)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${isActive
                    ? 'bg-primary text-white shadow-2xs'
                    : 'bg-surface text-text-muted hover:text-heading hover:bg-surface/80 border border-border/60'
                  }`}
              >
                <span>{folder === 'ALL' ? 'All Reports' : folder}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono ${isActive ? 'bg-white/20 text-white' : 'bg-card text-text-muted'
                    }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Report Groups and Cards */}
      {SHOW_LEGACY_CATALOG &&
        !isLoading &&
        !error &&
        sortedAreas
          .filter((area) => effectiveFolder === 'ALL' || effectiveFolder === area)
          .map((area) => {
            const reports = groupedReports[area];
            return (
              <div key={area} className="space-y-3">
                <div className="flex items-center justify-between border-b border-border/70 pb-2">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-heading flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    {area}
                  </h3>
                  <span className="text-2xs text-text-muted font-mono">
                    {reports.length} {reports.length === 1 ? 'report' : 'reports'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {reports.map((report) => (
                    <Card
                      key={report.code || report.endpoint}
                      padding="md"
                      className="flex flex-col justify-between border border-border bg-card hover:border-primary/50 hover:shadow-md transition-all cursor-pointer group"
                      onClick={() => navigate(toFrontendRoute(report.endpoint))}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <h4 className="text-sm font-semibold text-heading group-hover:text-primary transition-colors">
                            {REPORT_CONFIGS[getSlug(report.endpoint)]?.title || report.name}
                          </h4>
                        </div>
                        <p className="text-xs text-text-muted leading-relaxed line-clamp-2">
                          {report.description}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between text-2xs text-text-muted">
                        <span className="font-mono text-text-muted/80">{report.code || ''}</span>
                        <span className="text-primary font-medium flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                          View Report <ChevronRight size={14} />
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
    </div>
  );
}
