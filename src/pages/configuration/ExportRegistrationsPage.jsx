import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  createColumnHelper,
} from '@tanstack/react-table';
import toast from 'react-hot-toast';
import {
  PageHeader,
  DataTable,
  TableToolbar,
  TableActions,
  Modal,
  ConfirmModal,
  Button,
  CancelButton,
  SaveButton,
  Input,
  DatePicker,
  Textarea,
  StatusBadge,
  StatusSwitch,
} from '../../components/ui';
import { IconAdd, IconGlobe } from '../../constants/icons';
import { useAuthContext } from '../../context/AuthContext';
import { exportRegistrationService } from '../../services';
import { formatDate } from '../../utils/dateUtils';

const columnHelper = createColumnHelper();

const EMPTY_FORM = {
  effectiveFrom: '',
  iecCode: '',
  lutArnNo: '',
  lutDate: '',
  rexNo: '',
  adCode: '',
  remarks: '',
};

export default function ExportRegistrationsPage() {
  const { user } = useAuthContext();
  const isAdmin = useMemo(() => {
    if (!user) return false;
    const roleNames = [
      user.primaryRole,
      user.role,
      ...(Array.isArray(user.roles) ? user.roles.map((r) => (typeof r === 'string' ? r : r.roleName)) : []),
    ]
      .filter(Boolean)
      .map((r) => String(r).toLowerCase());
    return roleNames.some((r) => r.includes('admin'));
  }, [user]);

  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [deletingRow, setDeletingRow] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchList = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await exportRegistrationService.listExportRegistrations();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to load export registrations');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((row) =>
      [row.iecCode, row.lutArnNo, row.rexNo, row.adCode, row.remarks, row.effectiveFrom]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [items, searchQuery]);

  const handleOpenAdd = () => {
    setEditingRow(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (row) => {
    setEditingRow(row);
    setFormData({
      effectiveFrom: row.effectiveFrom ? String(row.effectiveFrom).slice(0, 10) : '',
      iecCode: row.iecCode || '',
      lutArnNo: row.lutArnNo || '',
      lutDate: row.lutDate ? String(row.lutDate).slice(0, 10) : '',
      rexNo: row.rexNo || '',
      adCode: row.adCode || '',
      remarks: row.remarks || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!formData.effectiveFrom) {
      toast.error('Effective From date is required.');
      return;
    }
    if (!formData.iecCode.trim()) {
      toast.error('IEC Code is required.');
      return;
    }
    if (formData.lutDate && !formData.lutArnNo.trim()) {
      toast.error('LUT ARN No. is required when LUT Date is specified.');
      return;
    }

    const payload = {
      effectiveFrom: formData.effectiveFrom,
      iecCode: formData.iecCode.trim(),
      lutArnNo: formData.lutArnNo.trim() || null,
      lutDate: formData.lutDate || null,
      rexNo: formData.rexNo.trim() || null,
      adCode: formData.adCode.trim() || null,
      remarks: formData.remarks.trim() || null,
    };

    setIsSubmitting(true);
    try {
      if (editingRow) {
        await exportRegistrationService.updateExportRegistration(editingRow.id, payload);
        toast.success('Export registration updated.');
      } else {
        await exportRegistrationService.createExportRegistration(payload);
        toast.success('Export registration created.');
      }
      setIsModalOpen(false);
      await fetchList();
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to save export registration');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (row, nextActive) => {
    try {
      await exportRegistrationService.updateExportRegistrationStatus(row.id, nextActive);
      toast.success(`Registration ${nextActive ? 'activated' : 'deactivated'}.`);
      await fetchList();
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to update status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingRow) return;
    setIsDeleting(true);
    try {
      await exportRegistrationService.deleteExportRegistration(deletingRow.id);
      toast.success('Export registration deleted.');
      setDeletingRow(null);
      await fetchList();
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to delete export registration');
    } finally {
      setIsDeleting(false);
    }
  };

  const columns = useMemo(() => {
    const cols = [
      columnHelper.accessor('effectiveFrom', {
        header: 'EFFECTIVE FROM',
        size: 130,
        cell: (info) => (
          <span className="font-mono text-xs font-semibold text-heading">
            {info.getValue() ? formatDate(info.getValue()) : '—'}
          </span>
        ),
      }),
      columnHelper.accessor('iecCode', {
        header: 'IEC CODE',
        size: 140,
        cell: (info) => (
          <span className="font-mono text-xs font-bold text-primary">{info.getValue() || '—'}</span>
        ),
      }),
      columnHelper.accessor('lutArnNo', {
        header: 'LUT ARN / DATE',
        size: 190,
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="text-xs">
              <div className="font-mono font-medium text-heading">{row.lutArnNo || '—'}</div>
              {row.lutDate && (
                <div className="text-3xs text-text-muted font-mono">
                  Date: {formatDate(row.lutDate)}
                </div>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('rexNo', {
        header: 'REX NO.',
        size: 170,
        cell: (info) => <span className="font-mono text-xs text-text">{info.getValue() || '—'}</span>,
      }),
      columnHelper.accessor('adCode', {
        header: 'AD CODE',
        size: 110,
        cell: (info) => <span className="font-mono text-xs text-text">{info.getValue() || '—'}</span>,
      }),
      columnHelper.accessor('isActive', {
        header: 'STATUS',
        size: 120,
        cell: (info) => {
          const row = info.row.original;
          return isAdmin ? (
            <StatusSwitch
              checked={Boolean(row.isActive)}
              onChange={(checked) => handleToggleStatus(row, checked)}
            />
          ) : (
            <StatusBadge status={Boolean(row.isActive)} size="sm" />
          );
        },
      }),
    ];

    if (isAdmin) {
      cols.push(
        columnHelper.display({
          id: 'actions',
          header: 'ACTIONS',
          size: 100,
          cell: (info) => {
            const row = info.row.original;
            return (
              <TableActions
                onEdit={() => handleOpenEdit(row)}
                onDelete={() => setDeletingRow(row)}
                editTooltip="Edit export registration"
                deleteTooltip="Delete export registration"
                className="justify-end"
              />
            );
          },
        })
      );
    }

    return cols;
  }, [isAdmin]);

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Export Registrations"
        subtitle="Manage IEC, LUT ARN, REX, and AD Code records printed on Export Proforma Invoices."
        icon={<IconGlobe className="text-primary" />}
        actions={
          isAdmin && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenAdd}
              icon={<IconAdd size={16} />}
            >
              Add Registration
            </Button>
          )
        }
      />

      <TableToolbar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by IEC, LUT ARN, REX, AD code, or remarks..."
        hasActiveFilters={Boolean(searchQuery.trim())}
        onReset={() => setSearchQuery('')}
      />

      <DataTable
        table={table}
        columns={columns}
        isLoading={isLoading}
        totalCount={filteredData.length}
        entityName="export registrations"
        emptyTitle="No export registrations found"
        emptyDescription="Add an annual IEC / LUT registration record for Export Proforma Invoices."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRow ? 'Edit Export Registration' : 'Add Export Registration'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <DatePicker
              label="Effective From"
              required
              value={formData.effectiveFrom}
              onChange={(val) =>
                setFormData((prev) => ({
                  ...prev,
                  effectiveFrom: typeof val === 'string' ? val : (val?.target?.value ?? ''),
                }))
              }
            />
            <Input
              label="IEC Code"
              required
              maxLength={20}
              placeholder="e.g. AABCM1234F"
              value={formData.iecCode}
              onChange={(e) => setFormData((prev) => ({ ...prev, iecCode: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="LUT ARN No."
              required={Boolean(formData.lutDate)}
              maxLength={50}
              placeholder="e.g. AD2404260012345"
              value={formData.lutArnNo}
              onChange={(e) => setFormData((prev) => ({ ...prev, lutArnNo: e.target.value }))}
            />
            <DatePicker
              label="LUT Date"
              value={formData.lutDate}
              onChange={(val) =>
                setFormData((prev) => ({
                  ...prev,
                  lutDate: typeof val === 'string' ? val : (val?.target?.value ?? ''),
                }))
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="REX No."
              maxLength={50}
              placeholder="e.g. INREXAABCM1234FEC024"
              value={formData.rexNo}
              onChange={(e) => setFormData((prev) => ({ ...prev, rexNo: e.target.value }))}
            />
            <Input
              label="AD Code"
              maxLength={20}
              placeholder="e.g. 0510001"
              value={formData.adCode}
              onChange={(e) => setFormData((prev) => ({ ...prev, adCode: e.target.value }))}
            />
          </div>

          <Textarea
            label="Remarks"
            rows={2}
            maxLength={500}
            placeholder="e.g. LUT FY 2026-27"
            value={formData.remarks}
            onChange={(e) => setFormData((prev) => ({ ...prev, remarks: e.target.value }))}
          />

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
            <CancelButton onClick={() => setIsModalOpen(false)} disabled={isSubmitting} />
            <SaveButton
              onClick={handleSubmit}
              loading={isSubmitting}
              label={editingRow ? 'Save Changes' : 'Create Registration'}
            />
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deletingRow)}
        onClose={() => setDeletingRow(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Export Registration?"
        message={`Are you sure you want to delete export registration effective from ${deletingRow?.effectiveFrom ? formatDate(deletingRow.effectiveFrom) : ''}?`}
        confirmText={isDeleting ? 'Deleting...' : 'Delete'}
        confirmVariant="danger"
      />
    </div>
  );
}
