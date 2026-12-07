/**
 * QuickActionsRow.jsx — 1-Click Fast Navigation Shortcuts for MicroFlat.
 */

import { Link } from 'react-router-dom';
import {
  IconInquiry,
  IconQuotation,
  IconPR,
  IconVendor,
  IconMeeting,
} from '../../../constants/icons';

const QUICK_ACTIONS = [
  {
    label: 'New Inquiry',
    path: '/inquiries/new',
    icon: IconInquiry,
    color: 'text-sky-600 bg-sky-500/10 hover:bg-sky-500/20 border-sky-500/20',
  },
  {
    label: 'New Quotation',
    path: '/quotations/new',
    icon: IconQuotation,
    color: 'text-amber-600 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/20',
  },
  {
    label: 'New Purchase Requisition',
    path: '/purchase-requisition/create',
    icon: IconPR,
    color: 'text-emerald-600 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/20',
  },
  {
    label: 'Add Vendor',
    path: '/vendors/new',
    icon: IconVendor,
    color: 'text-indigo-600 bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-500/20',
  },
  {
    label: 'Schedule Meeting',
    path: '/meetings/new',
    icon: IconMeeting,
    color: 'text-purple-600 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/20',
  },
];

export default function QuickActionsRow({ className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="text-xs font-semibold text-text-muted uppercase tracking-wider mr-1 hidden sm:inline-block">
        Create new:
      </span>
      {QUICK_ACTIONS.map((action) => {
        const Icon = action.icon;
        return (
          <Link
            key={action.path}
            to={action.path}
            state={{ from: '/dashboard' }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all duration-150 shadow-2xs hover:shadow-xs hover:-translate-y-0.5 active:translate-y-0 ${action.color}`}
          >
            <Icon size={14} aria-hidden="true" />
            <span>{action.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
