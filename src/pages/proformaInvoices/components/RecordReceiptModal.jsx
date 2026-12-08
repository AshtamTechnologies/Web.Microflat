import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  Modal,
  Button,
  CancelButton,
  Input,
  DatePicker,
  Textarea,
} from '../../../components/ui';
import { proformaInvoiceService } from '../../../services';
import { getTodayISO } from '../../../utils/dateUtils';
import { IconCheck } from '../../../constants/icons';

export default function RecordReceiptModal({ isOpen, onClose, pi, onSuccess }) {
  const [receivedAmount, setReceivedAmount] = useState('');
  const [receivedDate, setReceivedDate] = useState(getTodayISO());
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && pi) {
      const defaultAmt =
        pi.receivedAmount !== null && pi.receivedAmount !== undefined
          ? pi.receivedAmount
          : (pi.claimAmount ?? pi.balanceDue ?? '');
      setReceivedAmount(defaultAmt !== '' && defaultAmt !== null ? String(defaultAmt) : '');
      setReceivedDate(
        pi.receivedDate ? String(pi.receivedDate).slice(0, 10) : getTodayISO()
      );
      setRemarks(pi.receivedRemarks || '');
    }
  }, [isOpen, pi]);

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!pi) return;

    const amt = Number(receivedAmount);
    if (!receivedAmount || isNaN(amt) || amt <= 0) {
      toast.error('Received amount must be greater than 0.');
      return;
    }
    if (pi.balanceDue !== undefined && pi.balanceDue !== null && amt > Number(pi.balanceDue)) {
      toast.error(`Received amount cannot exceed balance due (${pi.balanceDue}).`);
      return;
    }
    if (!receivedDate) {
      toast.error('Received date is required.');
      return;
    }
    const today = getTodayISO();
    if (receivedDate > today) {
      toast.error('Received date cannot be in the future.');
      return;
    }
    if (pi.proformaInvoiceDate && receivedDate < String(pi.proformaInvoiceDate).slice(0, 10)) {
      toast.error('Received date cannot be before the PI date.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await proformaInvoiceService.recordProformaInvoiceReceipt(pi.id, {
        receivedAmount: amt,
        receivedDate,
        remarks: remarks.trim() || null,
      });
      toast.success('Payment receipt recorded.');
      onClose();
      onSuccess?.(updated);
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to record payment receipt');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Mark as Received · ${pi?.proformaInvoiceNo || ''}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={`Received Amount (${pi?.currencyCode || 'INR'})`}
          type="number"
          step="0.01"
          min="0.01"
          required
          value={receivedAmount}
          onChange={(e) => setReceivedAmount(e.target.value)}
          hint={
            pi?.balanceDue !== undefined
              ? `Max balance due: ${pi.currencyCode || ''} ${pi.balanceDue}`
              : undefined
          }
        />

        <DatePicker
          label="Received Date"
          required
          value={receivedDate}
          onChange={(val) =>
            setReceivedDate(typeof val === 'string' ? val : (val?.target?.value ?? ''))
          }
        />

        <Textarea
          label="Remarks (Optional)"
          rows={2}
          maxLength={500}
          placeholder="e.g. NEFT UTR 1234567890"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <CancelButton onClick={onClose} disabled={isSubmitting} />
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            icon={<IconCheck size={15} />}
          >
            {isSubmitting ? 'Saving...' : 'Save Receipt'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
