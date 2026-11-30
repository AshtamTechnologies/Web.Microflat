/**
 * src/pages/reports/ReportPlaceholderPage.jsx
 * Placeholder page for report routes currently under construction.
 */

import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Construction, Clock } from 'lucide-react';
import { PageHeader, Button, Card, Badge } from '../../components/ui';
import { IconChartBar } from '../../constants/icons';

/**
 * Formats a URL slug (e.g. 'inquiry-register') into a readable Title.
 * @param {string} slug
 * @returns {string}
 */
function formatSlugToTitle(slug = '') {
  if (!slug) return 'Report';
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function ReportPlaceholderPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const slug = pathname.split('/').filter(Boolean).pop() || '';
  const title = formatSlugToTitle(slug);

  return (
    <div className="w-full space-y-6 pb-12">
      <PageHeader
        title={title}
        subtitle="Detailed reporting and analytical breakdown."
        icon={<IconChartBar size={24} className="text-primary" />}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/reports')}
            icon={<ArrowLeft size={16} />}
          >
            Back to Reports
          </Button>
        }
      />

      <Card padding="lg" className="border border-border bg-card shadow-2xs">
        <div className="flex flex-col items-center justify-center py-16 text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-4 shadow-xs">
            <Construction size={32} />
          </div>

          <div className="flex items-center gap-2 mb-2">
            <Badge variant="warning" size="sm">
              <Clock size={12} className="mr-1" /> Coming Soon
            </Badge>
          </div>

          <h2 className="text-xl font-bold text-heading">{title}</h2>
          <p className="text-sm text-text-muted mt-2">
            This report interface is currently under construction. Live data integration, custom filters, and data export capabilities will be available in an upcoming update.
          </p>

          <div className="mt-6">
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/reports')}
              icon={<ArrowLeft size={16} />}
            >
              Return to Reports Hub
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
