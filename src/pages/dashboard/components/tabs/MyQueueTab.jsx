/**
 * MyQueueTab.jsx — Personal Work Queue Analytics & Prioritized Pending Tasks.
 *
 * Mirrors MyQueuePage ("My Work Center") tiering:
 *   - 1st: Overdue
 *   - 2nd: Pending (Today / No due date)
 *   - 3rd: Scheduled (Upcoming)
 * Shows top 5 items with interactive status filtering and a "View More" action.
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MetricCard from '../MetricCard';
import ChartCard from '../ChartCard';
import ApprovalDonutChart from '../widgets/ApprovalDonutChart';
import {
  IconMyQueue,
  IconWarning,
  IconClock,
  IconCalendar,
  IconChevronRight,
} from '../../../../constants/icons';
import { Badge, Button } from '../../../../components/ui';
import { formatDate } from '../../../../utils/dateUtils';

function isSameDayDate(dateVal) {
  if (!dateVal) return false;
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function isTaskToday(item) {
  if (item?.isToday === true) return true;
  return isSameDayDate(item?.dueDate || item?.showFromDate);
}

function isTaskOverdue(item) {
  if (item?.isOverdue === true || item?.status === 'Overdue') return true;
  if (item?.status !== 'Pending') return false;
  if (isTaskToday(item)) return false;
  const dateVal = item?.dueDate || item?.showFromDate;
  if (!dateVal) return false;
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return false;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return d < todayStart;
}

function getTaskTier(item) {
  if (item?.status === 'Completed' || item?.status === 'Cancelled' || item?.status === 'Done') {
    return 3;
  }
  if (isTaskOverdue(item)) return 0; // Overdue
  if (isTaskToday(item) || !(item?.dueDate || item?.showFromDate)) return 1; // Pending (Today)
  return 2; // Scheduled (Upcoming)
}

function getDaysOverdue(rawDate) {
  if (!rawDate) return 0;
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return 0;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const diff = Math.floor((todayStart.getTime() - d.getTime()) / 86400000);
  return Math.max(1, diff);
}

function cleanDescription(desc) {
  if (!desc) return '';
  return String(desc).replace(/\s*Location:\s*$/i, '').trim();
}

const TIER_META = {
  0: { key: 'overdue', label: 'Overdue', variant: 'danger', color: '#DC2626' },
  1: { key: 'pending', label: 'Pending', variant: 'warning', color: '#D97706' },
  2: { key: 'scheduled', label: 'Scheduled', variant: 'info', color: '#0076BA' },
};

const PREVIEW_LIMIT = 5;

export default function MyQueueTab({
  myQueueItems = [],
  myQueueTotalCount = 0,
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'overdue' | 'pending' | 'scheduled'

  // Keep only active items (Overdue, Pending, Scheduled) and sort in sequence
  const activeItems = myQueueItems
    .filter((item) => getTaskTier(item) < 3)
    .sort((a, b) => {
      const tierA = getTaskTier(a);
      const tierB = getTaskTier(b);
      if (tierA !== tierB) return tierA - tierB;
      const dateA = a.dueDate || a.showFromDate ? new Date(a.dueDate || a.showFromDate).getTime() : 0;
      const dateB = b.dueDate || b.showFromDate ? new Date(b.dueDate || b.showFromDate).getTime() : 0;
      return dateA - dateB;
    });

  const overdueCount = activeItems.filter((i) => getTaskTier(i) === 0).length;
  const pendingCount = activeItems.filter((i) => getTaskTier(i) === 1).length;
  const scheduledCount = activeItems.filter((i) => getTaskTier(i) === 2).length;
  const totalActive = Math.max(activeItems.length, Number(myQueueTotalCount) || 0);

  const filteredItems =
    statusFilter === 'all'
      ? activeItems
      : activeItems.filter((i) => TIER_META[getTaskTier(i)]?.key === statusFilter);

  const previewItems = filteredItems.slice(0, PREVIEW_LIMIT);
  const totalForFilter = statusFilter === 'all' ? totalActive : filteredItems.length;
  const remainingCount = Math.max(0, totalForFilter - previewItems.length);

  const donutData = [
    { name: 'Overdue', value: overdueCount, color: '#DC2626' },
    { name: 'Pending', value: pendingCount, color: '#D97706' },
    { name: 'Scheduled', value: scheduledCount, color: '#0076BA' },
  ]
    .filter((d) => d.value > 0)
    .map((d) => ({
      ...d,
      percentage: activeItems.length > 0 ? Math.round((d.value / activeItems.length) * 100) : 0,
    }));

  const FILTER_TABS = [
    { id: 'all', label: 'All', count: activeItems.length },
    { id: 'overdue', label: 'Overdue', count: overdueCount },
    { id: 'pending', label: 'Pending', count: pendingCount },
    { id: 'scheduled', label: 'Scheduled', count: scheduledCount },
  ];

  return (
    <div className="space-y-6">
      {/* ── 1. My Queue KPIs ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Total Active"
          value={totalActive}
          subtext="Pending, overdue & scheduled"
          icon={IconMyQueue}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          isLoading={isLoading}
          onClick={() => setStatusFilter('all')}
        />

        <MetricCard
          label="Overdue"
          value={overdueCount}
          subtext="Past due date"
          icon={IconWarning}
          iconColor="text-danger"
          iconBg="bg-danger/10"
          trendType={overdueCount > 0 ? 'negative' : 'positive'}
          isLoading={isLoading}
          onClick={() => setStatusFilter((prev) => (prev === 'overdue' ? 'all' : 'overdue'))}
        />

        <MetricCard
          label="Pending (Today)"
          value={pendingCount}
          subtext="Due today"
          icon={IconClock}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          isLoading={isLoading}
          onClick={() => setStatusFilter((prev) => (prev === 'pending' ? 'all' : 'pending'))}
        />

        <MetricCard
          label="Scheduled"
          value={scheduledCount}
          subtext="Upcoming tasks & meetings"
          icon={IconCalendar}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-500/10"
          isLoading={isLoading}
          onClick={() => setStatusFilter((prev) => (prev === 'scheduled' ? 'all' : 'scheduled'))}
        />
      </div>

      {/* ── 2. Status Chart + Prioritized Queue Preview ───────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1">
          <ChartCard
            title="Queue by Status"
            subtitle="Overdue, pending and scheduled split"
            actionText="Open My Queue"
            actionLink="/my-queue"
            isLoading={isLoading}
            error={error}
            isEmpty={!isLoading && donutData.length === 0}
            emptyTitle="All caught up"
            emptyDescription="No active tasks in your queue."
          >
            <ApprovalDonutChart
              data={donutData}
              total={activeItems.length}
              centerLabel="Active"
              unitLabel="items"
              onSegmentClick={(entry) => {
                const key = String(entry?.name || '').toLowerCase();
                if (key === 'overdue' || key === 'pending' || key === 'scheduled') {
                  setStatusFilter((prev) => (prev === key ? 'all' : key));
                }
              }}
            />
          </ChartCard>
        </div>

        <div className="lg:col-span-2">
          <ChartCard
            title="My Work Queue"
            subtitle="Ordered by Overdue, Pending and Scheduled"
            actionText="Open My Queue"
            actionLink="/my-queue"
            minHeight="min-h-0"
            isLoading={isLoading}
            error={error}
            isEmpty={!isLoading && activeItems.length === 0}
            emptyTitle="All caught up"
            emptyDescription="Nothing is waiting in your queue."
          >
            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pb-3 mb-2 border-b border-border/60">
              {FILTER_TABS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    statusFilter === f.id
                      ? 'bg-primary text-white'
                      : 'bg-surface text-text-muted hover:text-heading border border-border/60'
                  }`}
                >
                  <span>{f.label}</span>
                  <span className="font-mono opacity-80">{f.count}</span>
                </button>
              ))}
            </div>

            {previewItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-muted">
                No {statusFilter} items in your queue.
              </div>
            ) : (
              <div className="overflow-x-auto -mx-1">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                      <th className="py-2 px-2">Task</th>
                      <th className="py-2 px-2">Type</th>
                      <th className="py-2 px-2">Due Date</th>
                      <th className="py-2 px-2">Status</th>
                      <th className="py-2 px-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {previewItems.map((item, idx) => {
                      const tier = getTaskTier(item);
                      const meta = TIER_META[tier] || TIER_META[1];
                      const rawDate = item.dueDate || item.showFromDate;
                      const daysOver = tier === 0 ? getDaysOverdue(rawDate) : 0;
                      const badgeText =
                        tier === 0 && daysOver > 0 ? `${daysOver}d overdue` : meta.label;
                      const desc = cleanDescription(item.description);

                      return (
                        <tr
                          key={item.id || idx}
                          onClick={() =>
                            navigate(item.actionUrl || '/my-queue', { state: { from: '/dashboard' } })
                          }
                          className="hover:bg-surface/60 transition-colors cursor-pointer group"
                        >
                          <td className="py-2.5 px-2 max-w-[320px]">
                            <div className="font-semibold text-heading truncate">
                              {item.title || desc || `Queue Item #${item.id}`}
                            </div>
                            {desc && (
                              <div className="text-[11px] text-text-muted truncate mt-0.5">
                                {desc}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            {item.itemType ? (
                              <Badge variant="role" size="xs">
                                {item.itemType}
                              </Badge>
                            ) : (
                              <span className="text-text-muted">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap font-mono text-[11px] text-text-muted">
                            {rawDate ? formatDate(rawDate) : '—'}
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <Badge variant={meta.variant} size="xs">
                              {badgeText}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-2 text-right whitespace-nowrap">
                            <IconChevronRight
                              size={14}
                              className="inline-block text-text-muted group-hover:text-primary transition-transform group-hover:translate-x-0.5"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {remainingCount > 0 && (
              <div className="pt-3 mt-3 border-t border-border/60 flex justify-center">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/my-queue')}
                >
                  View More ({remainingCount} more)
                </Button>
              </div>
            )}
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
