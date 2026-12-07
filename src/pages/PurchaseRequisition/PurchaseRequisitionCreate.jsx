/**
 * PurchaseRequisitionCreate.jsx — Full-page Create Purchase Requisition Form.
 * No modals. No API calls. All local state and React Router navigation.
 */

import { useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  IconAttachment,
  IconBack,
  IconBuilding2,
  IconCalendar,
  IconClose,
  IconDelete,
  IconDocumentTypes,
  IconError,
  IconFileSpreadsheet,
  IconFileText,
  IconPR,
  IconSave,
  IconSend,
  IconUpload,
  IconUser,
} from '../../constants/icons';
import { getTodayISO } from '../../utils/dateUtils';
import toast from 'react-hot-toast';

import {
  Button,
  SaveButton,
  CancelButton,
  Card,
  CollapsibleCard,
  Input,
  RichTextEditor,
  DatePicker,
  Select,
  SearchableSelect,
  Badge,
  PageHeader,
  IconButton,
  FormActionsBar,
  PaymentTermsSelect,
  DeliveryTermsSelect,
  DocumentUploader,
} from '../../components/ui';
import { usePurchaseRequisitionContext } from '../../context/PurchaseRequisitionContext';
import {
  DEPARTMENT_OPTIONS,
  PRIORITY_OPTIONS,
  REQUESTED_BY_OPTIONS,
  MOCK_MATERIALS,
  PROJECT_OPTIONS,
} from '../../mocks/purchaseRequisitions';
import ItemsEditor from './components/ItemsEditor';

export default function PurchaseRequisitionCreate() {
  const navigate = useNavigate();
  const location = useLocation();
  const backPath = location.state?.from || '/purchase-requisition';
  const backLabel =
    location.state?.from === '/dashboard'
      ? 'Back to Dashboard'
      : 'Back to Purchase Requisition';
  const { getNextPRNumber, createPR } = usePurchaseRequisitionContext();

  const generatedPRNumber = getNextPRNumber();
  const todayStr = getTodayISO();

  // Form State
  const [formData, setFormData] = useState({
    prNumber: generatedPRNumber,
    projectId: '',
    prDate: todayStr,
    requestedBy: 'Ian Chesnut', // Current logged-in user
    department: DEPARTMENT_OPTIONS[0]?.value || 'Purchase',
    requiredDate: '',
    priority: 'Normal',
    status: 'Pending Approval',
    paymentTerms: [],
    deliveryTerms: [],
    remarks: '',
  });

  // Items State (managed via ItemsEditor)
  const [items, setItems] = useState([]);

  // Attachments State
  const [attachments, setAttachments] = useState([]);
  const fileInputRef = useRef(null);

  const [errors, setErrors] = useState({});

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.projectId) {
      newErrors.projectId = 'Please select a project';
    }
    if (!formData.requestedBy) {
      newErrors.requestedBy = 'Please select who requested this requisition';
    }
    if (!formData.department) {
      newErrors.department = 'Please select a department';
    }
    if (!formData.requiredDate) {
      newErrors.requiredDate = 'Please select the required by date';
    }

    // Validate items
    if (!items || items.length === 0) {
      newErrors.items = 'At least one item is required in the requisition';
    } else {
      items.forEach((it, idx) => {
        if (!it.itemId) {
          newErrors.items = `Item #${idx + 1} must have a selected Material Catalog Preset`;
        }
        if (!it.itemCode?.trim() || !it.itemName?.trim()) {
          newErrors.items = `Item #${idx + 1} is missing item code or name`;
        }
        if (!it.quantity || Number(it.quantity) <= 0) {
          newErrors.items = `Item #${idx + 1} must have a valid quantity greater than 0`;
        }
      });
    }

    setErrors(newErrors);
    return newErrors;
  };

  // Attachment handlers
  const handleFilesAdded = (filesOrItems) => {
    const list = Array.from(filesOrItems || []);
    if (list.length === 0) return;

    const newAttachments = list.map((item) => {
      const file = item.file || item;
      return {
        id: item.id || `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        fileName: item.fileName || file.name,
        fileSizeKB: Math.round((file.size || 0) / 1024) || 1,
        fileType: item.fileType || file.type || 'application/octet-stream',
        uploadedBy: 'Ian Chesnut',
        uploadedDate: new Date().toISOString(),
        url: file instanceof Blob ? URL.createObjectURL(file) : null,
        file: file,
      };
    });

    setAttachments((prev) => [...prev, ...newAttachments]);
    toast.success(`Attached ${newAttachments.length} file(s)`);
  };

  const removeAttachment = (indexToRemove) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Action: Submit for Approval
  const handleSubmitForApproval = () => {
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      toast.error('Please complete all required fields before submitting.');
      setTimeout(() => {
        const fieldPriority = [
          { key: 'projectId', id: 'pr-project-id' },
          { key: 'department', id: 'pr-department' },
          { key: 'requiredDate', id: 'pr-required-date' },
          { key: 'items', id: 'item-catalog-preset' },
        ];

        for (const field of fieldPriority) {
          if (validationErrors[field.key]) {
            const el = document.getElementById(field.id);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              el.focus?.();
              break;
            }
          }
        }
      }, 60);
      return;
    }

    const newRecord = createPR({
      ...formData,
      status: 'Pending Approval',
      items,
      attachments,
    });

    toast.success('Purchase requisition submitted for approval.');
    navigate(`/purchase-requisition/${newRecord.prNumber || newRecord.prId}`);
  };

  return (
    <div className="w-full space-y-6 pb-20">
      {/* ── Page Header ── */}
      <PageHeader
        title="Create Purchase Requisition"
        subtitle="Create a new purchase requisition."
        icon={<IconPR className="h-6 w-6 text-primary" aria-hidden="true" />}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={IconBack}
            onClick={() => navigate(backPath)}
          >
            {backLabel}
          </Button>
        }
        badge={
          <Badge variant="warning" className="px-3 py-1 text-xs">
            Pending Approval
          </Badge>
        }
        actions={
          <div className="flex items-center gap-2">
            <CancelButton
              onClick={() => navigate(backPath)}
              size="sm"
            />
            <SaveButton
              type="button"
              onClick={handleSubmitForApproval}
              size="sm"
            >
              Save Requisition
            </SaveButton>
          </div>
        }
      />

      {errors.items && (
        <div className="p-3.5 rounded-xl bg-danger/10 border border-danger/20 text-danger text-sm flex items-center gap-2">
          <IconError size={18} className="shrink-0" />
          <span>{errors.items}</span>
        </div>
      )}

      {/* ── Section 1: Purchase Requisition Information ── */}
      <CollapsibleCard
        title="Purchase Requisition Information"
        subtitle="General details, department, and timeline."
        icon={<IconFileSpreadsheet size={18} />}
        defaultOpen={true}
        hasError={Boolean(errors.projectId || errors.department || errors.requiredDate)}
        badge={
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center font-mono font-bold text-xs text-primary bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-lg">
              {formData.prNumber}
            </span>
            <Badge variant="neutral" size="sm" className="font-medium text-2xs">
              System Generated
            </Badge>
          </div>
        }
      >

        {/* Form Fields Grid: 3 columns per row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          {/* Row 1, Col 2: PR Date */}
          <div>
            <DatePicker
              id="pr-date"
              name="prDate"
              label="PR Date"
              required
              value={formData.prDate}
              onChange={(e) => handleFieldChange('prDate', e.target.value)}
            />
          </div>

          {/* Row 1, Col 3: Requested By (Disabled with Logged-in User) */}
          <div>
            <Input
              id="pr-requested-by"
              label="Requested By"
              value={formData.requestedBy}
              disabled
              leftIcon={<IconUser size={15} />}
              hint="Current logged-in user"
              className="bg-border/30 font-medium text-text cursor-not-allowed"
            />
          </div>

          {/* Row 2, Col 1: Project ID */}
          <div>
            <SearchableSelect
              id="pr-project-id"
              label="Project ID"
              required
              options={PROJECT_OPTIONS}
              value={formData.projectId}
              error={errors.projectId}
              placeholder="Select project..."
              onChange={(e) => handleFieldChange('projectId', e.target.value)}
            />
          </div>

          {/* Row 2, Col 2: Department */}
          <div>
            <SearchableSelect
              id="pr-department"
              label="Department"
              required
              options={DEPARTMENT_OPTIONS}
              value={formData.department}
              error={errors.department}
              placeholder="Select department..."
              onChange={(e) => handleFieldChange('department', e.target.value)}
            />
          </div>

          {/* Row 2, Col 3: Required Date */}
          <div>
            <DatePicker
              id="pr-required-date"
              name="requiredDate"
              label="Required Date"
              required
              value={formData.requiredDate}
              error={errors.requiredDate}
              onChange={(e) => handleFieldChange('requiredDate', e.target.value)}
            />
          </div>

          {/* Row 3, Col 1: Priority */}
          <div>
            <SearchableSelect
              id="pr-priority"
              label="Priority"
              options={PRIORITY_OPTIONS}
              value={formData.priority}
              placeholder="Select priority..."
              onChange={(e) => handleFieldChange('priority', e.target.value)}
            />
          </div>

          {/* Row 4: Commercial & Delivery Terms */}
          <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
            <PaymentTermsSelect
              id="pr-paymentTerms"
              name="paymentTerms"
              value={Array.isArray(formData.paymentTerms) ? formData.paymentTerms : (formData.paymentTerms ? [formData.paymentTerms] : [])}
              onChange={(e) => handleFieldChange('paymentTerms', e?.target ? e.target.value : e)}
              hint="Preferred payment terms for requisition"
            />
            <DeliveryTermsSelect
              id="pr-deliveryTerms"
              name="deliveryTerms"
              value={Array.isArray(formData.deliveryTerms) ? formData.deliveryTerms : (formData.deliveryTerms ? [formData.deliveryTerms] : [])}
              onChange={(e) => {
                const val = Array.isArray(e) ? e : e?.target?.value || [];
                handleFieldChange('deliveryTerms', val);
              }}
              hint="Preferred delivery / dispatch terms"
            />
          </div>

          {/* Row 5: Remarks (Rich Text Editor with Text Color) */}
          <div className="md:col-span-3">
            <RichTextEditor
              id="pr-remarks"
              name="remarks"
              label="Remarks / Justification"
              value={formData.remarks}
              onChange={(e) => handleFieldChange('remarks', e.target.value)}
              placeholder="Enter any justification, special requirements, or vendor delivery instructions..."
              minHeight="min-h-[140px]"
            />
          </div>
        </div>
      </CollapsibleCard>

      {/* ── Section 2: Purchase Requisition Items ── */}
      <ItemsEditor
        items={items}
        onChange={(newItems) => {
          setItems(newItems);
          if (errors.items && newItems.length > 0) {
            setErrors((prev) => ({ ...prev, items: null }));
          }
        }}
        error={errors.items}
        onClearError={() => {
          if (errors.items) {
            setErrors((prev) => ({ ...prev, items: null }));
          }
        }}
      />

      {/* ── Section 3: Document Attachments ── */}
      <CollapsibleCard
        title="Document Attachments"
        subtitle="Upload drawings, technical specifications, or quotation comparisons."
        icon={<IconAttachment size={18} />}
        defaultOpen={true}
        badge={
          <Badge variant="role" className="text-xs">
            {attachments.length} {attachments.length === 1 ? 'File' : 'Files'}
          </Badge>
        }
      >

        {/* Reusable Document Uploader */}
        <DocumentUploader
          label=""
          showDocTypeSelect={false}
          multiple={true}
          onFilesAdded={handleFilesAdded}
          compact={true}
        />

        {/* Attached Files List */}
        {attachments.length > 0 && (
          <div className="rounded-xl border border-border overflow-hidden divide-y divide-border bg-surface/30">
            {attachments.map((file, idx) => (
              <div
                key={file.id || idx}
                className="p-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <IconFileText size={16} className="text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-heading truncate">
                      {file.fileName || file.name}
                    </p>
                    <p className="text-2xs text-text-muted font-mono mt-0.5">
                      {file.fileSizeKB ? `${file.fileSizeKB} KB` : `${(file.size / 1024).toFixed(1)} KB`} • Uploaded by {file.uploadedBy || 'Ian Chesnut'}
                    </p>
                  </div>
                </div>
                <IconButton
                  icon={IconDelete}
                  size="sm"
                  variant="ghost"
                  title="Remove attachment"
                  aria-label="Remove attachment"
                  onClick={() => removeAttachment(idx)}
                  className="hover:text-danger hover:bg-danger/10 shrink-0"
                />
              </div>
            ))}
          </div>
        )}
      </CollapsibleCard>

      {/* ── Section 3: Bottom Form Actions ── */}
      <div className="mf-form-actions">
        <CancelButton
          onClick={() => navigate(backPath)}
          className="w-full sm:w-auto"
        />

        <SaveButton
          type="button"
          onClick={handleSubmitForApproval}
          className="w-full sm:w-auto font-semibold shadow-sm"
        >
          Save Requisition
        </SaveButton>
      </div>
    </div>
  );
}
