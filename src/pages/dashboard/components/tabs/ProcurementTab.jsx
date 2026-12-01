/**
 * ProcurementTab.jsx — Procurement & Vendors Analytics.
 *
 * Dynamically connects to:
 *   - vendorService.getVendorSummary
 */

import { useNavigate } from 'react-router-dom';
import MetricCard from '../MetricCard';
import {
  IconVendor,
  IconApproval,
} from '../../../../constants/icons';

export default function ProcurementTab({
  vendorSummary = {},
  isLoading = false,
}) {
  const navigate = useNavigate();

  const totalVendors = Number(vendorSummary.total) || 0;
  const activeVendors = Number(vendorSummary.active) || 0;
  const pendingApprovals = Number(vendorSummary.pendingApproval) || 0;

  return (
    <div className="space-y-6">
      {/* ── 1. Procurement KPIs Grid ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricCard
          label="All Vendors"
          value={totalVendors}
          subtext="Registered vendors"
          currentStatus
          icon={IconVendor}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/vendors')}
        />

        <MetricCard
          label="Active Vendors"
          value={activeVendors}
          subtext="Can be used for purchasing"
          currentStatus
          icon={IconVendor}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/vendors?isActive=true')}
        />

        <MetricCard
          label="Vendors Awaiting Approval"
          value={pendingApprovals}
          subtext="New vendor applications"
          currentStatus
          icon={IconApproval}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          trendType={pendingApprovals > 0 ? 'negative' : 'neutral'}
          isLoading={isLoading}
          onClick={() => navigate('/approvals?module=VENDOR')}
        />
      </div>
    </div>
  );
}
