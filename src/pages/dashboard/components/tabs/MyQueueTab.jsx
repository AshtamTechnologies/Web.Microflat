/**
 * MyQueueTab.jsx — Personal Work Queue Analytics & Pending Tasks.
 *
 * Dynamically connects to:
 *   - myQueueService.getQueueSummary
 *   - myQueueService.listQueue
 */

import { useNavigate } from 'react-router-dom';
import MetricCard from '../MetricCard';
import ChartCard from '../ChartCard';
import {
  IconMyQueue,
  IconMeeting,
  IconApproval,
  IconSuccess,
  IconChevronRight,
} from '../../../../constants/icons';
import { Badge } from '../../../../components/ui';
import { formatDate } from '../../../../utils/dateUtils';

export default function MyQueueTab({
  myQueueItems = [],
  myQueueSummary = {},
  isLoading = false,
  error = null,
}) {
  const navigate = useNavigate();

  const pendingCount = Number(myQueueSummary.pending) || myQueueItems.length || 0;
  const meetingsPending = Number(myQueueSummary.meetingsPending) || 0;
  const approvalsPending = Number(myQueueSummary.approvalsPending) || 0;
  const completedCount = Number(myQueueSummary.completed) || 0;

  return (
    <div className="space-y-6">
      {/* ── 1. My Queue KPIs ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Pending Items"
          value={pendingCount}
          subtext="Assigned to you"
          currentStatus
          icon={IconMyQueue}
          iconColor="text-amber-600"
          iconBg="bg-amber-500/10"
          trendType={pendingCount > 0 ? 'negative' : 'positive'}
          isLoading={isLoading}
          onClick={() => navigate('/my-queue')}
        />

        <MetricCard
          label="Meetings Pending"
          value={meetingsPending}
          subtext="Upcoming or scheduled"
          currentStatus
          icon={IconMeeting}
          iconColor="text-sky-600"
          iconBg="bg-sky-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/my-queue?itemType=Meeting')}
        />

        <MetricCard
          label="Approvals Pending"
          value={approvalsPending}
          subtext="Waiting for your decision"
          currentStatus
          icon={IconApproval}
          iconColor="text-indigo-600"
          iconBg="bg-indigo-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/my-queue?itemType=Approval')}
        />

        <MetricCard
          label="Completed"
          value={completedCount}
          subtext="Finished queue items"
          currentStatus
          icon={IconSuccess}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-500/10"
          isLoading={isLoading}
          onClick={() => navigate('/my-queue?status=Completed')}
        />
      </div>

      {/* ── 2. Pending Work Queue List ────────────────────────────────────── */}
      <ChartCard
        title="My Work Queue"
        subtitle="Pending tasks, meetings and approvals assigned to you"
        currentStatus
        actionText="Open My Queue"
        actionLink="/my-queue"
        isLoading={isLoading}
        error={error}
        isEmpty={!isLoading && myQueueItems.length === 0}
        emptyTitle="All caught up"
        emptyDescription="Nothing is waiting in your queue."
      >
        <div className="divide-y divide-border/60 -my-2">
          {myQueueItems.map((item, idx) => (
            <div
              key={item.id || idx}
              onClick={() =>
                navigate(item.actionUrl || '/my-queue', { state: { from: '/dashboard' } })
              }
              className="py-3 px-1.5 flex items-center justify-between gap-3 hover:bg-surface/50 rounded-lg transition-colors cursor-pointer group"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-heading truncate">
                    {item.title || item.description || `Queue Item #${item.id}`}
                  </span>
                  {item.itemType && (
                    <Badge variant="role" size="xs">
                      {item.itemType}
                    </Badge>
                  )}
                  {item.priority && (
                    <Badge
                      variant={
                        item.priority === 'Urgent' || item.priority === 'High' ? 'warning' : 'default'
                      }
                      size="xs"
                    >
                      {item.priority}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3 text-[11px] text-text-muted mt-0.5 truncate">
                  {item.description && <span className="truncate">{item.description}</span>}
                  {item.dueDate && (
                    <span className="font-mono shrink-0">Due: {formatDate(item.dueDate)}</span>
                  )}
                </div>
              </div>
              <IconChevronRight
                size={14}
                className="text-text-muted group-hover:text-primary transition-transform group-hover:translate-x-0.5 shrink-0"
              />
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}
