/**
 * UploadDocumentModal.jsx — Modal for uploading new documents or new versions of existing documents.
 *
 * Sourced with real browser file picker for authentic file name, extension & size validation.
 */

import { useState, useEffect, useMemo, useRef } from 'react';
import {
  IconAdd,
  IconClose,
  IconDocumentTypes,
  IconError,
  IconFileCode,
  IconFileText,
  IconLayers,
  IconUpload,
} from '../../../constants/icons';
import { Modal, Button, CancelButton, Input, SearchableSelect, Textarea, DocumentUploader } from '../../../components/ui';
import { useInquiryDocumentsContext } from '../../../context/InquiryDocumentsContext';
import { useDocumentTypesContext } from '../../../context/DocumentTypesContext';
import { useInquiriesContext } from '../../../context/InquiriesContext';

function formatFileSizeKB(kb) {
  if (kb == null || !Number.isFinite(Number(kb))) return '—';
  const size = Number(kb);
  if (size >= 1024) return `${(size / 1024).toFixed(1)} MB`;
  return `${Math.round(size)} KB`;
}

function getAllowedExtensionsArray(docType) {
  if (!docType) return [];
  if (Array.isArray(docType.allowedExtensionList) && docType.allowedExtensionList.length > 0) {
    return docType.allowedExtensionList;
  }
  if (Array.isArray(docType.allowedExtensions)) {
    return docType.allowedExtensions;
  }
  if (typeof docType.allowedExtensions === 'string' && docType.allowedExtensions.trim()) {
    return docType.allowedExtensions.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function formatAllowedExtensions(docType, sep = ', ') {
  return getAllowedExtensionsArray(docType).join(sep);
}

export default function UploadDocumentModal({
  isOpen,
  onClose,
  inquiryId,
  mode = 'add', // 'add' | 'new_version'
  document: targetDocument = null,
  defaultDocumentTypeId = '',
}) {
  const { addDocument, addDocumentVersion } = useInquiryDocumentsContext();
  const { documentTypes = [], getDocumentTypeById } = useDocumentTypesContext();
  let lookupDocumentTypes = [];
  try {
    const inqCtx = useInquiriesContext();
    lookupDocumentTypes = inqCtx?.documentTypes || [];
  } catch {
    lookupDocumentTypes = [];
  }

  const effectiveDocTypes = (Array.isArray(lookupDocumentTypes) && lookupDocumentTypes.length > 0)
    ? lookupDocumentTypes
    : documentTypes;

  const isNewVersion = mode === 'new_version' && Boolean(targetDocument);

  const [documentTypeId, setDocumentTypeId] = useState('');
  const [documentTitle, setDocumentTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [fileError, setFileError] = useState('');
  const [titleError, setTitleError] = useState('');
  const [typeError, setTypeError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);

  // Active document type metadata from context or inquiry lookups
  const activeDocType = useMemo(() => {
    const typeId = isNewVersion ? targetDocument?.documentTypeId : documentTypeId;
    if (!typeId) return null;
    const fromLookup = effectiveDocTypes.find(
      (dt) => String(dt.id ?? dt.documentTypeId) === String(typeId)
    );
    if (fromLookup) {
      return {
        ...fromLookup,
        typeName: fromLookup.documentTypeName || fromLookup.typeName || fromLookup.name || '',
        maxSizeMB: fromLookup.maxFileSizeMB || fromLookup.maxSizeMB || 10,
        allowedExtensions: fromLookup.allowedExtensionList || fromLookup.allowedExtensions || [],
      };
    }
    return getDocumentTypeById ? getDocumentTypeById(typeId) : null;
  }, [isNewVersion, targetDocument, documentTypeId, effectiveDocTypes, getDocumentTypeById]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      if (isNewVersion && targetDocument) {
        setDocumentTypeId(targetDocument.documentTypeId);
        setDocumentTitle(targetDocument.documentTitle);
      } else {
        setDocumentTypeId(defaultDocumentTypeId || '');
        setDocumentTitle('');
      }
      setSelectedFile(null);
      setRemarks('');
      setFileError('');
      setTitleError('');
      setTypeError('');
      setSubmitting(false);
      setIsDragging(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [isOpen, isNewVersion, targetDocument, defaultDocumentTypeId]);

  // Document type options for Select
  const typeOptions = useMemo(() => {
    return effectiveDocTypes.filter((dt) => dt.isActive !== false).map((dt) => {
      const id = dt.documentTypeId || dt.id;
      const exts = formatAllowedExtensions(dt, ', ');
      const name = dt.documentTypeName || dt.typeName || dt.name || 'Document';
      return {
        value: id,
        label: `${name}${dt.isMandatory ? ' (Required)' : ''}${exts ? ` [${exts}]` : ''}`,
      };
    });
  }, [effectiveDocTypes]);

  // Validate selected file against active DocumentType
  function validateSelectedFile(file, docType) {
    if (!file) {
      return 'Please select a file to upload.';
    }

    if (!docType) {
      return '';
    }

    // 1. Extension check (case-insensitive)
    const fileName = file.name || '';
    const extIndex = fileName.lastIndexOf('.');
    const ext = extIndex >= 0 ? fileName.slice(extIndex).toLowerCase() : '';

    const allowed = getAllowedExtensionsArray(docType).map((e) => e.toLowerCase());
    if (allowed.length > 0 && !allowed.includes(ext)) {
      return `Only ${allowed.join(', ')} files allowed for ${docType.typeName}.`;
    }

    // 2. Size check (<= maxSizeMB)
    const maxBytes = (docType.maxSizeMB || 25) * 1024 * 1024;
    if (file.size > maxBytes) {
      return `File exceeds ${docType.maxSizeMB}MB limit.`;
    }

    return '';
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const errorMsg = validateSelectedFile(file, activeDocType);
    setSelectedFile(file);
    setFileError(errorMsg);

    // Auto-fill title if empty and in add mode
    if (!isNewVersion && !documentTitle.trim()) {
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setDocumentTitle(baseName);
      setTitleError('');
    }
  }

  function handleDocTypeChange(e) {
    const newTypeId = typeof e === 'object' && e?.target ? e.target.value : e;
    setDocumentTypeId(newTypeId);
    setTypeError('');

    const newDocType = newTypeId ? getDocumentTypeById(newTypeId) : null;
    if (selectedFile) {
      const errorMsg = validateSelectedFile(selectedFile, newDocType);
      setFileError(errorMsg);
    }
  }

  function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      const errorMsg = validateSelectedFile(file, activeDocType);
      setSelectedFile(file);
      setFileError(errorMsg);

      if (!isNewVersion && !documentTitle.trim()) {
        const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        setDocumentTitle(baseName);
        setTitleError('');
      }
    }
  }

  async function handleSubmit(e) {
    if (e) e.preventDefault();

    // Validation
    let hasErr = false;

    if (!isNewVersion && !documentTypeId) {
      setTypeError('Please select a document type.');
      hasErr = true;
    }

    if (!isNewVersion && !documentTitle.trim()) {
      setTitleError('Document title is required.');
      hasErr = true;
    }

    const fileValidation = validateSelectedFile(selectedFile, activeDocType);
    if (fileValidation) {
      setFileError(fileValidation);
      hasErr = true;
    }

    if (hasErr) return;

    setSubmitting(true);
    try {
      /* REVISION CODE PRESERVED (COMMENTED OUT)
      if (isNewVersion && targetDocument) {
        const res = await addDocumentVersion(
          inquiryId,
          targetDocument.documentId || targetDocument.id,
          {
            file: selectedFile,
            remarks,
            documentTypeId: targetDocument.documentTypeId,
            documentTitle: targetDocument.documentTitle,
          }
        );
        if (res.ok) {
          onClose();
        }
      } else {
      */
      const res = await addDocument(inquiryId, {
        documentTypeId,
        documentTitle,
        file: selectedFile,
        remarks,
      });
      if (res.ok) {
        onClose();
      }
      /* } */
    } finally {
      setSubmitting(false);
    }
  }

  const isSubmitDisabled =
    submitting ||
    !selectedFile ||
    Boolean(fileError) ||
    (!isNewVersion && (!documentTypeId || !documentTitle.trim()));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isNewVersion ? 'Upload New Document Version' : 'Upload Document Attachment'}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* NEW VERSION MODE: Read-only context banner */}
        {isNewVersion && targetDocument && (
          <div className="p-3.5 bg-surface rounded-xl border border-border space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-2xs font-semibold text-text-muted uppercase tracking-wider">
                Document Target
              </span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${activeDocType?.badgeClass}`}>
                {activeDocType?.typeName}
              </span>
            </div>
            <p className="text-sm font-bold text-heading">
              {targetDocument.documentTitle}
            </p>
            <div className="flex items-center justify-between text-xs text-text-muted pt-1 border-t border-border/60">
              <span>Current Revision: <strong className="text-heading font-mono">v{targetDocument.currentVersionNo}</strong></span>
              <span>Target Revision: <strong className="text-primary font-mono font-bold">v{(targetDocument.currentVersionNo || 1) + 1}</strong></span>
            </div>
          </div>
        )}

        {/* Reusable Document Uploader */}
        <DocumentUploader
          label={isNewVersion ? 'New Version File' : 'Attachment File'}
          required
          showDocTypeSelect={!isNewVersion}
          docTypeLabel="Document Type"
          moduleFilter="INQUIRY"
          options={typeOptions}
          selectedDocTypeId={documentTypeId}
          onDocTypeChange={(val) => handleDocTypeChange(val)}
          value={
            selectedFile
              ? {
                  fileName: selectedFile.name,
                  fileSize: formatFileSizeKB(Math.round(selectedFile.size / 1024)),
                  documentType: activeDocType?.documentTypeName || activeDocType?.typeName || 'Document',
                  file: selectedFile,
                }
              : null
          }
          onChange={(val) => {
            if (!val) {
              setSelectedFile(null);
              setFileError('');
            } else {
              setSelectedFile(val.file);
              setFileError('');
              if (!isNewVersion && !documentTitle.trim()) {
                const baseName = val.fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
                setDocumentTitle(baseName);
                if (titleError) setTitleError('');
              }
            }
          }}
          error={fileError || typeError}
          compact={false}
        />

        {/* ADD MODE: Document Title */}
        {!isNewVersion && (
          <Input
            id="doc-title-input"
            name="documentTitle"
            type="text"
            label="Document Title"
            placeholder="e.g. Precision Valve Spindle RFQ Specification"
            required
            value={documentTitle}
            onChange={(e) => {
              setDocumentTitle(e.target.value);
              if (titleError) setTitleError('');
            }}
            error={titleError}
          />
        )}

        {/* Remarks / Change Notes */}
        <Textarea
          id="upload-remarks"
          label={isNewVersion ? 'Version Change Remarks (Optional)' : 'Remarks / Notes (Optional)'}
          rows={2}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder={
            isNewVersion
              ? 'e.g. Revised dimensional drawing per client feedback on bore size...'
              : 'e.g. Initial customer RFQ document with scope requirements...'
          }
        />

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border">
          <CancelButton
            size="md"
            onClick={onClose}
            disabled={submitting}
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={submitting}
            disabled={isSubmitDisabled}
          >
            {isNewVersion ? (
              <>
                <IconUpload size={16} className="mr-1.5" />
                Upload Revision
              </>
            ) : (
              <>
                <IconAdd size={16} className="mr-1.5" />
                Upload Document
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
