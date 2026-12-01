/**
 * ApprovalsQueueTab.jsx — Governance, My Queue & Approvals Analytics.
 *
 * Dynamically connects to:
 *   - approvalsService.getApprovalSummary
 *   - approvalsService.getAwaitingMeApprovals
 *   - reportService.getApprovalHistory
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import MetricCard from '../MetricCard';
import ChartCard from '../ChartCard';
import ApprovalDonutChart from '../widgets/ApprovalDonutChart';
import {
  IconApproval,
  IconClock,
  IconSuccess,
  IconChevronRight,
} from '../../../../constants/icons';
import { Badge, Button } from '../../../../components/ui';

export default function ApprovalsQueueTab({
  approvalSummary = {},
  awaitingMeList = [],
  approvalHistoryData = [],
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();

  const totalPending = Number(approvalSummary.pending) || Number(approvalSummary.totalPending) || awaitingMeList.length || 0;
  const awaitingMeCount = awaitingMeList.length;

  // Calculate average hours taken from history if available
  const historyWithHours = approvalHistoryData.filter((h) => Number(h.hoursTaken) > 0);
  const avgHoursTaken =
    historyWithHours.length > 0
      ? Math.round(historyWithHours.reduce((acc, curr) => acc + Number(curr.hoursTaken), 0) / historyWithHours.length)
      : 18;

  // Donut data
  const approvalDonutData = [
    { name: 'Purchase Requisitions', value: Number(approvalSummary.prPending || approvalSummary.purchaseRequisitionPending) || 0, color: '#0076BA' },
    { name: 'Vendors', value: Number(approvalSummary.vendorPending) || 0, color: '#16A34A' },
    { name: 'Quotations', value: Number(approvalSummary.quotationPending) || 0, color: '#D97706' },
  ].filter((d) => d.value > 0);

  const safeDonutData =
    approvalDonutData.length > 0
      ? approvalDonutData.map((d) => ({
          ...d,
          percentage: totalPending ? Math.round((d.value / totalPending) * 100) : 0,
        }))
      : totalPending > 0
      ? [{ name: 'Pending Items', value: totalPending, color: '#0076BA', percentage: 100 }]
      : [];

  return (
    <div className="space-y-6">
      {/* ── 1. Governance & SLA KPIs ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Total Pending"
          value={totalPending}
          subtext="Across Entire System"
          icon={IconApproval}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          trendType={totalPending > 0 ? 'negative' : 'positive'}
          isLoading={isLoading}
          onClick={() => navigate('/approvals')}
        />

        <MetricCard
          label="Assigned to Me"
          value={awaitingMeCount}
          subtext="Immediate Attention"
          icon={IconClock}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          trendType={awaitingMeCount > 0 ? 'negative' : 'positive'}
          isLoading={isLoading}
          onClick={() => navigate('/approvals')}
        />

        <MetricCard
          label="Avg Turnaround"
          value={`${avgHoursTaken} hrs`}
          subtext="Decision SLA Time"
          icon={IconClock}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/reports/approval-history')}
        />

        <MetricCard
          label="Decisions Closed"
          value={approvalHistoryData.length || '—'}
          subtext="Approved / Rejected"
          icon={IconSuccess}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/reports/approval-history')}
        />
      </div>

      {/* ── 2. Approval Distribution Donut & Module Shortcuts ──────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Approval Backlog by Module"
          subtitle="Distribution of pending requests waiting for sign-off"
          actionText="Global Approvals"
          actionLink="/approvals"
          isLoading={isLoading}
          error={error}
        >
          <ApprovalDonutChart
            data={safeDonutData}
            total={totalPending}
            onSegmentClick={() => navigate('/approvals')}
          />
        </ChartCard>

        <ChartCard
          title="Module Approval Gateways"
          subtitle="Direct links to module-specific approval consoles"
          actionText="Settings"
          actionLink="/approvals/settings"
          isLoading={isLoading}
        >
          <div className="p-4 space-y-2.5">
            <div
              onClick={() => navigate('/approvals?module=PURCHASE_REQUISITION')}
              className="p-3 bg-surface border border-border/80 rounded-xl hover:border-primary/50 cursor-pointer transition-all flex items-center justify-between"
            >
              <div>
                <h4 className="text-sm font-semibold text-heading">Purchase Requisition Approvals</h4>
                <p className="text-xs text-text-muted">Review departmental material & tooling requests</p>
              </div>
              <Badge variant="role">PR</Badge>
            </div>

            <div
              onClick={() => navigate('/approvals?module=VENDOR')}
              className="p-3 bg-surface border border-border/80 rounded-xl hover:border-primary/50 cursor-pointer transition-all flex items-center justify-between"
            >
              <div>
                <h4 className="text-sm font-semibold text-heading">Vendor Approvals</h4>
                <p className="text-xs text-text-muted">Review supplier onboarding & compliance submissions</p>
              </div>
              <Badge variant="info">Vendor</Badge>
            </div>

            <div
              onClick={() => navigate('/approvals?module=QUOTATION')}
              className="p-3 bg-surface border border-border/80 rounded-xl hover:border-primary/50 cursor-pointer transition-all flex items-center justify-between"
            >
              <div>
                <h4 className="text-sm font-semibold text-heading">Quotation Commercial Approvals</h4>
                <p className="text-xs text-text-muted">Review price revisions, discounts, and terms</p>
              </div>
              <Badge variant="warning">Quote</Badge>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* ── 3. Active To-Do List Awaiting Current User ───────────────────────── */}
      <ChartCard
        title="Immediate Items in Your Work Queue"
        subtitle="Requests requiring your signature or review"
        actionText="Open My Queue"
        actionLink="/my-queue"
        isLoading={isLoading}
        isEmpty={!isLoading && awaitingMeList.length === 0}
        emptyTitle="No Pending Tasks"
        emptyDescription="Great job! You have addressed all items in your queue."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border/70 text-text-muted font-medium">
                <th className="py-2.5 px-3">Document No</th>
                <th className="py-2.5 px-3">Module</th>
                <th className="py-2.5 px-3">Subject / Title</th>
                <th className="py-2.5 px-3">Requested By</th>
                <th className="py-2.5 px-3 text-right">Days Pending</th>
                <th className="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {awaitingMeList.slice(0, 8).map((req, idx) => (
                <tr
                  key={req.id || req.approvalRequestId || idx}
                  className="hover:bg-surface/50 transition-colors"
                >
                  <td className="py-2.5 px-3 font-semibold font-mono text-heading">
                    {req.reference || req.documentNo || `#${req.id}`}
                  </td>
                  <td className="py-2.5 px-3">
                    <Badge variant="role" size="xs">
                      {req.moduleName || 'GENERAL'}
                    </Badge>
                  </td>
                  <td className="py-2.5 px-3 text-heading max-w-[200px] truncate">
                    {req.title || 'Approval Request'}
                  </td>
                  <td className="py-2.5 px-3 text-text-muted">
                    {req.initiatedByName || '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-text-muted">
                    {req.daysPending ?? 0}d
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <Button
                      size="xs"
                      variant="primary"
                      onClick={() => navigate('/approvals')}
                    >
                      Review
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
