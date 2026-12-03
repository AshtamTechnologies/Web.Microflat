/**
 * useInquiries.js — Core state management and API operations for the Inquiry Module.
 * Integrates with the live inquiry API or the explicitly configured mock service.
 */

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { inquiryService, isMockApi } from '../../services';
import {
  inquiryListItemFromApi,
  inquiryDetailFromApi,
} from '../../models/inquiries/inquiryModel';

function resolveUserName(userId, usersList = []) {
  if (!userId) return 'Unassigned';
  const found = (usersList || []).find((u) => String(u.id || u.userId) === String(userId));
  return found ? `${found.firstName || ''} ${found.lastName || ''}`.trim() || found.userName || 'Unassigned' : 'Unassigned';
}

export function useInquiries(usersList = []) {
  const [inquiries, setInquiries] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [assignedToFilter, setAssignedToFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(!isMockApi);
  const [error, setError] = useState(null);

  // Kanban-specific state (100 records per request + Load More append)
  const [kanbanInquiries, setKanbanInquiries] = useState([]);
  const [kanbanPageNumber, setKanbanPageNumber] = useState(1);
  const [kanbanTotalCount, setKanbanTotalCount] = useState(0);
  const [kanbanTotalPages, setKanbanTotalPages] = useState(1);
  const [isKanbanLoading, setIsKanbanLoading] = useState(false);
  const [isKanbanLoadingMore, setIsKanbanLoadingMore] = useState(false);

  // Lookups: Sources, Priority Levels, Document Types, and Statuses
  const [sources, setSources] = useState([]);
  const [priorityLevels, setPriorityLevels] = useState([]);
  const [documentTypes, setDocumentTypes] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [defaultPriorityLevelId, setDefaultPriorityLevelId] = useState(null);

  /* ── 300ms Search Debounce ── */
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  /* ── Load Reference Lookups (Sources, Priority Levels, Document Types, Statuses) ── */
  useEffect(() => {
    let isMounted = true;
    async function loadLookups() {
      try {
        const lookups = await inquiryService.getInquiryLookups();
        if (isMounted && lookups) {
          const sourcesList = Array.isArray(lookups.sources)
            ? lookups.sources
            : Array.isArray(lookups.inquirySources)
            ? lookups.inquirySources
            : [];
          const prioritiesList = Array.isArray(lookups.priorityLevels)
            ? lookups.priorityLevels
            : Array.isArray(lookups.priorities)
            ? lookups.priorities
            : [];
          const docTypesList = Array.isArray(lookups.documentTypes)
            ? lookups.documentTypes
            : [];
          const statusesList = Array.isArray(lookups.statuses)
            ? lookups.statuses
            : [];
          setSources(sourcesList);
          setPriorityLevels(prioritiesList);
          setDocumentTypes(docTypesList);
          setStatuses(statusesList);
          setDefaultPriorityLevelId(lookups.defaultPriorityLevelId ?? null);
        }
      } catch (err) {
        console.error('Failed to load inquiry lookups:', err);
        toast.error(err?.message || 'Failed to load inquiry lookups.');
      }
    }
    loadLookups();
    return () => {
      isMounted = false;
    };
  }, []);

  /* ── Shared filter query builder for List & Kanban ── */
  const buildFilterQuery = useCallback(() => {
    const params = {
      search: debouncedSearch.trim() || undefined,
      status: statusFilter !== 'ALL' ? statusFilter : undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    };

    if (priorityFilter !== 'ALL') {
      const pLevel = priorityLevels.find(
        (p) => String(p.id) === String(priorityFilter) || p.priorityName?.toLowerCase() === priorityFilter.toLowerCase()
      );
      if (pLevel) {
        params.priorityLevelId = pLevel.id;
      }
    }

    if (regionFilter !== 'ALL') {
      params.regionId = regionFilter;
    }

    if (assignedToFilter !== 'ALL') {
      params.assignedToUserId = assignedToFilter;
    }

    return params;
  }, [
    debouncedSearch,
    statusFilter,
    priorityFilter,
    regionFilter,
    assignedToFilter,
    fromDate,
    toDate,
    priorityLevels,
  ]);

  /* ── Fetch Inquiries from Service ── */
  const fetchInquiries = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        ...buildFilterQuery(),
        pageNumber,
        pageSize,
      };

      const res = await inquiryService.listInquiries(params);
      if (res && Array.isArray(res.items)) {
        setInquiries(res.items);
        setTotalCount(res.totalCount ?? res.items.length);
        setTotalPages(res.totalPages ?? Math.max(1, Math.ceil((res.totalCount ?? res.items.length) / pageSize)));
      } else if (Array.isArray(res)) {
        setInquiries(res);
        setTotalCount(res.length);
        setTotalPages(1);
      } else {
        setInquiries([]);
        setTotalCount(0);
        setTotalPages(1);
      }
    } catch (err) {
      console.error('inquiryService.listInquiries failed:', err);
      setInquiries([]);
      setTotalCount(0);
      setTotalPages(1);
      setError(err?.message || 'Failed to fetch inquiries');
    } finally {
      setIsLoading(false);
    }
  }, [buildFilterQuery, pageNumber, pageSize]);

  /* ── Fetch Kanban Inquiries (100 per page, supports Load More append) ── */
  const fetchKanbanInquiries = useCallback(
    async (targetPage = 1, { append = false } = {}) => {
      if (append) {
        setIsKanbanLoadingMore(true);
      } else {
        setIsKanbanLoading(true);
      }
      try {
        const res = await inquiryService.listInquiries({
          ...buildFilterQuery(),
          pageNumber: targetPage,
          pageSize: 100,
        });

        const incomingItems = Array.isArray(res?.items)
          ? res.items
          : Array.isArray(res)
            ? res
            : [];
        const resolvedTotal = res?.totalCount ?? incomingItems.length;
        const resolvedPages = res?.totalPages ?? Math.max(1, Math.ceil(resolvedTotal / 100));

        setKanbanPageNumber(targetPage);
        setKanbanTotalCount(resolvedTotal);
        setKanbanTotalPages(resolvedPages);

        if (append) {
          setKanbanInquiries((prev) => {
            const seen = new Set(prev.map((it) => String(it.id || it.InquiryId)));
            const uniqueNew = incomingItems.filter((it) => !seen.has(String(it.id || it.InquiryId)));
            return [...prev, ...uniqueNew];
          });
        } else {
          setKanbanInquiries(incomingItems);
        }
      } catch (err) {
        console.error('Failed to fetch kanban inquiries:', err);
        if (!append) {
          setKanbanInquiries([]);
          setKanbanTotalCount(0);
          setKanbanTotalPages(1);
        }
        toast.error(err?.message || 'Failed to load Kanban inquiries.');
      } finally {
        if (append) {
          setIsKanbanLoadingMore(false);
        } else {
          setIsKanbanLoading(false);
        }
      }
    },
    [buildFilterQuery]
  );

  const loadMoreKanban = useCallback(async () => {
    if (isKanbanLoading || isKanbanLoadingMore) return;
    if (kanbanPageNumber >= kanbanTotalPages) return;
    await fetchKanbanInquiries(kanbanPageNumber + 1, { append: true });
  }, [isKanbanLoading, isKanbanLoadingMore, kanbanPageNumber, kanbanTotalPages, fetchKanbanInquiries]);

  /* Trigger fetch when query parameters change */
  useEffect(() => {
    fetchInquiries();
  }, [fetchInquiries]);

  /* Reset to page 1 when filters or search change */
  useEffect(() => {
    setPageNumber(1);
  }, [debouncedSearch, statusFilter, priorityFilter, regionFilter, assignedToFilter, fromDate, toDate]);

  /* ── Filtered inquiries list (client-side fallback / local filtering) ── */
  const filteredInquiries = useMemo(() => {
    // If backend already filtered, return inquiries directly; else apply client filter
    const q = debouncedSearch.trim().toLowerCase();

    return inquiries.filter((inq) => {
      if (q) {
        const matchesQuery =
          inq.InquiryNo?.toLowerCase().includes(q) ||
          inq.inquiryNo?.toLowerCase().includes(q) ||
          inq.CustomerName?.toLowerCase().includes(q) ||
          inq.companyName?.toLowerCase().includes(q) ||
          inq.ContactPerson?.toLowerCase().includes(q) ||
          inq.contactPersonName?.toLowerCase().includes(q) ||
          inq.Subject?.toLowerCase().includes(q) ||
          inq.Email?.toLowerCase().includes(q) ||
          inq.email?.toLowerCase().includes(q) ||
          inq.Phone?.includes(q) ||
          inq.mobileNo?.includes(q);
        if (!matchesQuery) return false;
      }

      if (statusFilter !== 'ALL') {
        const inqStatus = inq.StatusId || inq.status;
        if (inqStatus !== statusFilter) return false;
      }

      if (priorityFilter !== 'ALL') {
        const inqPriority = inq.Priority || inq.priorityName;
        if (inqPriority !== priorityFilter && String(inq.priorityLevelId) !== String(priorityFilter)) {
          return false;
        }
      }

      return true;
    });
  }, [inquiries, debouncedSearch, statusFilter, priorityFilter]);

  /* ── Reset Filters ── */
  const resetFilters = useCallback(() => {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setRegionFilter('ALL');
    setAssignedToFilter('ALL');
    setFromDate('');
    setToDate('');
    setPageNumber(1);
  }, []);

  /* ── Get single inquiry by ID (from memory or cached) ── */
  const getInquiryById = useCallback(
    (id) => {
      if (!id) return null;
      return inquiries.find(
        (inq) =>
          String(inq.id) === String(id) ||
          String(inq.InquiryId) === String(id) ||
          inq.InquiryNo === id ||
          inq.inquiryNo === id
      );
    },
    [inquiries]
  );

  /* ── Fetch full detail of an inquiry by ID from API ── */
  const fetchInquiryById = useCallback(async (id) => {
    if (!id) return null;
    return inquiryService.getInquiryById(id);
  }, []);

  /* ── Get next inquiry number from the API ── */
  const getNextInquiryNo = useCallback(async (inquiryDate) => {
    const result = await inquiryService.getNextInquiryNumber(inquiryDate);
    if (!result?.documentNumber) {
      throw new Error('The inquiry number preview was not returned by the API.');
    }
    return result.documentNumber;
  }, []);

  /* ── Create Inquiry ── */
  const addInquiry = useCallback(
    async (formData) => {
      try {
        const created = await inquiryService.createInquiry(formData);
        toast.success(`Inquiry ${created.inquiryNo || created.InquiryNo || ''} created successfully.`);
        // Refresh list
        await fetchInquiries();
        return { ok: true, inquiry: created };
      } catch (err) {
        console.error('Failed to create inquiry:', err);
        const errMsg = err?.message || 'Failed to create inquiry.';
        toast.error(errMsg);
        return { ok: false, error: errMsg };
      }
    },
    [fetchInquiries]
  );

  /* ── Update Inquiry ── */
  const updateInquiry = useCallback(
    async (id, formData) => {
      try {
        const updated = await inquiryService.updateInquiry(id, formData);
        toast.success('Inquiry updated successfully.');
        await fetchInquiries();
        return { ok: true, inquiry: updated };
      } catch (err) {
        console.error('Failed to update inquiry:', err);
        const errMsg = err?.message || 'Failed to update inquiry.';
        toast.error(errMsg);
        return { ok: false, error: errMsg };
      }
    },
    [fetchInquiries]
  );

  /* ── Reassign Inquiry ── */
  const reassignInquiry = useCallback(
    async (id, newUserId, remarks = '') => {
      const newUserName = resolveUserName(newUserId, usersList);
      try {
        await inquiryService.assignInquiry(id, {
          assignedToUserId: newUserId,
          comment: remarks?.trim() || null,
        });
        toast.success(`Inquiry assigned to ${newUserName}`);
        setKanbanInquiries((prev) =>
          prev.map((item) =>
            String(item.id || item.InquiryId) === String(id)
              ? { ...item, AssignedTo: newUserId, assignedToUserId: newUserId, assignedToUserName: newUserName }
              : item
          )
        );
        await fetchInquiries();
        return { ok: true };
      } catch (err) {
        console.error('Failed to assign inquiry:', err);
        const errMsg = err?.message || 'Failed to assign inquiry.';
        toast.error(errMsg);
        return { ok: false, error: errMsg };
      }
    },
    [fetchInquiries, usersList]
  );

  /* ── Change Inquiry Status ── */
  const changeInquiryStatus = useCallback(
    async (id, newStatusId, remarks = '', targetItemId = null, position = 'top') => {
      try {
        await inquiryService.changeInquiryStatus(id, {
          status: newStatusId,
          comment: remarks?.trim() || null,
        });
        toast.success(`Inquiry status updated to ${newStatusId}`);
        setKanbanInquiries((prev) =>
          prev.map((item) =>
            String(item.id || item.InquiryId) === String(id)
              ? { ...item, status: newStatusId, StatusId: newStatusId }
              : item
          )
        );
        await fetchInquiries();
        return { ok: true };
      } catch (err) {
        console.error('Failed to change inquiry status:', err);
        const errMsg = err?.message || 'Failed to change inquiry status.';
        toast.error(errMsg);
        return { ok: false, error: errMsg };
      }
    },
    [fetchInquiries]
  );

  /* ── Add Comment / Note to Inquiry ── */
  const addInquiryComment = useCallback(
    async (id, commentText) => {
      if (!commentText?.trim()) return { ok: false };
      try {
        const activities = await inquiryService.addInquiryComment(id, commentText);
        toast.success('Comment added successfully.');
        return { ok: true, activities };
      } catch (err) {
        console.error('Failed to add inquiry comment:', err);
        const errMsg = err?.message || 'Failed to add inquiry comment.';
        toast.error(errMsg);
        return { ok: false, error: errMsg };
      }
    },
    []
  );

  /* ── Delete / Deactivate Inquiry ── */
  const deleteInquiry = useCallback(
    async (id) => {
      try {
        await inquiryService.toggleInquiryActive(id, false);
        toast.success('Inquiry deactivated successfully.');
        setKanbanInquiries((prev) => prev.filter((item) => String(item.id || item.InquiryId) !== String(id)));
        setKanbanTotalCount((prev) => Math.max(0, prev - 1));
        await fetchInquiries();
      } catch (err) {
        console.error('Failed to deactivate inquiry:', err);
        toast.error(err?.message || 'Failed to deactivate inquiry.');
        return { ok: false, error: err?.message || 'Failed to deactivate inquiry.' };
      }
    },
    [fetchInquiries]
  );

  return {
    inquiries: filteredInquiries,
    allInquiries: inquiries,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    priorityFilter,
    setPriorityFilter,
    regionFilter,
    setRegionFilter,
    assignedToFilter,
    setAssignedToFilter,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    pageNumber,
    setPageNumber,
    pageSize,
    setPageSize,
    totalCount,
    totalPages,
    kanbanInquiries,
    kanbanPageNumber,
    kanbanTotalCount,
    kanbanTotalPages,
    isKanbanLoading,
    isKanbanLoadingMore,
    fetchKanbanInquiries,
    loadMoreKanban,
    isLoading,
    error,
    sources,
    priorityLevels,
    documentTypes,
    statuses,
    defaultPriorityLevelId,
    resetFilters,
    fetchInquiries,
    getInquiryById,
    fetchInquiryById,
    getNextInquiryNo,
    addInquiry,
    updateInquiry,
    reassignInquiry,
    changeInquiryStatus,
    addInquiryComment,
    deleteInquiry,
    resolveUserName: (userId) => resolveUserName(userId, usersList),
  };
}
