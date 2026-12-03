/**
 * src/components/reports/useReportMasters.js
 * Session-cached loader for master-data dropdowns used in ReportFilterBar.
 * Loads each requested master source once per session via existing services.
 */

import { useEffect, useState } from 'react';
import {
  regionService,
  userService,
  clientService,
  inquiryService,
  productCategoriesService,
  documentTypesService,
  roleService,
  productService,
  materialsService,
  standardsService,
  financialYearService,
} from '../../services';

const masterCache = new Map();
const inFlightRequests = new Map();

function unwrapItems(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.items)) return res.items;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

const ALL_LABELS = {
  financialYears: 'All Financial Years',
  regions: 'All Regions',
  users: 'All Users',
  clients: 'All Clients',
  inquirySources: 'All Lead Sources',
  priorityLevels: 'All Priorities',
  productCategories: 'All Categories',
  modules: 'All Modules',
  roles: 'All Roles',
  products: 'All Products',
  materials: 'All Materials',
  standards: 'All Standards',
};

function mapOptions(items, allLabel, getLabel) {
  const mapped = items
    .filter((item) => item && (item.id !== undefined || item.value !== undefined))
    .map((item) => ({
      value: String(item.id ?? item.value),
      label: getLabel(item),
    }))
    .filter((opt) => opt.label);

  return [{ value: '', label: allLabel }, ...mapped];
}

async function fetchAllPages(fetchPage) {
  const allItems = [];
  const pageSize = 100;
  for (let pageNumber = 1; pageNumber <= 50; pageNumber += 1) {
    const res = await fetchPage({ pageNumber, pageSize });
    const items = unwrapItems(res);
    allItems.push(...items);
    const totalPages = Number(res?.totalPages);
    if (items.length < pageSize || (Number.isFinite(totalPages) && pageNumber >= totalPages)) {
      break;
    }
  }
  return allItems;
}

const SOURCE_LOADERS = {
  financialYears: async () => {
    const res = await financialYearService.listFinancialYears();
    return mapOptions(unwrapItems(res), ALL_LABELS.financialYears, (fy) =>
      fy.fyCode || fy.name || fy.yearName || fy.code || `FY ${fy.id ?? fy.financialYearId}`
    );
  },
  regions: async () => {
    const res = await regionService.listRegions({ isActive: true });
    return mapOptions(unwrapItems(res), ALL_LABELS.regions, (r) =>
      r.regionName || r.name || r.regionCode || `Region ${r.id}`
    );
  },
  users: async () => {
    const items = await fetchAllPages(({ pageNumber, pageSize }) =>
      userService.getUsers({ isActive: true, pageNumber, pageSize })
    );
    return mapOptions(items, ALL_LABELS.users, (u) => {
      const full = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
      return u.fullName || u.name || full || u.userName || u.username || u.email || `User ${u.id}`;
    });
  },
  clients: async () => {
    const items = await fetchAllPages(({ pageNumber, pageSize }) =>
      clientService.listClients({ isActive: true, pageNumber, pageSize })
    );
    return mapOptions(items, ALL_LABELS.clients, (c) =>
      c.companyName || c.clientName || c.name || c.clientCode || `Client ${c.id}`
    );
  },
  inquirySources: async () => {
    const res = await inquiryService.getSources();
    return mapOptions(unwrapItems(res), ALL_LABELS.inquirySources, (s) =>
      s.sourceName || s.name || s.label || `Source ${s.id}`
    );
  },
  priorityLevels: async () => {
    const res = await inquiryService.getPriorityLevels();
    return mapOptions(unwrapItems(res), ALL_LABELS.priorityLevels, (p) =>
      p.priorityName || p.name || p.label || `Priority ${p.id}`
    );
  },
  productCategories: async () => {
    const res = await productCategoriesService.listProductCategories({ isActive: true });
    return mapOptions(unwrapItems(res), ALL_LABELS.productCategories, (c) =>
      c.categoryName || c.name || `Category ${c.id}`
    );
  },
  modules: async () => {
    const res = await documentTypesService.listModules({ isActive: true });
    return mapOptions(unwrapItems(res), ALL_LABELS.modules, (m) =>
      m.moduleName || m.name || m.moduleCode || `Module ${m.id}`
    );
  },
  roles: async () => {
    const res = await roleService.getRoles({ isActive: true });
    return mapOptions(unwrapItems(res), ALL_LABELS.roles, (r) =>
      r.roleName || r.name || `Role ${r.id}`
    );
  },
  products: async () => {
    const items = await fetchAllPages(({ pageNumber, pageSize }) =>
      productService.listProducts({ isActive: true, pageNumber, pageSize })
    );
    return mapOptions(items, ALL_LABELS.products, (p) =>
      p.productName || p.name || p.productCode || `Product ${p.id}`
    );
  },
  materials: async () => {
    const items = await fetchAllPages(({ pageNumber, pageSize }) =>
      materialsService.listMaterials({ isActive: true, pageNumber, pageSize })
    );
    return mapOptions(items, ALL_LABELS.materials, (m) =>
      m.materialName || m.name || `Material ${m.id}`
    );
  },
  standards: async () => {
    const items = await fetchAllPages(({ pageNumber, pageSize }) =>
      standardsService.listStandards({ isActive: true, pageNumber, pageSize })
    );
    return mapOptions(items, ALL_LABELS.standards, (s) =>
      s.standardName || s.name || s.standardCode || `Standard ${s.id}`
    );
  },
};

async function loadMasterSource(source) {
  if (masterCache.has(source)) {
    return masterCache.get(source);
  }
  if (inFlightRequests.has(source)) {
    return inFlightRequests.get(source);
  }

  const fallback = [{ value: '', label: ALL_LABELS[source] || 'All' }];
  const loader = SOURCE_LOADERS[source];
  if (!loader) {
    return fallback;
  }

  const promise = loader()
    .then((options) => {
      masterCache.set(source, options);
      inFlightRequests.delete(source);
      return options;
    })
    .catch((err) => {
      console.warn(`Failed to load master filter options for "${source}":`, err);
      inFlightRequests.delete(source);
      return fallback;
    });

  inFlightRequests.set(source, promise);
  return promise;
}

export function getCachedMasterOptions(source) {
  return masterCache.get(source) || [];
}

export function useReportMasters(sources = []) {
  const uniqueSources = Array.from(new Set(sources.filter(Boolean))).sort();
  const sourcesKey = uniqueSources.join('|');

  const [fetchedOptions, setFetchedOptions] = useState({});

  useEffect(() => {
    if (uniqueSources.length === 0) return undefined;
    const missing = uniqueSources.filter((src) => !masterCache.has(src));
    if (missing.length === 0) return undefined;

    let isMounted = true;
    Promise.all(
      missing.map(async (src) => {
        const opts = await loadMasterSource(src);
        return [src, opts];
      })
    ).then((entries) => {
      if (!isMounted) return;
      setFetchedOptions((prev) => {
        const next = { ...prev };
        entries.forEach(([src, opts]) => {
          next[src] = opts;
        });
        return next;
      });
    });

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourcesKey]);

  const optionsBySource = {};
  const loadingSources = {};
  uniqueSources.forEach((src) => {
    if (masterCache.has(src)) {
      optionsBySource[src] = masterCache.get(src) || [];
    } else if (fetchedOptions[src]) {
      optionsBySource[src] = fetchedOptions[src];
    } else {
      optionsBySource[src] = [];
      loadingSources[src] = true;
    }
  });

  return { optionsBySource, loadingSources };
}
