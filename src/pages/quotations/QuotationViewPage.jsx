/**
 * QuotationViewPage.jsx — Full detailed view of Quotation record.
 *
 * Route: /quotations/:id
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  createColumnHelper,
} from '@tanstack/react-table';
import toast from 'react-hot-toast';
import { triggerPdfDownload } from '../../utils/fileHelpers';
import {
  IconBack,
  IconEdit,
  IconRefresh,
  IconCheck,
  IconSend,
  IconDownload,
  IconUpload,
  IconAdd,
  IconFileText,
  IconFileCheck,
  IconWarning,
  IconQuotation,
  IconChevronDown,
  IconChevronUp,
  IconPhone,
  IconMail,
  IconDelete,
  IconInfo,
  IconView,
} from '../../constants/icons';
import {
  PageHeader,
  Card,
  Badge,
  Button,
  ScrollableTabs,
  DetailField,
  TableContainer,
  Th,
  Td,
  SearchableSelect,
  ConfirmModal,
  FormattedHtmlBlock,
  DataTable,
  IconButton,
} from '../../components/ui';
import { useQuotationsContext } from '../../context/QuotationsContext';
import { usePaymentTermsContext } from '../../context/PaymentTermsContext';
import { useDeliveryTermsContext } from '../../context/DeliveryTermsContext';
import { clientService, quotationService } from '../../services';
import { formatCurrency } from '../../mocks/quotations';
import { formatAddressValue } from '../../models/quotations/quotationModel';
import { formatDate, formatDateTime } from '../../utils/dateUtils';
import { isHtmlMarkup } from '../../utils/htmlUtils';
import ChangeStatusModal from './components/ChangeStatusModal';
import RecordPOModal from './components/RecordPOModal';
import AddNegotiationModal from './components/AddNegotiationModal';
import MailLogViewModal from '../../components/common/MailLogViewModal';
import EditNegotiationModal from './components/EditNegotiationModal';
import UploadDocumentModal from './components/UploadDocumentModal';
import SendQuotationMailModal from './components/SendQuotationMailModal';
import LetterHeaderModal from './components/LetterHeaderModal';
import useColumnResize from '../../hooks/useColumnResize';

const documentColumnHelper = createColumnHelper();
const revisionColumnHelper = createColumnHelper();
const mailLogColumnHelper = createColumnHelper();

export default function QuotationViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from;
  const { getQuotationById, fetchQuotationDetail, fetchLookups, submitForApproval, deleteNegotiationStage, lookups } = useQuotationsContext();
  const { paymentTerms: masterPaymentTerms = [], ensurePaymentTermsLoaded } = usePaymentTermsContext?.() || {};
  const { deliveryTerms: masterDeliveryTerms = [], ensureDeliveryTermsLoaded } = useDeliveryTermsContext?.() || {};

  useEffect(() => {
    ensurePaymentTermsLoaded?.();
    ensureDeliveryTermsLoaded?.();
  }, [ensurePaymentTermsLoaded, ensureDeliveryTermsLoaded]);
  const [quotationDetail, setQuotationDetail] = useState(null);
  const [clientDetail, setClientDetail] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const [isSubmittingApproval, setIsSubmittingApproval] = useState(false);
  const handleApprove = async () => {
    // Optimistic update — immediately show Pending state
    setQuotationDetail((prev) => ({
      ...prev,
      approvalStatus: 2,
      canSubmitForApproval: false,
    }));

    setIsSubmittingApproval(true);
    try {
      const fresh = await submitForApproval(quotation.id);
      if (fresh && fresh.id) {
        setQuotationDetail(fresh);
      } else {
        const refetched = await fetchQuotationDetail(quotation.id);
        if (refetched) setQuotationDetail(refetched);
      }
    } catch (err) {
      // On failure — revert optimistic update
      setQuotationDetail((prev) => ({
        ...prev,
        approvalStatus: quotation.approvalStatus,
        canSubmitForApproval: quotation.canSubmitForApproval,
      }));
      toast.error(err?.message || 'Failed to submit for approval');
    } finally {
      setIsSubmittingApproval(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    if (id && fetchQuotationDetail) {
      setIsLoadingDetail(true);
      fetchQuotationDetail(id)
        .then((res) => {
          if (isMounted && res) {
            setQuotationDetail(res);
          }
        })
        .finally(() => {
          if (isMounted) setIsLoadingDetail(false);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [id, fetchQuotationDetail]);

  const handleRefreshDetail = useCallback(async () => {
    if (!id || !fetchQuotationDetail) return null;
    try {
      const res = await fetchQuotationDetail(id);
      if (res) {
        setQuotationDetail(res);
      }
      return res;
    } catch (err) {
      console.error('Failed to refresh quotation detail:', err);
      return null;
    }
  }, [id, fetchQuotationDetail]);

  const cachedQuotation = getQuotationById(id);
  const quotation = quotationDetail
    ? {
      ...cachedQuotation,
      ...quotationDetail,
      revisions: quotationDetail?.revisions?.length
        ? quotationDetail.revisions
        : cachedQuotation?.revisions,
      negotiations: quotationDetail?.negotiations ?? cachedQuotation?.negotiations,
      nextStatuses: quotationDetail?.nextStatuses?.length
        ? quotationDetail.nextStatuses
        : cachedQuotation?.nextStatuses,
    }
    : cachedQuotation;

  const resolvedClientId =
    quotation?.clientId ||
    quotation?.client?.id ||
    quotation?.client?.clientId ||
    quotation?.inquiry?.clientId ||
    null;

  // Calculate latest revision number based on the maximum revisionNo in revisions
  const latestRevisionNo = useMemo(() => {
    const revs = quotation?.revisions || [];
    if (revs.length === 0) return quotation?.currentRevision ?? 0;
    return Math.max(...revs.map((r) => Number(r.revisionNo ?? 0)));
  }, [quotation?.revisions, quotation?.currentRevision]);

  // Active Revision to view (defaults to latest)
  const [selectedRevNo, setSelectedRevNo] = useState(() => {
    return quotation?.currentRevision !== undefined
      ? quotation.currentRevision
      : 0;
  });

  // Historical revisions cache and loading state (F7: Fetch full lines from /api/quotation-revisions/{id})
  const [historicalRevisions, setHistoricalRevisions] = useState({});
  const [isLoadingHistoricalRev, setIsLoadingHistoricalRev] = useState(false);

  useEffect(() => {
    if (quotation?.currentRevision !== undefined) {
      setSelectedRevNo(quotation.currentRevision);
    } else if (quotation?.revisions?.length) {
      const maxNo = Math.max(...quotation.revisions.map((r) => Number(r.revisionNo ?? 0)));
      setSelectedRevNo(maxNo);
    }
  }, [quotation?.currentRevision, quotation?.revisions]);

  const isViewingLatestRev = selectedRevNo === latestRevisionNo;

  const selectedRevSummary = useMemo(() => {
    if (!quotation?.revisions || quotation.revisions.length === 0) return null;
    return quotation.revisions.find((r) => (r.revisionNo ?? 0) === selectedRevNo) || null;
  }, [quotation?.revisions, selectedRevNo]);

  useEffect(() => {
    if (isViewingLatestRev) return;
    const revId = selectedRevSummary?.id || selectedRevSummary?.revisionId;
    if (!revId) return;

    if (historicalRevisions[revId]) return;

    let isMounted = true;
    setIsLoadingHistoricalRev(true);
    quotationService
      .getRevisionById(revId)
      .then((detail) => {
        if (isMounted && detail) {
          setHistoricalRevisions((prev) => ({
            ...prev,
            [revId]: detail,
          }));
        }
      })
      .catch((err) => {
        console.error('Failed to load historical revision:', err);
        toast.error(`Could not load Revision ${selectedRevNo} details`);
      })
      .finally(() => {
        if (isMounted) setIsLoadingHistoricalRev(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isViewingLatestRev, selectedRevSummary, selectedRevNo, historicalRevisions]);

  const activeHistoricalDetail = useMemo(() => {
    if (isViewingLatestRev) return null;
    const revId = selectedRevSummary?.id || selectedRevSummary?.revisionId;
    return revId ? historicalRevisions[revId] : null;
  }, [isViewingLatestRev, selectedRevSummary, historicalRevisions]);

  // Per-revision tab data: latest revision uses quotation-level data, older ones use the fetched revision.
  const displayNegotiations = useMemo(
    () => (isViewingLatestRev ? quotation?.negotiations : activeHistoricalDetail?.negotiations) || [],
    [isViewingLatestRev, quotation?.negotiations, activeHistoricalDetail?.negotiations]
  );
  const displayDocuments = useMemo(
    () => (isViewingLatestRev ? quotation?.documents : activeHistoricalDetail?.documents) || [],
    [isViewingLatestRev, quotation?.documents, activeHistoricalDetail?.documents]
  );
  const displayMailLogs = useMemo(
    () => (isViewingLatestRev ? quotation?.mailLogs : activeHistoricalDetail?.mailLogs) || [],
    [isViewingLatestRev, quotation?.mailLogs, activeHistoricalDetail?.mailLogs]
  );

  const [downloadingDocId, setDownloadingDocId] = useState(null);

  const handleDownloadDocument = async (doc) => {
    if (!doc?.id) return;
    setDownloadingDocId(doc.id);
    try {
      await quotationService.downloadQuotationDocument(doc.id, doc.fileName || 'quotation-document.pdf');
      toast.success(`Downloaded ${doc.fileName || 'document'}`);
    } catch (err) {
      console.error('Failed to download document:', err);
      toast.error(err?.message || 'Failed to download document');
    } finally {
      setDownloadingDocId(null);
    }
  };

  // Sort documents newest-first (by uploadedAt / uploadedOn, then id descending)
  const documentsData = useMemo(() => {
    const docs = displayDocuments;
    return [...docs].sort((a, b) => {
      const tA = new Date(a.uploadedAt || a.uploadedOn || 0).getTime();
      const tB = new Date(b.uploadedAt || b.uploadedOn || 0).getTime();
      if (tB !== tA) return tB - tA;
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });
  }, [displayDocuments]);

  const isGeneratedQuotationPdf = (doc) =>
    String(doc?.documentTypeCode || '').toUpperCase() === 'QUOTATION_PDF' ||
    String(doc?.documentType || doc?.documentTypeName || '').toLowerCase() === 'quotation pdf';

  // TanStack Table columns definition for Documents tab with column resizing
  const newestQuotationPdfId = useMemo(() => {
    const newestPdf = documentsData.find(isGeneratedQuotationPdf);
    return newestPdf?.id ?? null;
  }, [documentsData]);

  const documentColumns = useMemo(() => {
    return [
      documentColumnHelper.accessor('fileName', {
        header: 'FILE NAME',
        size: 260,
        minSize: 180,
        cell: (info) => {
          const doc = info.row.original;
          const isQuotationPdf = isGeneratedQuotationPdf(doc);
          const isCurrentPdf = isQuotationPdf && newestQuotationPdfId !== null && doc.id === newestQuotationPdfId;
          return (
            <div className="flex items-center gap-2 min-w-0">
              {isQuotationPdf ? (
                <IconFileCheck size={16} className="text-primary shrink-0" title="Generated Quotation PDF" />
              ) : (
                <IconFileText size={16} className="text-primary shrink-0" />
              )}
              <span className="font-semibold text-xs text-primary truncate hover:underline cursor-pointer" title={doc.fileName}>
                {doc.fileName}
              </span>
              {isCurrentPdf && (
                <Badge variant="success" size="sm">Current</Badge>
              )}
            </div>
          );
        },
      }),
      documentColumnHelper.accessor('documentType', {
        header: 'DOCUMENT TYPE',
        size: 150,
        minSize: 120,
        cell: (info) => {
          const doc = info.row.original;
          const isQuotationPdf = isGeneratedQuotationPdf(doc);
          return (
            <Badge variant={isQuotationPdf ? 'info' : 'neutral'} size="sm">
              {info.getValue() || 'Document'}
            </Badge>
          );
        },
      }),
      documentColumnHelper.display({
        id: 'source',
        header: 'SOURCE',
        size: 110,
        minSize: 90,
        cell: (info) => {
          const isQuotationPdf = isGeneratedQuotationPdf(info.row.original);
          return (
            <Badge variant={isQuotationPdf ? 'primary' : 'neutral'} size="sm">
              {isQuotationPdf ? 'Generated' : 'Uploaded'}
            </Badge>
          );
        },
      }),
      documentColumnHelper.accessor('revisionNo', {
        header: 'REVISION',
        size: 100,
        minSize: 80,
        cell: (info) => (
          <span className="font-mono text-xs">Rev {info.getValue() ?? 0}</span>
        ),
      }),
      documentColumnHelper.accessor('linkedStage', {
        header: 'LINKED STAGE',
        size: 140,
        minSize: 100,
        cell: (info) => (
          <span className="text-xs text-text-muted">{info.getValue() || '—'}</span>
        ),
      }),
      documentColumnHelper.accessor('uploadedAt', {
        header: 'UPLOADED',
        size: 140,
        minSize: 110,
        cell: (info) => (
          <span className="font-mono text-xs text-text-muted">
            {info.getValue() ? formatDate(info.getValue()) : '—'}
          </span>
        ),
      }),
      documentColumnHelper.accessor('fileSize', {
        header: 'SIZE',
        size: 100,
        minSize: 80,
        cell: (info) => (
          <span className="font-mono text-2xs text-text-muted">{info.getValue() || '—'}</span>
        ),
      }),
      documentColumnHelper.display({
        id: 'actions',
        header: 'ACTION',
        size: 70,
        minSize: 60,
        cell: (info) => {
          const doc = info.row.original;
          const isDownloading = downloadingDocId === doc.id;
          return (
            <div className="flex items-center justify-end">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => handleDownloadDocument(doc)}
                disabled={isDownloading}
                title="Download document"
                aria-label="Download document"
                className="h-7 w-7 p-0 text-primary hover:text-primary-dark hover:bg-primary/10 rounded-md flex items-center justify-center"
              >
                <IconDownload size={15} className={isDownloading ? 'animate-spin text-primary' : ''} />
              </Button>
            </div>
          );
        },
      }),
    ];
  }, [downloadingDocId, newestQuotationPdfId]);

  const documentsTable = useReactTable({
    data: documentsData,
    columns: documentColumns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
    enableColumnResizing: true,
    columnResizeMode: 'onChange',
  });

  // TanStack Table columns definition for Revisions tab with column resizing
  const revisionColumns = useMemo(() => {
    return [
      revisionColumnHelper.accessor('revisionNo', {
        header: 'REVISION',
        size: 180,
        minSize: 130,
        cell: (info) => {
          const rev = info.row.original;
          return (
            <div className="font-mono text-xs font-bold text-heading flex items-center gap-1.5 flex-wrap">
              <span>Rev {rev.revisionNo}</span>
              {rev.revisionNo === latestRevisionNo && (
                <Badge variant="role" size="sm">
                  Latest
                </Badge>
              )}
              {(quotation?.poReceived || quotation?.status === 'Confirmed') && rev.revisionNo === latestRevisionNo && (
                <Badge variant="success" size="sm" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  PO Confirmed
                </Badge>
              )}
              {(quotation?.poReceived || quotation?.status === 'Confirmed') && rev.revisionNo < latestRevisionNo && (
                <Badge variant="neutral" size="sm" className="opacity-70">
                  Superseded
                </Badge>
              )}
            </div>
          );
        },
      }),
      revisionColumnHelper.accessor('revisionDate', {
        header: 'DATE',
        size: 140,
        minSize: 110,
        cell: (info) => (
          <span className="font-mono text-xs text-text-muted">
            {info.getValue() ? formatDate(info.getValue()) : '—'}
          </span>
        ),
      }),
      revisionColumnHelper.accessor('revisionReason', {
        header: 'CHANGE REASON',
        size: 260,
        minSize: 160,
        cell: (info) => (
          <span className="text-xs text-heading truncate block" title={info.getValue() || '—'}>
            {info.getValue() || '—'}
          </span>
        ),
      }),
      revisionColumnHelper.accessor('status', {
        header: 'STATUS',
        size: 140,
        minSize: 110,
        cell: (info) => {
          const st = info.getValue();
          return (
            <Badge
              variant={
                st === 'Sent' ? 'info' :
                  st === 'Confirmed' ? 'success' :
                    st === 'In Negotiation' ? 'warning' :
                      st === 'PO Received' ? 'success' :
                        'neutral'
              }
              size="sm"
            >
              {st || 'Draft'}
            </Badge>
          );
        },
      }),
      revisionColumnHelper.accessor('grandTotal', {
        header: 'TOTAL',
        size: 150,
        minSize: 110,
        cell: (info) => (
          <span className="font-mono font-bold text-xs text-heading text-right block">
            {formatCurrency(info.getValue(), quotation?.currency)}
          </span>
        ),
      }),
      revisionColumnHelper.display({
        id: 'actions',
        header: 'ACTION',
        size: 90,
        minSize: 70,
        cell: (info) => {
          const rev = info.row.original;
          return (
            <div className="flex items-center justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedRevNo(rev.revisionNo);
                  setActiveTab('overview');
                }}
              >
                View
              </Button>
            </div>
          );
        },
      }),
    ];
  }, [latestRevisionNo, quotation?.poReceived, quotation?.status, quotation?.currency]);

  const revisionsData = useMemo(() => {
    return [...(quotation?.revisions || [])].reverse();
  }, [quotation?.revisions]);

  const revisionsTable = useReactTable({
    data: revisionsData,
    columns: revisionColumns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
    enableColumnResizing: true,
    columnResizeMode: 'onChange',
  });

  // TanStack Table columns definition for Mail Log tab with column resizing
  const mailLogColumns = useMemo(() => {
    return [
      mailLogColumnHelper.accessor('sentAt', {
        header: 'SENT ON',
        size: 160,
        minSize: 120,
        cell: (info) => (
          <span className="font-mono text-xs text-text-muted whitespace-nowrap">
            {formatDateTime(info.row.original.sentOn || info.getValue())}
          </span>
        ),
      }),
      mailLogColumnHelper.accessor('to', {
        header: 'TO',
        size: 200,
        minSize: 140,
        cell: (info) => (
          <span className="text-xs font-medium text-heading truncate block" title={info.getValue()}>
            {info.getValue() || '—'}
          </span>
        ),
      }),
      mailLogColumnHelper.accessor('subject', {
        header: 'SUBJECT',
        size: 280,
        minSize: 180,
        cell: (info) => (
          <span className="text-xs text-heading truncate block" title={info.getValue()}>
            {info.getValue() || '—'}
          </span>
        ),
      }),
      mailLogColumnHelper.accessor('revisionNo', {
        header: 'REVISION',
        size: 110,
        minSize: 80,
        cell: (info) => (
          <span className="font-mono text-xs text-center block">Rev {info.getValue() ?? 0}</span>
        ),
      }),
      mailLogColumnHelper.accessor('result', {
        header: 'RESULT',
        size: 130,
        minSize: 100,
        cell: (info) => {
          const log = info.row.original;
          const isSuccess = log.result === 'Success';
          return (
            <div className="flex flex-col items-center">
              <Badge variant={isSuccess ? 'success' : 'danger'} size="sm">
                {log.result || 'Unknown'}
              </Badge>
              {log.error && (
                <span className="text-3xs text-danger mt-0.5 truncate max-w-[120px]" title={log.error}>
                  {log.error}
                </span>
              )}
            </div>
          );
        },
      }),
      mailLogColumnHelper.display({
        id: 'actions',
        header: 'ACTIONS',
        size: 80,
        minSize: 70,
        cell: (info) => (
          <div className="flex justify-center">
            <IconButton
              size="sm"
              variant="ghost"
              title="View Email"
              aria-label="View Email"
              icon={<IconView size={14} />}
              onClick={() => setViewingMailLog(info.row.original)}
            />
          </div>
        ),
      }),
    ];
  }, []);

  const mailLogsData = displayMailLogs;

  const mailLogsTable = useReactTable({
    data: mailLogsData,
    columns: mailLogColumns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
    enableColumnResizing: true,
    columnResizeMode: 'onChange',
  });

  useEffect(() => {
    if (!resolvedClientId) return;
    let isMounted = true;
    clientService
      .getClientById(resolvedClientId)
      .then((detail) => {
        if (isMounted && detail) {
          setClientDetail(detail);
        }
      })
      .catch((err) => {
        console.warn('Could not load client detail for quotation view:', err);
      });
    return () => {
      isMounted = false;
    };
  }, [resolvedClientId]);

  const clientContacts = useMemo(() => {
    if (!clientDetail) return quotation?.client?.contacts || [];
    return (
      clientDetail.currentDetail?.contacts ||
      clientDetail.contacts ||
      clientDetail.versions?.[0]?.contacts ||
      clientDetail.activeVersion?.contacts ||
      quotation?.client?.contacts ||
      []
    );
  }, [clientDetail, quotation?.client?.contacts]);

  const resolvedClientContact = useMemo(() => {
    if (!clientContacts || clientContacts.length === 0) return null;
    if (quotation?.clientContactId) {
      const byId = clientContacts.find(
        (c) => String(c.clientContactId || c.id) === String(quotation.clientContactId)
      );
      if (byId) return byId;
    }
    if (quotation?.contactPerson && quotation.contactPerson !== '—') {
      const byName = clientContacts.find(
        (c) =>
          (c.fullName || `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.name || '')
            .toLowerCase() === quotation.contactPerson.toLowerCase()
      );
      if (byName) return byName;
    }
    return clientContacts.find((c) => c.isPrimary) || clientContacts[0] || null;
  }, [clientContacts, quotation?.clientContactId, quotation?.contactPerson]);

  const resolvedContactPerson = useMemo(() => {
    if (quotation?.contactPerson && quotation.contactPerson !== '—') return quotation.contactPerson;
    if (resolvedClientContact) {
      return (
        resolvedClientContact.fullName ||
        `${resolvedClientContact.firstName || ''} ${resolvedClientContact.lastName || ''}`.trim() ||
        resolvedClientContact.name ||
        '—'
      );
    }
    return (
      clientDetail?.currentDetail?.contactPerson ||
      clientDetail?.contactPerson ||
      quotation?.client?.primaryContact ||
      quotation?.inquiry?.contactPerson ||
      '—'
    );
  }, [quotation?.contactPerson, quotation?.client, quotation?.inquiry, resolvedClientContact, clientDetail]);

  const resolvedContactPhone = useMemo(() => {
    if (quotation?.contactPhone) return quotation.contactPhone;
    if (resolvedClientContact) {
      return (
        resolvedClientContact.phoneNo ||
        resolvedClientContact.mobile1 ||
        resolvedClientContact.phone ||
        resolvedClientContact.contactPhone ||
        ''
      );
    }
    return (
      clientDetail?.currentDetail?.officialMobile ||
      clientDetail?.phone ||
      quotation?.client?.officialMobile ||
      quotation?.inquiry?.contactPhone ||
      ''
    );
  }, [quotation?.contactPhone, quotation?.client, quotation?.inquiry, resolvedClientContact, clientDetail]);

  const resolvedContactEmail = useMemo(() => {
    if (quotation?.contactEmail) return quotation.contactEmail;
    if (resolvedClientContact) {
      return (
        resolvedClientContact.email ||
        resolvedClientContact.officialEmail ||
        resolvedClientContact.contactEmail ||
        ''
      );
    }
    return (
      clientDetail?.currentDetail?.officialEmail ||
      clientDetail?.email ||
      quotation?.client?.officialEmail ||
      quotation?.inquiry?.contactEmail ||
      ''
    );
  }, [quotation?.contactEmail, quotation?.client, quotation?.inquiry, resolvedClientContact, clientDetail]);

  const resolvedClientAddress = useMemo(() => {
    const rawAddr = formatAddressValue(quotation?.clientAddress);
    if (rawAddr && rawAddr !== '—') return rawAddr;
    if (clientDetail) {
      const addrs =
        clientDetail.currentDetail?.addresses ||
        clientDetail.addresses ||
        clientDetail.versions?.[0]?.addresses ||
        [];
      if (quotation?.clientAddressId) {
        const matched = addrs.find((a) => String(a.clientAddressId || a.id) === String(quotation.clientAddressId));
        if (matched) return formatAddressValue(matched);
      }
      if (addrs[0]) return formatAddressValue(addrs[0]);
    }
    return formatAddressValue(quotation?.client?.addresses?.[0]) || '—';
  }, [quotation?.clientAddress, quotation?.clientAddressId, quotation?.client, clientDetail]);

  const enhancedQuotation = useMemo(() => {
    if (!quotation) return null;
    return {
      ...quotation,
      contactPerson: resolvedContactPerson && resolvedContactPerson !== '—' ? resolvedContactPerson : quotation.contactPerson,
      contactPhone: resolvedContactPhone || quotation.contactPhone,
      contactEmail: resolvedContactEmail || quotation.contactEmail,
      clientAddress: resolvedClientAddress && resolvedClientAddress !== '—' ? resolvedClientAddress : quotation.clientAddress,
      clientContactId: resolvedClientContact?.clientContactId || resolvedClientContact?.id || quotation.clientContactId,
    };
  }, [quotation, resolvedContactPerson, resolvedContactPhone, resolvedContactEmail, resolvedClientAddress, resolvedClientContact]);

  useEffect(() => {
    fetchLookups?.();
  }, [fetchLookups]);

  // Modals state
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isPoModalOpen, setIsPoModalOpen] = useState(false);
  const [isNegModalOpen, setIsNegModalOpen] = useState(false);
  const [editingStage, setEditingStage] = useState(null);
  const [isEditNegModalOpen, setIsEditNegModalOpen] = useState(false);
  const [deletingStage, setDeletingStage] = useState(null);
  const [isDeleteNegModalOpen, setIsDeleteNegModalOpen] = useState(false);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [isMailModalOpen, setIsMailModalOpen] = useState(false);
  const [viewingMailLog, setViewingMailLog] = useState(null);
  const [isConfirmApprovalOpen, setIsConfirmApprovalOpen] = useState(false);
  const [isLetterHeaderModalOpen, setIsLetterHeaderModalOpen] = useState(false);
  const [letterHeaderSaved, setLetterHeaderSaved] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Active Tab: 'overview' | 'revisions' | 'negotiation' | 'documents' | 'mail'
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedDescIds, setExpandedDescIds] = useState(() => new Set());

  const activeRevision = useMemo(() => {
    if (!quotation || !quotation.revisions || quotation.revisions.length === 0) return null;
    const byNo = quotation.revisions.find((r) => (r.revisionNo ?? 0) === selectedRevNo);
    const baseRev = byNo || quotation.revisions.find((r) => (r.revisionNo ?? 0) === latestRevisionNo) || quotation.revisions[0];

    if (isViewingLatestRev) {
      return {
        ...baseRev,
        items: quotation.items || [],
        taxes: quotation.taxes || [],
        subtotal: quotation.subtotal,
        totalTax: quotation.totalTax,
        grandTotal: quotation.grandTotal,
        paymentTerms: quotation.paymentTerms,
        paymentTermIds: quotation.paymentTermIds,
        paymentTermNames: quotation.paymentTermNames,
        deliveryTerms: quotation.deliveryTerms,
        deliveryTermIds: quotation.deliveryTermIds,
        deliveryTermNames: quotation.deliveryTermNames,
      };
    }

    if (activeHistoricalDetail) {
      return {
        ...baseRev,
        ...activeHistoricalDetail,
        items: activeHistoricalDetail.items || [],
        taxes: activeHistoricalDetail.taxes || [],
        subtotal: activeHistoricalDetail.subtotal ?? baseRev.subtotal,
        totalTax: activeHistoricalDetail.totalTax ?? baseRev.totalTax,
        grandTotal: activeHistoricalDetail.grandTotal ?? baseRev.grandTotal,
      };
    }

    return baseRev;
  }, [quotation, selectedRevNo, latestRevisionNo, isViewingLatestRev, activeHistoricalDetail]);

  const isDraftQuotation =
    String(quotation?.status || activeRevision?.status || '').trim().toLowerCase() === 'draft';

  const activeRevisionId = activeRevision?.revisionId || activeRevision?.id || null;

  useEffect(() => {
    if (!activeRevisionId) {
      setLetterHeaderSaved(false);
      return;
    }
    let isMounted = true;
    quotationService
      .getRevisionLetterHeader(activeRevisionId)
      .then((data) => {
        if (isMounted) setLetterHeaderSaved(Boolean(data?.isSaved));
      })
      .catch(() => {
        if (isMounted) setLetterHeaderSaved(false);
      });
    return () => {
      isMounted = false;
    };
  }, [activeRevisionId]);

  const handleGeneratePdf = async () => {
    if (!activeRevisionId) return;
    setIsGeneratingPdf(true);
    try {
      await quotationService.generateRevisionPdf(activeRevisionId);
      toast.success('Quotation PDF generated and saved to Documents.');
      await handleRefreshDetail();
      setActiveTab('documents');
    } catch (err) {
      toast.error(err?.detail || err?.message || 'Failed to generate quotation PDF');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const displayedItems = useMemo(() => {
    if (isViewingLatestRev) {
      return quotation?.items || [];
    }
    return activeHistoricalDetail?.items || [];
  }, [isViewingLatestRev, quotation?.items, activeHistoricalDetail?.items]);

  const activeTaxTreatment = activeRevision?.taxTreatment || quotation?.taxTreatment || '';
  const activeTaxTreatmentLabel = useMemo(() => {
    return activeTaxTreatment || '';
  }, [activeTaxTreatment]);

  const activeTaxes = useMemo(() => {
    const rawTaxes = isViewingLatestRev
      ? (quotation?.taxes || [])
      : (activeHistoricalDetail?.taxes || activeRevision?.taxes || []);
    if (Array.isArray(rawTaxes) && rawTaxes.length > 0) {
      return rawTaxes.map((t) => {
        const id = t.taxConfigDetailId || t.id || t;
        const matched = lookups?.taxes?.find((lt) => String(lt.taxConfigDetailId || lt.id) === String(id));
        return {
          id,
          taxConfigDetailId: id,
          taxName: matched?.taxName || t.taxName || t.name || 'GST',
          taxPercent: Number(matched?.taxPercent ?? t.taxPercent ?? t.rate ?? 0),
          taxAmount: Number(t.taxAmount || 0),
        };
      });
    }
    return [];
  }, [isViewingLatestRev, quotation?.taxes, activeHistoricalDetail?.taxes, activeRevision?.taxes, lookups?.taxes]);

  const activeTotalsBreakdown = useMemo(() => {
    const rawSubtotal = Number(activeRevision?.subtotal);
    const fallbackSubtotal = Number(quotation?.subtotal);
    const itemsSum = displayedItems.reduce((acc, it) => acc + (Number(it.amount) || (Number(it.quantity) * Number(it.rate)) || 0), 0);
    const subtotal = rawSubtotal > 0 ? rawSubtotal : (fallbackSubtotal > 0 ? fallbackSubtotal : itemsSum);

    const rawTotalTax = Number(activeRevision?.totalTax ?? activeRevision?.taxAmount);
    const fallbackTotalTax = Number(quotation?.totalTax ?? quotation?.taxAmount);
    const taxesSum = activeTaxes.reduce((acc, t) => acc + (Number(t.taxAmount) || 0), 0);
    const totalTax = rawTotalTax > 0 ? rawTotalTax : (fallbackTotalTax > 0 ? fallbackTotalTax : taxesSum);

    const packingCharges = Number(activeRevision?.packingCharges ?? quotation?.packingCharges ?? 0);
    const freightCharges = Number(activeRevision?.freightCharges ?? quotation?.freightCharges ?? 0);
    const freightText = activeRevision?.freightText || quotation?.freightText || '';
    const otherCharges = Number(activeRevision?.otherCharges ?? quotation?.otherCharges ?? 0);
    const otherChargesDescription = activeRevision?.otherChargesDescription || quotation?.otherChargesDescription || '';
    const rawGrandTotal = Number(activeRevision?.grandTotal ?? quotation?.grandTotal);
    const grandTotal = rawGrandTotal > 0 ? rawGrandTotal : (subtotal + packingCharges + freightCharges + otherCharges + totalTax);

    const lineTaxAmount = Number(
      activeRevision?.lineTaxAmount ??
      quotation?.lineTaxAmount ??
      displayedItems.reduce((acc, it) => acc + (Number(it.taxAmount) || 0), 0)
    );

    const taxesBreakdown = activeTaxes.map((tx) => {
      const computedAmount = tx.taxAmount > 0
        ? tx.taxAmount
        : Math.round(((subtotal * tx.taxPercent) / 100) * 100) / 100;
      return {
        id: tx.id || tx.taxConfigDetailId,
        name: tx.taxName,
        percent: tx.taxPercent,
        amount: computedAmount,
      };
    });

    return {
      subtotal,
      packingCharges,
      freightCharges,
      freightText,
      otherCharges,
      otherChargesDescription,
      lineTaxAmount,
      taxAmount: totalTax,
      totalTax,
      grandTotal,
      taxesBreakdown,
    };
  }, [displayedItems, activeTaxes, activeRevision, quotation]);

  const itemsWithDescription = useMemo(() => {
    return displayedItems.filter((it) => Boolean(it.description?.trim()));
  }, [displayedItems]);

  const totalItemQuantity = useMemo(() => {
    return displayedItems.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
  }, [displayedItems]);

  const allDescriptionsExpanded = useMemo(() => {
    if (itemsWithDescription.length === 0) return false;
    return displayedItems.every((it, idx) =>
      !it.description?.trim() || expandedDescIds.has(it.id || `row-${idx}`)
    );
  }, [displayedItems, itemsWithDescription.length, expandedDescIds]);

  const handleToggleDescription = (key) => {
    setExpandedDescIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleToggleAllDescriptions = () => {
    if (allDescriptionsExpanded) {
      setExpandedDescIds(new Set());
    } else {
      const allKeys = new Set(
        (activeRevision?.items || [])
          .map((it, idx) => (it.description?.trim() ? (it.id || `row-${idx}`) : null))
          .filter(Boolean)
      );
      setExpandedDescIds(allKeys);
    }
  };

  // Options for Revision dropdown
  const revisionSelectOptions = useMemo(() => {
    return (quotation?.revisions || []).map((r) => ({
      value: String(r.revisionNo ?? 0),
      label: `Revision ${r.revisionNo ?? 0} ${(r.revisionNo ?? 0) === latestRevisionNo ? '(Latest)' : ''}`,
    }));
  }, [quotation?.revisions, latestRevisionNo]);

  // Column Resizing for Quoted Products Table
  const MIN_PRODUCT_COL_WIDTHS = useMemo(
    () => ({
      index: 44,
      product: 240,
      quantity: 70,
      rate: 110,
      otherCharges: 110,
      tax: 90,
      amount: 130,
    }),
    []
  );

  const INITIAL_PRODUCT_COL_WIDTHS = useMemo(
    () => ({
      index: 48,
      product: 360,
      quantity: 80,
      rate: 140,
      otherCharges: 130,
      tax: 100,
      amount: 150,
    }),
    []
  );

  const {
    colWidths: productColWidths,
    resizingCol: resizingProductCol,
    handleStartResize: handleStartProductResize,
  } = useColumnResize(INITIAL_PRODUCT_COL_WIDTHS, MIN_PRODUCT_COL_WIDTHS);

  if (!quotation && isLoadingDetail) {
    return (
      <div className="p-12 text-center text-text-muted text-sm animate-pulse">
        Loading quotation details...
      </div>
    );
  }

  if (!quotation) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center space-y-4">
        <h2 className="text-xl font-bold text-heading">Quotation Not Found</h2>
        <p className="text-xs text-text-muted">The requested quotation ({id}) does not exist.</p>
        <Button variant="primary" onClick={() => navigate(fromPath || '/quotations')}>
          {fromPath === '/dashboard' ? 'Back to Dashboard' : 'Back to Quotations'}
        </Button>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'revisions', label: `Revisions (${quotation.revisions?.length || 1})` },
    { id: 'negotiation', label: `Negotiation (${displayNegotiations.length})` },
    { id: 'documents', label: `Documents (${displayDocuments.length})` },
    { id: 'mail', label: `Mail Log (${displayMailLogs.length})` },
  ];

  return (
    <div className="w-full space-y-6 pb-20">
      {/* ── Top PageHeader with Standard Back Button & Action Toolbar ── */}
      <PageHeader
        title={
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-heading">{quotation.quotationNo}</span>
            <Badge
              variant={
                quotation.status === 'PO Received' || quotation.poReceived
                  ? 'success'
                  : quotation.status === 'Confirmed'
                    ? 'success'
                    : quotation.status === 'In Negotiation'
                      ? 'warning'
                      : quotation.status === 'Sent'
                        ? 'info'
                        : 'neutral'
              }
              size="md"
            >
              {quotation.poReceived || quotation.status === 'PO Received' ? 'PO Received' : quotation.status}
            </Badge>

            {quotation.approvalStatus === 2 || quotation.pendingApprovalRequestId ? (
              <Link
                to="/approvals?module=QUOTATION"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 transition-colors"
                title="Click to view in Approvals Queue"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Awaiting Internal Approval
              </Link>
            ) : quotation.approvalStatus === 3 ? (
              <Badge
                variant="success"
                size="md"
                title="Approved by management — ready to send to customer"
              >
                Internally Approved
              </Badge>
            ) : quotation.approvalStatus === 4 ? (
              <Badge
                variant="danger"
                size="md"
                title="Rejected by approver — resubmit after edits"
              >
                Internally Rejected
              </Badge>
            ) : null}
          </div>
        }
        subtitle={
          <div className="text-xs text-text-muted mt-0.5 flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-heading">{quotation.clientName}</span>
            <span>·</span>
            <span>
              Inquiry: <span className="font-mono">{quotation.inquiryNo}</span>
            </span>
            <span>·</span>
            <span>
              Total:{' '}
              <strong className="text-primary font-mono">
                {formatCurrency(
                  activeRevision?.grandTotal || 0,
                  activeRevision?.currency || quotation.currency
                )}
              </strong>
            </span>
          </div>
        }
        icon={<IconQuotation className="h-6 w-6 text-primary" aria-hidden="true" />}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={IconBack}
            onClick={() => navigate(fromPath || '/quotations')}
          >
            {fromPath === '/dashboard' ? 'Back to Dashboard' : 'Back to Quotations'}
          </Button>
        }
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {/* Quotation PDF download hidden until backend provides PDF generation endpoint */}
            {/* <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                triggerPdfDownload(`Quotation-${quotation.quotationNo}-Rev${activeRevision?.revisionNo ?? 0}.pdf`, {
                  title: `Commercial Quotation ${quotation.quotationNo}`,
                  documentType: 'Official Quotation',
                  fileName: `Quotation-${quotation.quotationNo}.pdf`,
                  clientName: quotation.clientName,
                  quotationNo: quotation.quotationNo,
                  revisionNo: `Rev ${activeRevision?.revisionNo ?? 0}`,
                  totalAmount: activeRevision?.grandTotal ? formatCurrency(activeRevision.grandTotal, quotation.currency) : undefined,
                  uploadedAt: activeRevision?.revisionDate || quotation.revisionDate || new Date().toISOString().split('T')[0],
                  remarks: `Client: ${quotation.clientName} | Inquiry: ${quotation.inquiryNo || 'Direct'}`,
                });
              }}
              icon={<IconDownload size={14} />}
            >
              Download PDF
            </Button> */}

            {/* Change Status Button */}
            <Button
              variant="secondary"
              size="sm"
              disabled={
                Boolean(quotation.poReceived || quotation.status === 'PO Received') ||
                (quotation.status === 'Draft' && (quotation.approvalStatus === 2 || quotation.approvalStatus === 4))
              }
              title={
                quotation.poReceived || quotation.status === 'PO Received'
                  ? "Customer PO has been recorded. This quotation is confirmed and locked at 'PO Received'. The next step is generating the Sales Order."
                  : quotation.status === 'Draft' && (quotation.approvalStatus === 2 || quotation.approvalStatus === 4)
                  ? quotation.approvalStatus === 2
                    ? 'Approval is pending — wait for internal review before sending to customer'
                    : 'Quotation was rejected — resubmit for approval before sending to customer'
                  : undefined
              }
              onClick={() => setIsStatusModalOpen(true)}
              icon={<IconRefresh size={14} />}
            >
              Change Status
            </Button>

            {(isDraftQuotation || (!Boolean(quotation.poReceived || quotation.status === 'PO Received') && (quotation.status === 'Sent' || quotation.status === 'In Negotiation'))) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/quotations/${quotation.id}/new-revision`)}
                icon={<IconEdit size={14} />}
                title={
                  isDraftQuotation
                    ? 'Edit latest Draft; saving updates the current revision.'
                    : 'Create New Revision'
                }
              >
                {isDraftQuotation ? 'Edit Draft' : 'New Revision'}
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              disabled={!activeRevisionId}
              onClick={() => setIsLetterHeaderModalOpen(true)}
              icon={<IconFileText size={14} />}
              title="Edit letter text and preview/print quotation PDF"
            >
              Print / Preview
            </Button>

            <Button
              variant="secondary"
              size="sm"
              disabled={!activeRevisionId || !letterHeaderSaved || isGeneratingPdf}
              onClick={handleGeneratePdf}
              icon={<IconFileCheck size={14} />}
              title={
                letterHeaderSaved
                  ? 'Generate and save Quotation PDF to Documents'
                  : 'Save the Letter Header first via Print / Preview before generating PDF'
              }
            >
              {isGeneratingPdf ? 'Generating...' : 'Generate PDF'}
            </Button>

            {!(
              quotation.approvalStatus !== 2 &&
              !quotation.pendingApprovalRequestId &&
              quotation.approvalStatus !== 3 &&
              quotation.approvalStatus !== 6 &&
              quotation.approvalStatus !== 4 &&
              quotation.canSubmitForApproval
            ) && (
              <Button
                variant="secondary"
                size="sm"
                disabled={quotation.status === 'Draft' && (quotation.approvalStatus === 2 || quotation.approvalStatus === 4)}
                title={
                  quotation.status === 'Draft' && (quotation.approvalStatus === 2 || quotation.approvalStatus === 4)
                    ? quotation.approvalStatus === 2
                      ? 'Approval is pending — wait for internal review before sending to customer'
                      : 'Quotation was rejected — resubmit for approval before sending to customer'
                    : undefined
                }
                onClick={() => setIsMailModalOpen(true)}
                icon={<IconSend size={14} />}
              >
                Send Mail
              </Button>
            )}

            {/* Approval Button — state depends on approvalStatus */}
            {(() => {
              const status = quotation.approvalStatus;

              // Pending (2) — hide button, amber badge already shown in header
              if (status === 2 || quotation.pendingApprovalRequestId) return null;

              // Approved (3) or Not Required (6) — hide button entirely
              if (status === 3 || status === 6) return null;

              // Rejected (4) — show Resubmit button
              if (status === 4) {
                return (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsConfirmApprovalOpen(true)}
                    disabled={isSubmittingApproval}
                    className="flex items-center gap-1.5"
                  >
                    <IconRefresh size={14} />
                    <span>Resubmit for Approval</span>
                  </Button>
                );
              }

              // Draft/Not submitted (1, null, undefined) — show Submit button
              if (quotation.canSubmitForApproval) {
                return (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => setIsConfirmApprovalOpen(true)}
                    disabled={isSubmittingApproval}
                    className="flex items-center gap-1.5"
                  >
                    <IconCheck size={14} />
                    <span>{isSubmittingApproval ? 'Submitting...' : 'Submit for Approval'}</span>
                  </Button>
                );
              }

              return null;
            })()}

            {['Sent', 'In Negotiation', 'Confirmed', 'PO Received'].includes(quotation.status) && (
              (quotation.poReceived || quotation.status === 'PO Received') ? (
                <>
                  {/* Q6: Edit PO Details button is commented out per workflow design */}
                  {/* <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsPoModalOpen(true)}
                    icon={<IconFileText size={14} />}
                  >
                    View / Edit PO Details
                  </Button> */}

                  {/* Q10: Hide Generate Sales Order if already converted; show View Sales Orders instead */}
                  {Number(quotation.orderConfirmationCount || 0) > 0 ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/sales-orders?search=${encodeURIComponent(quotation.quotationNo)}`)}
                      icon={<IconCheck size={14} />}
                      className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                    >
                      View Sales Order ({quotation.orderConfirmationCount})
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate(`/sales-orders/new?quotationId=${quotation.id}`, { state: { quotation } })}
                      className="bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                    >
                      Generate Sales Order
                    </Button>
                  )}
                </>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsPoModalOpen(true)}
                  icon={<IconFileText size={14} />}
                  className="bg-amber-600 hover:bg-amber-700 text-white border-amber-600"
                >
                  Record Customer PO
                </Button>
              )
            )}
          </div>
        }
      />

      {/* Confirmation & Customer PO Alert Banner */}
      {(quotation.poReceived || quotation.status === 'PO Received') && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-300 shadow-2xs">
          <div className="flex items-start gap-2.5">
            <IconCheck size={18} className="text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-emerald-900 dark:text-emerald-200">
                <span>Customer PO Received:</span>
                <span className="font-mono font-bold text-sm bg-emerald-600/10 text-emerald-900 dark:text-emerald-100 px-2 py-0.5 rounded border border-emerald-500/30">
                  {quotation.poDetails?.poNumber || 'Client PO on File'}
                </span>
                <span className="inline-flex items-center gap-1 text-3xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-600 text-white shadow-2xs">
                  <IconCheck size={10} />
                  Linked to Rev {quotation.currentRevision ?? latestRevisionNo} (Latest Agreed)
                </span>
              </div>
              <p className="text-2xs text-emerald-700/80 dark:text-emerald-300/80">
                Received on <strong>{formatDate(quotation.poDetails?.receivedOn || quotation.confirmedOn || '2026-10-30')}</strong>
                {quotation.poDetails?.fileName && (
                  <span> · Attached Document: <strong>{quotation.poDetails.fileName}</strong></span>
                )}
                . A Sales Order can now be generated from this quotation.
              </p>
              {selectedRevNo !== latestRevisionNo && (
                <div className="mt-1 text-3xs font-medium text-amber-800 dark:text-amber-300 flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 w-fit">
                  <span>⚠️ You are viewing historical Rev {selectedRevNo}. The Customer PO was awarded against Rev {latestRevisionNo} (Latest).</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            {quotation.poDetails?.fileName && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  triggerPdfDownload(quotation.poDetails.fileName || `Client-PO-${quotation.quotationNo}.pdf`, {
                    title: `Customer Purchase Order (${quotation.poDetails.poNumber})`,
                    documentType: quotation.poDetails.documentTypeName || 'Customer Purchase Order',
                    fileName: quotation.poDetails.fileName || `Client-PO-${quotation.quotationNo}.pdf`,
                    clientName: quotation.clientName,
                    quotationNo: quotation.quotationNo,
                    poNumber: quotation.poDetails.poNumber,
                    receivedOn: quotation.poDetails.receivedOn,
                    expectedDeliveryDate: quotation.poDetails.expectedDeliveryDate,
                    totalAmount: activeRevision?.grandTotal ? formatCurrency(activeRevision.grandTotal, quotation.currency) : undefined,
                    uploadedAt: quotation.poDetails.receivedOn,
                    remarks: quotation.poDetails.remarks || 'Customer PO Verified & Linked to Quotation',
                  });
                }}
                icon={<IconDownload size={13} />}
                className="text-xs bg-white/70 dark:bg-surface border-emerald-500/30 text-emerald-900 dark:text-emerald-200"
              >
                Download PO
              </Button>
            )}
            {/* Q6: Edit PO Details button commented out per workflow design */}
            {/* <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsPoModalOpen(true)}
              className="text-xs bg-white/70 dark:bg-surface border-emerald-500/30 text-emerald-900 dark:text-emerald-200"
            >
              Edit PO Details
            </Button> */}
            {/* Q7: Duplicate Generate Sales Order button removed; primary button is in top header */}
          </div>
        </div>
      )}

      {/* Awaiting Customer PO Callout */}
      {quotation.status === 'Confirmed' && !(quotation.poReceived || quotation.status === 'PO Received') && (
        <div className="p-3.5 bg-blue-500/10 border border-blue-500/20 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-800 dark:text-blue-300">
          <div className="flex items-center gap-2">
            <IconInfo size={16} className="text-blue-600 shrink-0" />
            <span>
              Quotation confirmed! Awaiting customer Purchase Order (PO) to record and create the Sales Order.
            </span>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => setIsPoModalOpen(true)}
            className="shrink-0 bg-blue-600 hover:bg-blue-700 border-blue-600 text-white"
          >
            Record Customer PO
          </Button>
        </div>
      )}

      {/* Revision Switching Bar & Alert */}
      {!isViewingLatestRev && (
        <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
          <IconWarning size={16} className="shrink-0 text-amber-600" />
          <span>
            You are currently viewing historical <strong>Revision {selectedRevNo}</strong> in read-only mode. Only the latest revision can be amended via a new revision.
          </span>
        </div>
      )}
      {isDraftQuotation && isViewingLatestRev && (
        <div className="p-3.5 bg-sky-500/10 border border-sky-500/20 rounded-xl text-xs text-sky-900 dark:text-sky-200">
          <strong>Draft quotation:</strong> “Edit Draft” and “Save as Draft” update the current revision. To create the next revision, mark this quotation as Sent first.
        </div>
      )}

      {/* Tabs and Revision Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-1">
        <ScrollableTabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={setActiveTab}
        />

        <div className="flex items-center gap-2 self-end sm:self-auto pb-2">
          <span className="text-2xs text-text-muted font-medium whitespace-nowrap">Viewing:</span>
          <div className="w-56">
            <SearchableSelect
              size="sm"
              options={revisionSelectOptions}
              value={String(selectedRevNo)}
              onChange={(e) => setSelectedRevNo(Number(e.target.value))}
              placeholder="Select revision..."
              searchPlaceholder="Search revision..."
            />
          </div>
        </div>
      </div>

      {/* ── TAB 1: OVERVIEW (Option A Balanced Grid + Terms After Quoted Products) ── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Top Summary Grid: Client & Contact (6 cols) + Quotation Summary (6 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Client & Contact Details */}
            <Card title="Client & Contact Details" className="lg:col-span-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DetailField label="Client Company" value={quotation.clientName} />
                <DetailField
                  label="Contact Person"
                  value={resolvedContactPerson || '—'}
                />
                <DetailField
                  label="Phone"
                  value={resolvedContactPhone || ''}
                  icon={IconPhone}
                  isPhone={Boolean(resolvedContactPhone)}
                  mono
                />
                <DetailField
                  label="Email"
                  value={resolvedContactEmail || ''}
                  icon={IconMail}
                  isEmail={Boolean(resolvedContactEmail)}
                />
                <DetailField
                  label="Billing / Shipping Address"
                  value={resolvedClientAddress || '—'}
                  className="sm:col-span-2"
                />
              </div>
            </Card>

            {/* Quotation Summary */}
            <Card title="Quotation Summary" className="lg:col-span-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <DetailField
                  label="Inquiry Ref"
                  value={quotation.inquiryNo || 'Direct / Manual'}
                  mono
                />
                <DetailField
                  label="Revision Date"
                  value={activeRevision?.revisionDate ? formatDate(activeRevision.revisionDate) : '—'}
                  mono
                />
                <DetailField
                  label="Valid Until"
                  value={quotation.validUntil ? formatDate(quotation.validUntil) : '—'}
                  mono
                />
                <DetailField
                  label="Currency"
                  value={activeRevision?.currency || quotation.currency || 'INR'}
                  mono
                />
                <DetailField
                  label="Tax Regime"
                  value={activeTaxTreatmentLabel}
                />
                <DetailField
                  label="Last Updated By"
                  value={quotation.lastUpdatedBy || '—'}
                />
                {activeRevision?.revisionReason && (
                  <DetailField
                    label="Revision Notes"
                    value={activeRevision.revisionReason}
                    className="col-span-2 sm:col-span-3 pt-2 border-t border-border/60"
                  />
                )}
              </div>
            </Card>
          </div>

          {/* Quoted Products Grid (Resizable Columns + Click-to-Toggle Description) */}
          <Card
            title={
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span>Quoted Products (Revision {activeRevision?.revisionNo || 0})</span>
                {itemsWithDescription.length > 0 && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleToggleAllDescriptions}
                    icon={allDescriptionsExpanded ? IconChevronUp : IconChevronDown}
                  >
                    {allDescriptionsExpanded ? 'Hide All Descriptions' : 'Show All Descriptions'}
                  </Button>
                )}
              </div>
            }
            subtitle="Engineered items, unit rates, other charges, and tax calculations"
            bodyClassName="p-0"
          >
            <div className="overflow-x-auto">
              <TableContainer>
                <colgroup>
                  <col style={{ width: `${productColWidths.index}px` }} />
                  <col style={{ width: `${productColWidths.product}px` }} />
                  <col style={{ width: `${productColWidths.quantity}px` }} />
                  <col style={{ width: `${productColWidths.rate}px` }} />
                  <col style={{ width: `${productColWidths.otherCharges}px` }} />
                  <col style={{ width: `${productColWidths.tax}px` }} />
                  <col style={{ width: `${productColWidths.amount}px` }} />
                </colgroup>
                <thead>
                  <tr>
                    <Th style={{ width: `${productColWidths.index}px` }} className="text-center">#</Th>
                    <Th
                      style={{ width: `${productColWidths.product}px` }}
                      isResizing={resizingProductCol === 'product'}
                      resizeHandler={(e) => handleStartProductResize(e, 'product')}
                    >
                      PRODUCT / VARIANT
                    </Th>
                    <Th
                      style={{ width: `${productColWidths.quantity}px` }}
                      isResizing={resizingProductCol === 'quantity'}
                      resizeHandler={(e) => handleStartProductResize(e, 'quantity')}
                      className="text-center"
                    >
                      QTY
                    </Th>
                    <Th
                      style={{ width: `${productColWidths.rate}px` }}
                      isResizing={resizingProductCol === 'rate'}
                      resizeHandler={(e) => handleStartProductResize(e, 'rate')}
                      className="text-right"
                    >
                      RATE ({quotation.currency})
                    </Th>
                    <Th
                      style={{ width: `${productColWidths.otherCharges}px` }}
                      isResizing={resizingProductCol === 'otherCharges'}
                      resizeHandler={(e) => handleStartProductResize(e, 'otherCharges')}
                      className="text-right"
                    >
                      OTHER CHARGES
                    </Th>
                    <Th
                      style={{ width: `${productColWidths.tax}px` }}
                      isResizing={resizingProductCol === 'tax'}
                      resizeHandler={(e) => handleStartProductResize(e, 'tax')}
                      className="text-center"
                    >
                      TAX %
                    </Th>
                    <Th
                      style={{ width: `${productColWidths.amount}px` }}
                      isResizing={resizingProductCol === 'amount'}
                      resizeHandler={(e) => handleStartProductResize(e, 'amount')}
                      className="text-right"
                    >
                      LINE AMOUNT
                    </Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {isLoadingHistoricalRev ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-text-muted">
                        <div className="flex items-center justify-center gap-2">
                          <IconRefresh className="animate-spin text-primary" size={16} />
                          <span className="text-sm font-medium">Loading Revision {selectedRevNo} line items...</span>
                        </div>
                      </td>
                    </tr>
                  ) : displayedItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-xs text-text-muted">
                        No line items found in this revision.
                      </td>
                    </tr>
                  ) : (
                    displayedItems.map((item, idx) => {
                    const discPct = Number(item.discountPercent) || 0;
                    const lineAmount =
                      (Number(item.quantity) || 0) * (Number(item.rate) || 0) * (1 - discPct / 100) +
                      (Number(item.otherCharges) || 0);
                    const lineTax = (lineAmount * (Number(item.taxPercent) || 0)) / 100;
                    const lineTotalWithTax = lineAmount + lineTax;
                    const itemKey = item.id || `row-${idx}`;
                    const hasDescription = Boolean(item.description?.trim());
                    const isDescExpanded = hasDescription && expandedDescIds.has(itemKey);

                    return (
                      <tr key={itemKey} className="hover:bg-surface/50 transition-colors">
                        <Td className="text-center font-mono text-xs text-text-muted align-top">
                          {idx + 1}
                        </Td>
                        <Td className="text-xs align-top">
                          <div className="font-bold text-heading">{item.productName}</div>
                          <div className="font-mono text-2xs text-primary font-medium">
                            {item.itemCode || 'ITM'} · {item.isCustomSize && item.customSize ? `Custom: ${item.customSize}` : item.variantName}
                            {item.hsnCode ? ` · HSN: ${item.hsnCode}` : ''}
                          </div>
                          {item.accessoryName && item.accessoryRate !== null && item.accessoryRate !== undefined && (
                            <div className="text-3xs text-text-muted mt-0.5">
                              Accessory: <span className="font-medium text-heading">{item.accessoryName}</span> ({formatCurrency(item.accessoryRate, quotation.currency)}/ea, shown separately, not in total)
                            </div>
                          )}
                          {item.technicalDetails && (
                            <div className="text-3xs text-text-muted truncate max-w-sm" title={item.technicalDetails}>
                              {item.technicalDetails}
                            </div>
                          )}
                          {Array.isArray(item.options) && item.options.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {item.options.map((opt, oIdx) => {
                                const optText = typeof opt === 'object' && opt !== null
                                  ? (opt.optionName || opt.name || opt.label || '')
                                  : String(opt || '');
                                if (!optText) return null;
                                return (
                                  <span
                                    key={oIdx}
                                    className="inline-flex items-center px-1.5 py-0.2 rounded text-3xs font-medium bg-surface text-text-muted border border-border"
                                  >
                                    {optText.replace(' (Standard)', '')}
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          {hasDescription && (
                            <div className="mt-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleDescription(itemKey)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-3xs font-semibold text-primary bg-primary/8 hover:bg-primary/15 border border-primary/20 transition-colors cursor-pointer"
                              >
                                <IconFileText size={11} />
                                <span>{isDescExpanded ? 'Hide Description' : 'Description'}</span>
                                {isDescExpanded ? <IconChevronUp size={11} /> : <IconChevronDown size={11} />}
                              </button>

                              {isDescExpanded && (
                                <div className="mt-1.5 p-2.5 rounded-lg border border-border bg-surface/60 text-2xs text-heading whitespace-pre-line leading-relaxed max-w-xl">
                                  {item.description}
                                </div>
                              )}
                            </div>
                          )}
                        </Td>
                        <Td className="text-center font-mono font-bold text-xs text-heading align-top">
                          {item.quantity}
                        </Td>
                        <Td className="text-right font-mono text-xs text-heading align-top">
                          <div>{formatCurrency(item.rate, quotation.currency)}</div>
                          {discPct > 0 && (
                            <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-3xs font-medium bg-amber-500/10 text-amber-700 dark:text-amber-400">
                              -{discPct}% disc
                            </span>
                          )}
                        </Td>
                        <Td className="text-right font-mono text-xs text-text-muted align-top">
                          {Number(item.otherCharges) > 0
                            ? formatCurrency(item.otherCharges, quotation.currency)
                            : '—'}
                        </Td>
                        <Td className="text-center font-mono text-xs text-text-muted align-top">
                          {item.taxPercent}%
                        </Td>
                        <Td className="text-right font-mono text-xs text-heading align-top">
                          <div className="font-bold text-heading">
                            {formatCurrency(lineTotalWithTax, quotation.currency)}
                          </div>
                          {lineTax > 0 && (
                            <div className="text-3xs text-text-muted font-normal font-sans">
                              Excl: {formatCurrency(lineAmount, quotation.currency)}
                            </div>
                          )}
                        </Td>
                      </tr>
                    );
                  })
                )}
                </tbody>
              </TableContainer>
            </div>

            {/* Totals & Tax Breakdown Summary (Utilizes Full Footer Width) */}
            <div className="p-4 sm:p-5 bg-surface/30 border-t border-border flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-2xs font-bold text-text-muted uppercase tracking-wider">
                    Applicable Taxes:
                  </span>
                  {activeTotalsBreakdown.taxesBreakdown && activeTotalsBreakdown.taxesBreakdown.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {activeTotalsBreakdown.taxesBreakdown.map((tx, idx) => (
                        <Badge key={tx.id || idx} variant="neutral" size="sm">
                          {tx.name} ({tx.percent}%)
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <Badge variant="neutral" size="sm">
                      {activeTaxTreatmentLabel || 'None / Exempt'}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 text-2xs text-text-muted">
                  <span>
                    <strong className="font-mono text-heading">{(activeRevision?.items || []).length}</strong> {(activeRevision?.items || []).length === 1 ? 'Product' : 'Products'}
                  </span>
                  <span>•</span>
                  <span>
                    <strong className="font-mono text-heading">{totalItemQuantity}</strong> {totalItemQuantity === 1 ? 'Unit total' : 'Units total'}
                  </span>
                </div>
              </div>

              <div className="w-full md:w-80 space-y-2 text-xs">
                <div className="flex justify-between text-text-muted">
                  <span>Taxable Subtotal:</span>
                  <span className="font-mono font-semibold text-heading">
                    {formatCurrency(activeTotalsBreakdown.subtotal || activeRevision?.subtotal || 0, quotation.currency)}
                  </span>
                </div>

                {Number(activeTotalsBreakdown.packingCharges) > 0 && (
                  <div className="flex justify-between text-text-muted">
                    <span>Packing Charges:</span>
                    <span className="font-mono font-semibold text-heading">
                      {formatCurrency(activeTotalsBreakdown.packingCharges, quotation.currency)}
                    </span>
                  </div>
                )}

                {Number(activeTotalsBreakdown.freightCharges) > 0 && (
                  <div className="flex justify-between text-text-muted">
                    <span>
                      Freight Charges
                      {activeTotalsBreakdown.freightText ? ` (${activeTotalsBreakdown.freightText})` : ''}:
                    </span>
                    <span className="font-mono font-semibold text-heading">
                      {formatCurrency(activeTotalsBreakdown.freightCharges, quotation.currency)}
                    </span>
                  </div>
                )}

                {Number(activeTotalsBreakdown.otherCharges || activeRevision?.otherCharges) > 0 && (
                  <div className="flex justify-between text-text-muted">
                    <span>
                      Other Charges
                      {activeTotalsBreakdown.otherChargesDescription ? ` (${activeTotalsBreakdown.otherChargesDescription})` : ''}:
                    </span>
                    <span className="font-mono font-semibold text-heading">
                      {formatCurrency(activeTotalsBreakdown.otherCharges || activeRevision?.otherCharges, quotation.currency)}
                    </span>
                  </div>
                )}

                {Number(activeTotalsBreakdown.lineTaxAmount) > 0 && !activeTotalsBreakdown.isLineTaxesBreakdown && (
                  <div className="flex justify-between text-text-muted text-2xs py-1 px-2.5 bg-surface/50 rounded border border-border/50">
                    <span>Product Line Taxes:</span>
                    <span className="font-mono font-medium text-heading">
                      {formatCurrency(activeTotalsBreakdown.lineTaxAmount, quotation.currency)}
                    </span>
                  </div>
                )}

                {activeTotalsBreakdown.taxesBreakdown && activeTotalsBreakdown.taxesBreakdown.length > 0 && (
                  <div className="space-y-1.5 py-1.5 px-2.5 bg-surface/60 rounded-lg border border-border/60">
                    {activeTotalsBreakdown.taxesBreakdown.map((tx, idx) => (
                      <div key={tx.id || idx} className="flex justify-between items-center text-text-muted text-2xs">
                        <span>{tx.name} ({tx.percent}%):</span>
                        <span className="font-mono font-medium text-heading">
                          {formatCurrency(tx.amount, quotation.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-between text-text-muted pt-1">
                  <span>Total Tax:</span>
                  <span className="font-mono font-semibold text-heading">
                    {formatCurrency(activeTotalsBreakdown.taxAmount ?? activeRevision?.taxAmount ?? activeTotalsBreakdown.totalTax ?? 0, quotation.currency)}
                  </span>
                </div>
                <div className="pt-2 border-t border-border flex justify-between font-bold text-sm text-heading">
                  <span>Grand Total:</span>
                  <span className="font-mono text-primary text-base sm:text-lg">
                    {formatCurrency(activeTotalsBreakdown.grandTotal ?? activeRevision?.grandTotal ?? 0, quotation.currency)}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Commercial Terms & Condition (Shown AFTER Quoted Products) */}
          <Card
            title="Commercial Terms & Condition"
            subtitle="Agreed payment milestones, delivery schedule, and contractual clauses"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    label: 'Payment Terms',
                    raw:
                      (Array.isArray(activeRevision?.paymentTermNames) && activeRevision.paymentTermNames.length > 0
                        ? activeRevision.paymentTermNames
                        : null) ||
                      activeRevision?.paymentTerms ||
                      (Array.isArray(quotation.paymentTermNames) && quotation.paymentTermNames.length > 0
                        ? quotation.paymentTermNames
                        : null) ||
                      quotation.paymentTerms ||
                      quotation.paymentTermName ||
                      activeRevision?.paymentTermName ||
                      (() => {
                        const ids = activeRevision?.paymentTermIds?.length
                          ? activeRevision.paymentTermIds
                          : quotation.paymentTermIds;
                        if (!Array.isArray(ids) || ids.length === 0) return null;
                        return ids
                          .map((tid) => {
                            const found = masterPaymentTerms.find(
                              (t) => String(t.id ?? t.paymentTermId) === String(tid)
                            );
                            if (!found) return null;
                            const code = found.termCode?.trim();
                            const name = found.termName?.trim();
                            return code && name ? `${code} — ${name}` : (name || code || null);
                          })
                          .filter(Boolean);
                      })(),
                  },
                  {
                    label: 'Delivery Terms',
                    raw:
                      activeRevision?.deliveryTerms ||
                      (Array.isArray(activeRevision?.deliveryTermNames) && activeRevision.deliveryTermNames.length > 0
                        ? activeRevision.deliveryTermNames
                        : null) ||
                      quotation.deliveryTerms ||
                      (Array.isArray(quotation.deliveryTermNames) && quotation.deliveryTermNames.length > 0
                        ? quotation.deliveryTermNames
                        : null) ||
                      (() => {
                        const ids = activeRevision?.deliveryTermIds?.length
                          ? activeRevision.deliveryTermIds
                          : quotation.deliveryTermIds;
                        if (!Array.isArray(ids) || ids.length === 0) return null;
                        return ids
                          .map((tid) => {
                            const found = masterDeliveryTerms.find(
                              (t) => String(t.id ?? t.deliveryTermId) === String(tid)
                            );
                            if (!found) return null;
                            const code = found.termCode?.trim();
                            const name = found.termName?.trim();
                            return code && name ? `${code} — ${name}` : (name || code || null);
                          })
                          .filter(Boolean);
                      })(),
                  },
                ].map((section) => {
                  const raw = section.raw;
                  const isHtml = isHtmlMarkup(raw);
                  let items = [];
                  if (!isHtml && raw) {
                    if (Array.isArray(raw)) {
                      items = raw.filter((i) => !isHtmlMarkup(i));
                    } else if (typeof raw === 'string' && raw.trim()) {
                      const trimmed = raw.trim();
                      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
                        try {
                          const p = JSON.parse(trimmed);
                          if (Array.isArray(p)) items = p.filter((i) => !isHtmlMarkup(i));
                        } catch {
                          // ignore
                        }
                      }
                      if (items.length === 0) {
                        items = trimmed.includes(',')
                          ? trimmed.split(',').map((s) => s.trim()).filter((s) => s && !isHtmlMarkup(s))
                          : [trimmed];
                      }
                    }
                  }

                  return (
                    <div
                      key={section.label}
                      className="bg-surface/40 border border-border/60 rounded-lg p-3.5"
                    >
                      <DetailField label={section.label}>
                        {isHtml ? (
                          <FormattedHtmlBlock content={raw} className="mt-1.5" />
                        ) : items.length === 0 ? (
                          <p className="text-xs text-text-muted italic mt-1.5">—</p>
                        ) : (
                          <ul className="space-y-1.5 mt-1.5">
                            {items.map((term, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-2 text-xs text-heading leading-relaxed"
                              >
                                <IconCheck
                                  size={13}
                                  className="text-primary shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{typeof term === 'object' ? (term.name || term.termName || term.description || term.termCode || JSON.stringify(term)) : term}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </DetailField>
                    </div>
                  );
                })}
              </div>

              {quotation.termsAndConditions && (
                <div className="pt-3 border-t border-border">
                  <DetailField label="Terms & Conditions Clauses">
                    <div className="text-xs text-heading leading-relaxed whitespace-pre-line bg-surface/40 p-3.5 rounded-lg border border-border/60 mt-1">
                      {quotation.termsAndConditions}
                    </div>
                  </DetailField>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* ── TAB 2: REVISIONS ── */}
      {activeTab === 'revisions' && (
        <Card title="Revision History" subtitle="Audit trail of quotation modifications" padding="none">
          <DataTable
            table={revisionsTable}
            columns={revisionColumns}
            showPagination={(quotation?.revisions?.length || 0) > 10}
            entityName="revisions"
            emptyTitle="No revision history"
            emptyDescription="Quotation revisions and modification history will appear here."
          />
        </Card>
      )}

      {/* ── TAB 3: NEGOTIATION ── */}
      {activeTab === 'negotiation' && (
        <Card
          title="Negotiation Log"
          subtitle="Log commercial meetings, client counter-offers, and agreed pricing adjustments."
          actions={
            !quotation.poReceived && quotation.status !== 'Confirmed' && quotation.status !== 'PO Received' ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsNegModalOpen(true)}
                icon={<IconAdd size={14} />}
              >
                Add Stage
              </Button>
            ) : null
          }
          padding="none"
        >
          {displayNegotiations.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-xs text-text-muted">No negotiation stages recorded yet.</p>
              {!quotation.poReceived && quotation.status !== 'Confirmed' && quotation.status !== 'PO Received' && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-3"
                  onClick={() => setIsNegModalOpen(true)}
                >
                  Record First Stage
                </Button>
              )}
            </div>
          ) : (
            <div className="p-4">
              <div className="max-h-[500px] overflow-y-auto pr-2 space-y-3 relative before:absolute before:inset-0 before:left-5 before:w-0.5 before:bg-border before:z-0 scrollbar-thin">
                {displayNegotiations.map((stg, idx) => {
                  const stageNum = stg.stageNo ?? stg.stageId ?? (idx + 1);
                  const handledBy = stg.handledByName || stg.handledBy || 'Sales Exec';
                  const clientContact = stg.contactName || stg.clientContact || 'Client Contact';
                  const ourOffer = stg.ourOfferAmount ?? stg.ourOffer;
                  const clientCounter = stg.clientCounterAmount ?? stg.clientCounter;
                  const dateDisplay = (stg.negotiationOn || stg.createdOn || stg.dateTime || '').replace('T', ' ');

                  return (
                    <div
                      key={stg.id || stg.stageId || stageNum}
                      className="relative z-10 pl-10 group"
                    >
                      <div className="absolute left-3.5 top-5 w-3.5 h-3.5 rounded-full bg-primary border-2 border-card" />
                      <div className="bg-surface/40 dark:bg-card-dark p-4 rounded-xl border border-border shadow-2xs space-y-2">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-heading">
                              Stage {stageNum} · {stg.mode || 'Call'}
                            </span>
                            <Badge variant="neutral" size="sm">
                              Rev {stg.revisionNo ?? 0}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-2xs text-text-muted">
                              {dateDisplay}
                            </span>
                            {!quotation.poReceived && quotation.status !== 'Confirmed' && quotation.status !== 'PO Received' && (
                              <div className="flex items-center gap-1 ml-2">
                                <button
                                  type="button"
                                  title="Edit Stage"
                                  onClick={() => {
                                    setEditingStage(stg);
                                    setIsEditNegModalOpen(true);
                                  }}
                                  className="p-1 text-text-muted hover:text-primary hover:bg-surface rounded transition-colors cursor-pointer"
                                >
                                  <IconEdit size={13} />
                                </button>
                                <button
                                  type="button"
                                  title="Delete Stage"
                                  onClick={() => {
                                    setDeletingStage(stg);
                                    setIsDeleteNegModalOpen(true);
                                  }}
                                  className="p-1 text-text-muted hover:text-danger hover:bg-danger/10 rounded transition-colors cursor-pointer"
                                >
                                  <IconDelete size={13} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="text-2xs text-text-muted">
                          {handledBy} with <strong>{clientContact}</strong>
                        </div>

                        <p className="text-xs text-heading mt-1">{stg.discussion || stg.notes || ''}</p>

                        {(ourOffer !== null && ourOffer !== undefined || clientCounter !== null && clientCounter !== undefined) && (
                          <div className="pt-2 border-t border-border flex items-center gap-4 text-xs">
                            {ourOffer !== null && ourOffer !== undefined && (
                              <span>
                                Our Offer:{' '}
                                <strong className="font-mono text-heading">
                                  {formatCurrency(ourOffer, quotation.currency)}
                                </strong>
                              </span>
                            )}
                            {clientCounter !== null && clientCounter !== undefined && (
                              <span>
                                Client Counter:{' '}
                                <strong className="font-mono text-primary font-bold">
                                  {formatCurrency(clientCounter, quotation.currency)}
                                </strong>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* ── TAB 4: DOCUMENTS ── */}
      {activeTab === 'documents' && (
        <Card
          title="Documents"
          subtitle="Signed quotations, client Purchase Orders, and technical specifications."
          actions={
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsDocModalOpen(true)}
              icon={<IconUpload size={14} />}
            >
              Upload Document
            </Button>
          }
          padding="none"
        >
          <DataTable
            table={documentsTable}
            columns={documentColumns}
            showPagination={displayDocuments.length > 10}
            entityName="documents"
            emptyTitle="No documents uploaded yet"
            emptyDescription="Signed quotations, client Purchase Orders, and technical specifications will appear here."
          />
        </Card>
      )}

      {/* ── TAB 5: MAIL LOG ── */}
      {activeTab === 'mail' && (
        <Card
          title="Email Dispatch Log"
          subtitle="Record of quotation emails sent directly to the client."
          actions={
            !(
              quotation.approvalStatus !== 2 &&
              !quotation.pendingApprovalRequestId &&
              quotation.approvalStatus !== 3 &&
              quotation.approvalStatus !== 6 &&
              quotation.approvalStatus !== 4 &&
              quotation.canSubmitForApproval
            ) ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsMailModalOpen(true)}
                icon={<IconSend size={14} />}
              >
                Send Mail
              </Button>
            ) : null
          }
          padding="none"
        >
          <DataTable
            table={mailLogsTable}
            columns={mailLogColumns}
            showPagination={displayMailLogs.length > 10}
            entityName="email logs"
            emptyTitle="No email history recorded"
            emptyDescription="Record of quotation emails sent directly to the client will appear here."
          />
        </Card>
      )}

      {/* MODALS */}
      <ChangeStatusModal
        isOpen={isStatusModalOpen}
        onClose={() => {
          setIsStatusModalOpen(false);
          if (id && fetchQuotationDetail) {
            fetchQuotationDetail(id).then((detail) => {
              if (detail) setQuotationDetail(detail);
            });
          }
        }}
        quotation={quotation}
        approvalStatus={quotation?.approvalStatus}
        quotationStatus={quotation?.status}
      />

      <RecordPOModal
        isOpen={isPoModalOpen}
        onClose={(saved, updatedQuote) => {
          setIsPoModalOpen(false);
          if (saved) {
            if (updatedQuote) {
              setQuotationDetail((prev) => ({
                ...(prev || {}),
                ...updatedQuote,
                poReceived: true,
                status: 'PO Received',
              }));
            }
            if (id && fetchQuotationDetail) {
              fetchQuotationDetail(id).then((fresh) => {
                if (fresh) setQuotationDetail(fresh);
              });
            }
          }
        }}
        onSuccess={(fresh) => {
          if (fresh) {
            setQuotationDetail((prev) => ({
              ...(prev || {}),
              ...fresh,
              poReceived: true,
              status: 'PO Received',
            }));
          }
        }}
        quotation={quotation}
      />

      <AddNegotiationModal
        isOpen={isNegModalOpen}
        onClose={() => setIsNegModalOpen(false)}
        onSuccess={handleRefreshDetail}
        quotation={enhancedQuotation || quotation}
      />

      <EditNegotiationModal
        isOpen={isEditNegModalOpen}
        onClose={() => {
          setIsEditNegModalOpen(false);
          setEditingStage(null);
        }}
        onSuccess={handleRefreshDetail}
        stage={editingStage}
        quotation={enhancedQuotation || quotation}
      />

      <ConfirmModal
        isOpen={isDeleteNegModalOpen}
        onClose={() => {
          setIsDeleteNegModalOpen(false);
          setDeletingStage(null);
        }}
        onConfirm={async () => {
          if (deletingStage && quotation) {
            await deleteNegotiationStage(quotation.id, deletingStage.id || deletingStage.stageId);
            await handleRefreshDetail();
          }
          setIsDeleteNegModalOpen(false);
          setDeletingStage(null);
        }}
        title="Delete Negotiation Stage"
        message={`Are you sure you want to delete Stage ${deletingStage?.stageNo ?? deletingStage?.stageId ?? ''}? This action cannot be undone.`}
        confirmText="Delete Stage"
        confirmVariant="danger"
      />

      <UploadDocumentModal
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
        onSuccess={handleRefreshDetail}
        quotation={quotation}
      />

      <SendQuotationMailModal
        isOpen={isMailModalOpen}
        onClose={() => setIsMailModalOpen(false)}
        onSuccess={handleRefreshDetail}
        quotation={enhancedQuotation || quotation}
      />

      <MailLogViewModal
        isOpen={Boolean(viewingMailLog)}
        onClose={() => setViewingMailLog(null)}
        log={viewingMailLog}
        showRevision
      />

      <LetterHeaderModal
        isOpen={isLetterHeaderModalOpen}
        onClose={() => setIsLetterHeaderModalOpen(false)}
        revisionId={activeRevisionId}
        revisionNo={activeRevision?.revisionNo ?? selectedRevNo}
        quotationNo={quotation?.quotationNo}
        onSaved={(saved) => setLetterHeaderSaved(Boolean(saved?.isSaved ?? true))}
      />

      <ConfirmModal
        isOpen={isConfirmApprovalOpen}
        onClose={() => setIsConfirmApprovalOpen(false)}
        onConfirm={async () => {
          setIsConfirmApprovalOpen(false);
          await handleApprove();
        }}
        title={quotation?.approvalStatus === 4 ? 'Resubmit Quotation for Approval?' : 'Submit Quotation for Approval?'}
        message={`Are you sure you want to ${quotation?.approvalStatus === 4 ? 'resubmit' : 'submit'} quotation "${quotation?.quotationNo}" for managerial approval? Once submitted, the quotation will be placed in the approval queue.`}
        confirmText={quotation?.approvalStatus === 4 ? 'Resubmit' : 'Submit'}
        confirmVariant="primary"
      />
    </div>
  );
}
