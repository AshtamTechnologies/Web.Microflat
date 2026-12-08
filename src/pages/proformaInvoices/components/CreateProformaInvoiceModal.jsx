import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  Modal,
  Button,
  CancelButton,
  Input,
  DatePicker,
} from '../../../components/ui';
import { proformaInvoiceService } from '../../../services';
import { getTodayISO } from '../../../utils/dateUtils';
import { IconCheck } from '../../../constants/icons';

export default function CreateProformaInvoiceModal({
  isOpen,
  onClose,
  orderConfirmationId,
  orderConfirmationNo,
  orderDate,
  onCreated,
}) {
  const [proformaInvoiceDate, setProformaInvoiceDate] = useState(getTodayISO());
  const [claimPercent, setClaimPercent] = useState('');
  const [title, setTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setProformaInvoiceDate(getTodayISO());
      setClaimPercent('');
      setTitle('');
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!orderConfirmationId) return;

    if (orderDate && proformaInvoiceDate && proformaInvoiceDate < orderDate) {
      toast.error(`PI date cannot be before the Order Confirmation date (${orderDate}).`);
      return;
    }

    const hasClaim = claimPercent !== '' && claimPercent !== null && claimPercent !== undefined;
    const parsedClaim = Number(claimPercent);
    if (hasClaim && (isNaN(parsedClaim) || parsedClaim < 0.01 || parsedClaim > 100)) {
      toast.error('Claim % must be between 0.01 and 100, or left empty for full remaining balance.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await proformaInvoiceService.createProformaInvoice({
        orderConfirmationId: Number(orderConfirmationId),
        proformaInvoiceDate: proformaInvoiceDate || null,
        claimPercent: hasClaim ? parsedClaim : null,
        title: title.trim() || null,
      });
      toast.success(`Proforma Invoice ${created?.proformaInvoiceNo || ''} created.`);
      onClose();
      onCreated?.(created);
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to create Proforma Invoice');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Create Proforma Invoice · ${orderConfirmationNo || ''}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <DatePicker
          label="Proforma Invoice Date"
          value={proformaInvoiceDate}
          min={orderDate || undefined}
          onChange={(val) =>
            setProformaInvoiceDate(typeof val === 'string' ? val : (val?.target?.value ?? ''))
          }
          hint="Leave empty for today. Cannot be before the OC date."
        />

        <Input
          label="Claim % (Optional)"
          type="number"
          step="0.01"
          min="0.01"
          max="100"
          placeholder="Leave empty for full remaining balance"
          value={claimPercent}
          onChange={(e) => setClaimPercent(e.target.value)}
          hint="e.g. 50 for 50% advance; empty = ask for entire remaining balance."
        />

        <Input
          label="Invoice Heading / Title (Optional)"
          maxLength={200}
          placeholder="Leave empty for default PDF heading"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <CancelButton onClick={onClose} disabled={isSubmitting} />
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            icon={<IconCheck size={15} />}
          >
            {isSubmitting ? 'Creating...' : 'Create PI'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
