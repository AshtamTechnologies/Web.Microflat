/**
 * src/models/quotations/quotationModel.js
 * Domain model transformations and DTO normalizers for Quotations & Task 61.
 * Aligned with Swagger OpenAPI & Frontend-API-Guide.md §5.4f & §5.4g.
 */

function cleanId(id) {
  if (typeof id === 'number') return id;
  if (!id) return id;
  const str = String(id).trim();
  if (/^\d+$/.test(str)) return Number(str);
  const match = str.match(/^[a-zA-Z]+-(\d+)$/);
  if (match) return Number(match[1]);
  return str;
}

/**
 * Normalizes a quotation line item from API DTO
 */
export function quotationLineItemFromApi(dto = {}) {
  if (!dto) return null;
  const quantity = Number(dto.quantity) || 0;
  const rate = Number(dto.rate) || 0;
  const discountPercent =
    dto.discountPercent !== undefined && dto.discountPercent !== null && dto.discountPercent !== ''
      ? Number(dto.discountPercent)
      : null;
  const amount = Number(dto.amount) || quantity * rate * (1 - (discountPercent || 0) / 100);
  const otherCharges = Number(dto.otherCharges ?? dto.lineCharges) || 0;
  const taxAmount = Number(dto.taxAmount) || 0;
  const lineTotal = Number(dto.lineTotal) || amount + otherCharges + taxAmount;

  return {
    ...dto,
    id: Number.isInteger(dto.id) ? dto.id : null,
    quotationLineItemId: Number.isInteger(dto.id) ? dto.id : null,
    productId: dto.productId || dto.ProductId || null,
    productCode: dto.productCode || dto.itemCode || dto.ProductCode || dto.ItemCode || '',
    productName: dto.productName || dto.itemName || dto.ProductName || dto.ItemName || '',
    categoryId: dto.categoryId || dto.CategoryId || null,
    categoryName: dto.categoryName || dto.CategoryName || '',
    variantId: dto.variantId || dto.productVariantId || dto.VariantId || null,
    productVariantId: dto.productVariantId || dto.variantId || dto.VariantId || null,
    variantCode: dto.variantCode || dto.VariantCode || '',
    variantName: dto.variantName || dto.VariantName || '',
    isCustomSize: Boolean(dto.isCustomSize ?? dto.IsCustomSize),
    customSize: dto.customSize || dto.CustomSize || '',
    hsnCode: dto.hsnCode || dto.HsnCode || '',
    accessoryName: dto.accessoryName || dto.AccessoryName || '',
    accessoryRate:
      dto.accessoryRate !== undefined && dto.accessoryRate !== null && dto.accessoryRate !== ''
        ? Number(dto.accessoryRate)
        : null,
    standardCode: dto.standardCode || dto.standards || dto.StandardCode || '',
    standards: dto.standards || dto.standardCode || dto.StandardCode || '',
    standardId: dto.standardId || dto.StandardId || null,
    gradeCode: dto.gradeCode || dto.grade || dto.GradeCode || '',
    grade: dto.grade || dto.gradeCode || dto.GradeCode || '',
    gradeId: dto.gradeId || dto.GradeId || null,
    flatness: dto.flatness || dto.Flatness || '',
    itemCode: dto.itemCode || dto.productCode || dto.ItemCode || '',
    description: dto.description || dto.specification || '',
    specification: dto.specification || dto.description || '',
    technicalDetails: dto.technicalDetails || dto.specification || '',
    uom: dto.uom || dto.unit || 'Nos',
    quantity,
    rate,
    discountPercent,
    amount,
    otherCharges,
    lineCharges: otherCharges,
    taxConfigDetailId: dto.taxConfigDetailId || null,
    taxPercent: Number(dto.taxPercent) || 0,
    taxAmount,
    lineTotal,
    remarks: dto.remarks || '',
    options: (Array.isArray(dto.options)
      ? dto.options
      : Array.isArray(dto.productOptions)
        ? dto.productOptions
        : Array.isArray(dto.catalogOptions)
          ? dto.catalogOptions
          : (dto.options ? [dto.options] : [])
    ).map((opt) => (typeof opt === 'object' && opt !== null ? opt.optionName || opt.name || opt.label || '' : String(opt))),
    rateSource: dto.rateSource || 'Manual',
  };
}

/**
 * Normalizes a quotation tax entry from API DTO
 */
export function quotationTaxFromApi(dto = {}) {
  if (!dto) return null;
  return {
    id: dto.id || dto.taxConfigDetailId,
    taxConfigDetailId: dto.taxConfigDetailId,
    taxName: dto.taxName || dto.name || 'GST',
    taxPercent: Number(dto.taxPercent ?? dto.rate) || 0,
    taxAmount: Number(dto.taxAmount) || 0,
  };
}

/**
 * Normalizes a negotiation stage from API DTO
 */
export function quotationNegotiationFromApi(dto = {}) {
  if (!dto) return null;
  return {
    id: Number.isInteger(dto.id) ? dto.id : null,
    stageId: Number.isInteger(dto.id) ? dto.id : (Number.isInteger(dto.stageId) ? dto.stageId : null),
    revisionId: dto.revisionId,
    revisionNo: dto.revisionNo ?? 0,
    negotiationOn: dto.negotiationOn ? String(dto.negotiationOn).slice(0, 10) : (dto.date ? String(dto.date).slice(0, 10) : ''),
    date: dto.negotiationOn ? String(dto.negotiationOn).slice(0, 10) : (dto.date ? String(dto.date).slice(0, 10) : ''),
    handledByUserId: dto.handledByUserId,
    handledByName: dto.handledByName || dto.userName || 'Sales Exec',
    clientContactId: dto.clientContactId,
    contactName: dto.contactName || '',
    mode: dto.mode || 'Call',
    discussion: dto.discussion || dto.notes || '',
    notes: dto.discussion || dto.notes || '',
    ourOfferAmount: dto.ourOfferAmount !== undefined && dto.ourOfferAmount !== null ? Number(dto.ourOfferAmount) : null,
    ourOffer: dto.ourOfferAmount !== undefined && dto.ourOfferAmount !== null ? Number(dto.ourOfferAmount) : (dto.ourOffer !== undefined && dto.ourOffer !== null ? Number(dto.ourOffer) : null),
    clientCounterAmount: dto.clientCounterAmount !== undefined && dto.clientCounterAmount !== null ? Number(dto.clientCounterAmount) : null,
    clientCounter: dto.clientCounterAmount !== undefined && dto.clientCounterAmount !== null ? Number(dto.clientCounterAmount) : (dto.clientCounter !== undefined && dto.clientCounter !== null ? Number(dto.clientCounter) : null),
    createdOn: dto.createdOn || '',
    stageNo: dto.stageNo ?? null,
  };
}

/**
 * Normalizes a quotation document attachment from API DTO
 */
export function quotationDocumentFromApi(dto = {}) {
  if (!dto) return null;
  const rawDate = dto.createdOn || dto.createdAt || dto.uploadedAt || dto.uploadedOn || dto.date;
  return {
    id: dto.id,
    fileName: dto.fileName || 'Quotation_Doc.pdf',
    documentTypeId: dto.documentTypeId,
    documentTypeCode: dto.documentTypeCode || dto.typeCode || '',
    documentTypeName: dto.documentTypeName || dto.typeName || 'Signed Quotation',
    documentType: dto.documentTypeName || dto.typeName || 'Signed Quotation',
    revisionNo: dto.revisionNo ?? 0,
    linkedStage: dto.linkedStage || '—',
    fileSize: dto.fileSize || (dto.fileSizeBytes ? `${Math.round(dto.fileSizeBytes / 1024)} KB` : '250 KB'),
    downloadUrl: dto.downloadUrl || `/api/quotation-documents/${dto.id}/download`,
    uploadedAt: rawDate ? String(rawDate).slice(0, 10) : '',
    uploadedAtRaw: rawDate ? String(rawDate) : '',
    remarks: dto.remarks || '',
  };
}

/**
 * Normalizes a list item from GET /api/quotations
 */
export function quotationListItemFromApi(dto = {}) {
  if (!dto) return null;
  const grandTotal = Number(
    dto.totalAmount ??
    dto.grandTotal ??
    dto.latestRevision?.grandTotal ??
    dto.latestRevision?.totalAmount ??
    dto.netAmount ??
    dto.finalAmount ??
    dto.latestRevisionTotal ??
    dto.total ??
    dto.amount
  ) || 0;
  const subtotal = Number(dto.subTotal ?? dto.subtotal ?? dto.latestRevision?.subTotal) || 0;
  const clientName = dto.clientName || dto.client?.companyName || dto.client?.clientName || dto.customerName || '';

  const rawStatus = dto.quotationStatus || dto.status || '';
  const isPoStatus = String(rawStatus).toLowerCase().replace(/[\s_-]/g, '') === 'poreceived';
  const poReceived = Boolean(dto.poReceived || dto.isPoReceived || dto.hasPo || dto.poNumber || isPoStatus);
  const status = isPoStatus ? 'PO Received' : (rawStatus || 'Draft');

  const currentRevision = dto.latestRevisionNo ?? dto.currentRevision ?? dto.revisionNo ?? 0;

  return {
    id: dto.id ?? dto.quotationId,
    quotationId: dto.quotationId ?? dto.id ?? null,
    quotationNo: dto.quotationNo || '',
    quotationDate: dto.revisionDate || dto.quotationDate ? String(dto.revisionDate || dto.quotationDate).slice(0, 10) : '',
    currentRevision,
    revisionNo: currentRevision,
    latestRevisionNo: currentRevision,
    latestRevisionId: dto.latestRevisionId ?? null,
    latestRevisionDate: dto.latestRevisionDate ? String(dto.latestRevisionDate).slice(0, 10) : '',
    approvalStatus: dto.approvalStatus ?? null,
    status,
    inquiryId: dto.inquiryId,
    inquiryNo: dto.inquiryNo || '',
    clientId: dto.clientId || dto.client?.id || null,
    clientCode: dto.clientCode || '',
    clientName,
    contactPerson: dto.contactPerson || '',
    contactEmail: dto.contactEmail || '',
    currency: dto.currencyCode || dto.currency || 'INR',
    subtotal,
    grandTotal,
    totalAmount: grandTotal,
    poReceived,
    poNumber: dto.poNumber || '',
    poReceivedDate: dto.poReceivedDate ? String(dto.poReceivedDate).slice(0, 10) : '',
    orderConfirmationCount: Number(dto.orderConfirmationCount) || 0,
    isEditable: dto.isEditable ?? (status === 'Draft'),
    canRevise: dto.canRevise ?? !poReceived,
    nextStatuses: Array.isArray(dto.nextStatuses) ? dto.nextStatuses : [],
    createdOn: dto.createdOn || '',
    lastUpdatedAt: dto.lastUpdatedOn || dto.lastUpdatedAt || '',
  };
}

export function formatAddressValue(addr) {
  if (!addr) return '';
  if (typeof addr === 'string') return addr;
  if (typeof addr === 'object') {
    const parts = [
      addr.addressLabel || addr.addressType,
      addr.address1 || addr.addressLine1 || addr.address,
      addr.address2 || addr.addressLine2,
      addr.city,
      addr.stateName || addr.state,
      addr.zipCode || addr.pincode,
      addr.countryName || addr.country,
    ].filter(Boolean);
    return parts.join(', ');
  }
  return String(addr);
}

export function formatContactPersonValue(contact) {
  if (!contact) return '';
  if (typeof contact === 'string') return contact;
  if (typeof contact === 'object') {
    return contact.contactPerson || contact.contactName || contact.name || contact.fullName || '';
  }
  return String(contact);
}

/**
 * Normalizes full quotation details from GET /api/quotations/{id}
 */
export function quotationDetailFromApi(dto = {}) {
  if (!dto) return null;

  const latestRev = dto.latestRevision || {};
  const rawStatus = dto.quotationStatus || dto.status || latestRev.quotationStatus || latestRev.status || '';
  const isPoStatus = String(rawStatus).toLowerCase().replace(/[\s_-]/g, '') === 'poreceived';
  const initialStatus = isPoStatus ? 'PO Received' : (rawStatus || 'Draft');
  const grandTotal = Number(latestRev.totalAmount ?? dto.totalAmount ?? dto.grandTotal) || 0;
  const subtotal = Number(latestRev.subTotal ?? dto.subTotal ?? dto.subtotal) || 0;
  const otherCharges = Number(latestRev.otherCharges ?? dto.otherCharges) || 0;
  const totalTax = Number(latestRev.taxAmount ?? dto.taxAmount) || 0;

  // Client Name Resolution
  const clientName =
    dto.clientName ||
    dto.client?.companyName ||
    dto.client?.clientName ||
    dto.customerName ||
    latestRev.clientName ||
    latestRev.client?.companyName ||
    '';

  // Address & Contact Resolution (Handles object vs string responses from backend)
  const rawAddress =
    dto.clientAddress ||
    latestRev.clientAddress ||
    dto.address ||
    latestRev.address ||
    dto.client?.addresses?.[0] ||
    dto.inquiry?.clientAddress ||
    dto.inquiry?.address;
  const clientAddress = formatAddressValue(rawAddress);
  const clientAddressId =
    dto.clientAddressId ||
    latestRev.clientAddressId ||
    (typeof rawAddress === 'object' ? rawAddress?.clientAddressId || rawAddress?.id : null);

  const clientId =
    dto.clientId ||
    latestRev.clientId ||
    dto.client?.id ||
    dto.client?.clientId ||
    dto.inquiry?.clientId ||
    null;

  const clientContacts = dto.client?.contacts || latestRev.client?.contacts || [];

  const rawContact =
    dto.contactPerson ||
    latestRev.contactPerson ||
    dto.clientContact ||
    latestRev.clientContact ||
    dto.contact ||
    dto.client?.contacts?.[0] ||
    dto.inquiry?.contactPerson ||
    dto.inquiry?.clientContact ||
    null;
  const contactPerson = formatContactPersonValue(rawContact);
  const clientContactId =
    dto.clientContactId ||
    latestRev.clientContactId ||
    (typeof rawContact === 'object' ? rawContact?.clientContactId || rawContact?.id : null) ||
    clientContacts[0]?.clientContactId ||
    clientContacts[0]?.id ||
    null;
  const contactEmail =
    dto.contactEmail ||
    latestRev.contactEmail ||
    (typeof rawContact === 'object' ? rawContact?.email || rawContact?.contactEmail || rawContact?.officialEmail : '') ||
    clientContacts[0]?.email ||
    dto.client?.officialEmail ||
    dto.inquiry?.contactEmail ||
    '';
  const contactPhone =
    dto.contactPhone ||
    latestRev.contactPhone ||
    (typeof rawContact === 'object' ? rawContact?.phone || rawContact?.mobile || rawContact?.phoneNo || rawContact?.contactPhone : '') ||
    clientContacts[0]?.phoneNo ||
    clientContacts[0]?.mobile1 ||
    clientContacts[0]?.phone ||
    dto.client?.officialMobile ||
    dto.inquiry?.contactPhone ||
    '';

  // Normalize line items (supports latestRevision.lines, latestRevision.lineItems, dto.lines, dto.lineItems)
  const rawItems = latestRev.lines || latestRev.lineItems || dto.lines || dto.lineItems || latestRev.items || dto.items || [];
  const items = rawItems.map(quotationLineItemFromApi).filter(Boolean);

  // Normalize taxes
  const rawTaxes = latestRev.taxes || dto.taxes || [];
  const taxes = rawTaxes.map(quotationTaxFromApi).filter(Boolean);

  // Normalize negotiations
  const rawNegs = latestRev.negotiations || dto.negotiations || [];
  const negotiations = rawNegs.map(quotationNegotiationFromApi).filter(Boolean);

  // Normalize documents
  const rawDocs = latestRev.documents || dto.documents || [];
  const documents = rawDocs.map(quotationDocumentFromApi).filter(Boolean);

  const joinNames = (names) => (Array.isArray(names) && names.length > 0 ? names.filter(Boolean).join(', ') : '');
  const numOrNull = (v) => (v === null || v === undefined || v === '' ? null : (Number.isFinite(Number(v)) ? Number(v) : null));

  // Normalize historical revisions list (ensure latest revision holds the line items)
  const revisions = Array.isArray(dto.revisions) && dto.revisions.length > 0
    ? dto.revisions.map((rev, revIdx) => {
      const isLatest =
        (latestRev.id && rev.id === latestRev.id) ||
        (latestRev.revisionNo !== undefined && rev.revisionNo === latestRev.revisionNo) ||
        revIdx === 0;
      const revLines = rev.lines || rev.lineItems || rev.items || (isLatest ? rawItems : []);
      const revTaxes = rev.taxes || (isLatest ? rawTaxes : []);
      const revSubtotal = Number(rev.subTotal ?? rev.subtotal) || (isLatest ? subtotal : 0);
      const revTotalTax = Number(rev.taxAmount) || (isLatest ? totalTax : 0);
      const revGrandTotal = Number(rev.totalAmount ?? rev.grandTotal) || (isLatest ? grandTotal : 0);

      const revPaymentTermIds = Array.isArray(rev.paymentTermIds)
        ? rev.paymentTermIds.map(Number).filter(Boolean)
        : (isLatest && Array.isArray(dto.paymentTermIds || latestRev.paymentTermIds)
            ? (dto.paymentTermIds || latestRev.paymentTermIds).map(Number).filter(Boolean)
            : (rev.paymentTermId ?? (isLatest ? (dto.paymentTermId ?? latestRev.paymentTermId) : null)
                ? [Number(rev.paymentTermId ?? (isLatest ? (dto.paymentTermId ?? latestRev.paymentTermId) : null))]
                : []));
      const revPaymentTermNames = Array.isArray(rev.paymentTermNames) && rev.paymentTermNames.length > 0
        ? rev.paymentTermNames
        : (isLatest && Array.isArray(dto.paymentTermNames || latestRev.paymentTermNames)
            ? (dto.paymentTermNames || latestRev.paymentTermNames)
            : []);

      const revDeliveryTermIds = Array.isArray(rev.deliveryTermIds)
        ? rev.deliveryTermIds.map(Number).filter(Boolean)
        : (isLatest && Array.isArray(dto.deliveryTermIds || latestRev.deliveryTermIds)
            ? (dto.deliveryTermIds || latestRev.deliveryTermIds).map(Number).filter(Boolean)
            : (rev.deliveryTermId ?? (isLatest ? (dto.deliveryTermId ?? latestRev.deliveryTermId) : null)
                ? [Number(rev.deliveryTermId ?? (isLatest ? (dto.deliveryTermId ?? latestRev.deliveryTermId) : null))]
                : []));
      const revDeliveryTermNames = Array.isArray(rev.deliveryTermNames) && rev.deliveryTermNames.length > 0
        ? rev.deliveryTermNames
        : (isLatest && Array.isArray(dto.deliveryTermNames || latestRev.deliveryTermNames)
            ? (dto.deliveryTermNames || latestRev.deliveryTermNames)
            : []);

      return {
        id: rev.id,
        revisionId: rev.id,
        revisionNo: rev.revisionNo ?? revIdx,
        revisionDate: rev.revisionDate ? String(rev.revisionDate).slice(0, 10) : '',
        revisionReason: rev.revisionReason || 'Revision',
        status: rev.quotationStatus || rev.status || (isLatest ? initialStatus : 'Draft'),
        subtotal: revSubtotal,
        totalTax: revTotalTax,
        lineTaxAmount: numOrNull(rev.lineTaxAmount ?? (isLatest ? (dto.lineTaxAmount ?? latestRev.lineTaxAmount) : null)),
        grandTotal: revGrandTotal,
        packingCharges: numOrNull(rev.packingCharges ?? (isLatest ? (dto.packingCharges ?? latestRev.packingCharges) : null)),
        freightCharges: numOrNull(rev.freightCharges ?? (isLatest ? (dto.freightCharges ?? latestRev.freightCharges) : null)),
        freightText: rev.freightText || (isLatest ? (dto.freightText || latestRev.freightText || '') : ''),
        otherCharges: Number(rev.otherCharges ?? (isLatest ? otherCharges : 0)) || 0,
        otherChargesDescription: rev.otherChargesDescription || (isLatest ? (dto.otherChargesDescription || latestRev.otherChargesDescription || '') : ''),
        currency: rev.currencyCode || rev.currency || dto.currencyCode || latestRev.currencyCode || 'INR',
        paymentTermIds: revPaymentTermIds,
        paymentTermNames: revPaymentTermNames,
        paymentTermId: rev.paymentTermId ?? (isLatest ? (dto.paymentTermId ?? latestRev.paymentTermId) : null) ?? revPaymentTermIds[0] ?? null,
        paymentTerms:
          joinNames(revPaymentTermNames) ||
          rev.paymentTerms ||
          rev.paymentTermName ||
          (isLatest ? (dto.paymentTerms || latestRev.paymentTerms || dto.paymentTermName || latestRev.paymentTermName || '') : ''),
        deliveryTermIds: revDeliveryTermIds,
        deliveryTermNames: revDeliveryTermNames,
        deliveryTermId: rev.deliveryTermId ?? (isLatest ? (dto.deliveryTermId ?? latestRev.deliveryTermId) : null) ?? revDeliveryTermIds[0] ?? null,
        deliveryTerms:
          rev.deliveryTerms ||
          joinNames(revDeliveryTermNames) ||
          rev.deliveryTermName ||
          (isLatest ? (dto.deliveryTerms || latestRev.deliveryTerms || dto.deliveryTermName || latestRev.deliveryTermName || '') : ''),
        taxes: Array.isArray(revTaxes) ? revTaxes.map(quotationTaxFromApi).filter(Boolean) : [],
        items: Array.isArray(revLines) ? revLines.map(quotationLineItemFromApi).filter(Boolean) : [],
      };
    })
    : [{
      id: Number.isInteger(latestRev.id) ? latestRev.id : null,
      revisionId: Number.isInteger(latestRev.id) ? latestRev.id : null,
      revisionNo: dto.currentRevision ?? latestRev.revisionNo ?? 0,
      revisionDate: (latestRev.revisionDate || dto.createdOn ? String(latestRev.revisionDate || dto.createdOn).slice(0, 10) : ''),
      revisionReason: latestRev.revisionReason || 'Initial quotation',
      status: initialStatus,
      subtotal,
      totalTax,
      lineTaxAmount: numOrNull(dto.lineTaxAmount ?? latestRev.lineTaxAmount),
      grandTotal,
      packingCharges: numOrNull(dto.packingCharges ?? latestRev.packingCharges),
      freightCharges: numOrNull(dto.freightCharges ?? latestRev.freightCharges),
      freightText: dto.freightText || latestRev.freightText || '',
      otherCharges,
      otherChargesDescription: dto.otherChargesDescription || latestRev.otherChargesDescription || '',
      currency: dto.currencyCode || latestRev.currencyCode || 'INR',
      paymentTermIds: Array.isArray(dto.paymentTermIds || latestRev.paymentTermIds)
        ? (dto.paymentTermIds || latestRev.paymentTermIds).map(Number).filter(Boolean)
        : (dto.paymentTermId || latestRev.paymentTermId ? [Number(dto.paymentTermId || latestRev.paymentTermId)] : []),
      paymentTermNames: Array.isArray(dto.paymentTermNames) && dto.paymentTermNames.length > 0
        ? dto.paymentTermNames
        : (Array.isArray(latestRev.paymentTermNames) ? latestRev.paymentTermNames : []),
      paymentTermId: dto.paymentTermId || latestRev.paymentTermId || null,
      paymentTerms:
        joinNames(dto.paymentTermNames) ||
        joinNames(latestRev.paymentTermNames) ||
        dto.paymentTerms ||
        latestRev.paymentTerms ||
        dto.paymentTermName ||
        latestRev.paymentTermName ||
        '',
      deliveryTermIds: Array.isArray(dto.deliveryTermIds || latestRev.deliveryTermIds)
        ? (dto.deliveryTermIds || latestRev.deliveryTermIds).map(Number).filter(Boolean)
        : (dto.deliveryTermId || latestRev.deliveryTermId ? [Number(dto.deliveryTermId || latestRev.deliveryTermId)] : []),
      deliveryTermNames: Array.isArray(dto.deliveryTermNames) && dto.deliveryTermNames.length > 0
        ? dto.deliveryTermNames
        : (Array.isArray(latestRev.deliveryTermNames) ? latestRev.deliveryTermNames : []),
      deliveryTermId: dto.deliveryTermId || latestRev.deliveryTermId || null,
      deliveryTerms:
        dto.deliveryTerms ||
        latestRev.deliveryTerms ||
        joinNames(dto.deliveryTermNames) ||
        joinNames(latestRev.deliveryTermNames) ||
        '',
      items,
    }];

  // Client PO Information (Task 61)
  const poDetails = dto.poDetails || (dto.poNumber ? {
    poNumber: dto.poNumber,
    receivedOn: dto.poReceivedDate ? String(dto.poReceivedDate).slice(0, 10) : '',
    expectedDeliveryDate: dto.expectedDeliveryDate ? String(dto.expectedDeliveryDate).slice(0, 10) : '',
    remarks: dto.poRemarks || '',
    fileName: dto.poFileName || (dto.poAttachments?.[0]?.fileName) || '',
    downloadUrl: dto.poAttachments?.[0]?.id
      ? `/api/quotation-attachments/${dto.poAttachments[0].id}/download`
      : null,
  } : null);

  const poReceived = Boolean(dto.poReceived || dto.isPoReceived || dto.hasPo || poDetails || isPoStatus);
  const resolvedStatus = isPoStatus || poReceived ? 'PO Received' : initialStatus;

  return {
    id: dto.id ?? dto.quotationId,
    quotationId: dto.quotationId ?? dto.id ?? null,
    quotationNo: dto.quotationNo || '',
    inquiryId: dto.inquiryId,
    inquiryNo: dto.inquiryNo || '',
    clientId: clientId || dto.clientId || dto.client?.id || null,
    clientCode: dto.clientCode || '',
    clientName,
    clientAddressId,
    clientAddress,
    clientContactId,
    contactPerson,
    contactEmail,
    contactPhone,
    paymentTermIds: Array.isArray(dto.paymentTermIds)
      ? dto.paymentTermIds.map(Number).filter(Boolean)
      : Array.isArray(latestRev.paymentTermIds)
        ? latestRev.paymentTermIds.map(Number).filter(Boolean)
        : (dto.paymentTermId || latestRev.paymentTermId
            ? [Number(dto.paymentTermId || latestRev.paymentTermId)]
            : []),
    paymentTermNames: Array.isArray(dto.paymentTermNames) && dto.paymentTermNames.length > 0
      ? dto.paymentTermNames
      : (Array.isArray(latestRev.paymentTermNames) ? latestRev.paymentTermNames : []),
    paymentTermId: dto.paymentTermId || latestRev.paymentTermId || null,
    paymentTermName: dto.paymentTermName || latestRev.paymentTermName || null,
    paymentTerms:
      joinNames(dto.paymentTermNames) ||
      joinNames(latestRev.paymentTermNames) ||
      dto.paymentTerms ||
      latestRev.paymentTerms ||
      latestRev.paymentTermName ||
      dto.paymentTermName ||
      '',
    deliveryTermIds: Array.isArray(dto.deliveryTermIds)
      ? dto.deliveryTermIds.map(Number).filter(Boolean)
      : Array.isArray(latestRev.deliveryTermIds)
        ? latestRev.deliveryTermIds.map(Number).filter(Boolean)
        : (dto.deliveryTermId || latestRev.deliveryTermId
            ? [Number(dto.deliveryTermId || latestRev.deliveryTermId)]
            : []),
    deliveryTermNames: Array.isArray(dto.deliveryTermNames) && dto.deliveryTermNames.length > 0
      ? dto.deliveryTermNames
      : (Array.isArray(latestRev.deliveryTermNames) ? latestRev.deliveryTermNames : []),
    deliveryTermId: dto.deliveryTermId || latestRev.deliveryTermId || null,
    deliveryTermName: dto.deliveryTermName || latestRev.deliveryTermName || null,
    deliveryTerms:
      dto.deliveryTerms ||
      latestRev.deliveryTerms ||
      joinNames(dto.deliveryTermNames) ||
      joinNames(latestRev.deliveryTermNames) ||
      latestRev.deliveryTermName ||
      dto.deliveryTermName ||
      '',
    dispatchMode: dto.dispatchMode || latestRev.dispatchMode || '',
    currency: dto.currencyCode || latestRev.currencyCode || 'INR',
    currencyId: dto.currencyId || latestRev.currencyId,
    validUntil: dto.validUntil ? String(dto.validUntil).slice(0, 10) : (latestRev.validUntil ? String(latestRev.validUntil).slice(0, 10) : ''),
    termsAndConditions: dto.termsAndConditions || latestRev.termsAndConditions || '',
    packingCharges:
      dto.packingCharges !== undefined && dto.packingCharges !== null && dto.packingCharges !== ''
        ? Number(dto.packingCharges)
        : (latestRev.packingCharges !== undefined && latestRev.packingCharges !== null && latestRev.packingCharges !== ''
            ? Number(latestRev.packingCharges)
            : null),
    freightCharges:
      dto.freightCharges !== undefined && dto.freightCharges !== null && dto.freightCharges !== ''
        ? Number(dto.freightCharges)
        : (latestRev.freightCharges !== undefined && latestRev.freightCharges !== null && latestRev.freightCharges !== ''
            ? Number(latestRev.freightCharges)
            : null),
    freightText: dto.freightText || latestRev.freightText || '',
    otherCharges,
    otherChargesDescription: dto.otherChargesDescription || latestRev.otherChargesDescription || '',
    status: resolvedStatus,
    currentRevision: dto.currentRevision ?? latestRev.revisionNo ?? 0,
    latestRevisionId: latestRev.id ?? dto.latestRevision?.id ?? dto.revisions?.[0]?.id ?? null,
    approvalStatus: dto.approvalStatus ?? null,
    canSubmitForApproval: dto.canSubmitForApproval ?? false,
    pendingApprovalRequestId: dto.pendingApprovalRequestId ?? null,
    items,
    taxes,
    subtotal,
    totalTax,
    grandTotal,
    negotiations,
    documents,
    revisions,
    mailLogs: (Array.isArray(dto.emailLogs)
      ? dto.emailLogs
      : Array.isArray(latestRev.emailLogs)
        ? latestRev.emailLogs
        : []
    ).map((log) => {
        const isSuccess = log.isSuccess !== undefined ? Boolean(log.isSuccess) : (log.result === 'Success');
        const sentAt = log.sentOn ? String(log.sentOn).replace('T', ' ').slice(0, 16) : (log.sentAt || '');
        return {
          id: Number.isInteger(log.id) ? log.id : null,
          sentAt,
          sentOn: log.sentOn || sentAt,
          sentByUserId: log.sentByUserId ?? null,
          sentByName: log.sentByName || '',
          fromAddress: log.fromAddress || '',
          to: log.toAddress || log.to || '',
          toAddress: log.toAddress || log.to || '',
          cc: log.ccAddress || log.cc || '',
          ccAddress: log.ccAddress || log.cc || '',
          subject: log.subject || '',
          body: log.body || '',
          revisionNo: log.revisionNo ?? log.quotationRevisionNo ?? 0,
          result: log.result || (isSuccess ? 'Success' : 'Failed'),
          isSuccess,
          error: log.errorMessage || log.error || '',
          errorMessage: log.errorMessage || log.error || '',
        };
      }),
    // Task 61 PO Fields
    poReceived,
    poDetails,
    orderConfirmationCount: Number(dto.orderConfirmationCount) || 0,
    isEditable: dto.isEditable ?? (!poReceived && resolvedStatus === 'Draft'),
    canRevise: dto.canRevise ?? !poReceived,
    nextStatuses: Array.isArray(dto.nextStatuses) ? dto.nextStatuses : [],
    createdOn: dto.createdOn || '',
    lastUpdatedAt: dto.lastUpdatedOn || dto.lastUpdatedAt || '',
  };
}

/**
 * Normalizes a single revision from GET /api/quotation-revisions/{id}.
 * The response is flat (no latestRevision wrapper) and scoped to that revision:
 * lineItems, negotiations, documents and emailLogs all belong to it.
 */
export function quotationRevisionDetailFromApi(dto = {}) {
  if (!dto) return null;
  const base = quotationDetailFromApi(dto);
  const joinNames = (names, fallback) =>
    Array.isArray(names) && names.length > 0 ? names.join(', ') : (fallback || '');
  const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
  const revisionNo = dto.revisionNo ?? 0;
  const out = {
    ...base,
    id: dto.id,
    revisionId: dto.id,
    quotationId: dto.quotationId ?? base.quotationId,
    revisionNo,
    currentRevision: revisionNo,
    revisionDate: dto.revisionDate ? String(dto.revisionDate).slice(0, 10) : '',
    revisionReason: dto.revisionReason || '',
    isLatest: Boolean(dto.isLatest),
    isEditable: dto.isEditable ?? false,
    canRevise: false,
    currency: dto.currencyCode || base.currency,
    paymentTerms: joinNames(dto.paymentTermNames, dto.paymentTerms),
    deliveryTerms: dto.deliveryTerms || joinNames(dto.deliveryTermNames),
    validUntil: dto.validUntil ? String(dto.validUntil).slice(0, 10) : '',
    termsAndConditions: dto.termsAndConditions || '',
    subtotal: Number(dto.subTotal) || 0,
    taxAmount: Number(dto.taxAmount) || 0,
    totalTax: Number(dto.taxAmount) || 0,
    grandTotal: Number(dto.grandTotal ?? dto.totalAmount) || 0,
    otherCharges: Number(dto.otherCharges) || 0,
    otherChargesDescription: dto.otherChargesDescription || '',
    packingCharges: num(dto.packingCharges),
    freightCharges: num(dto.freightCharges),
    freightText: dto.freightText || '',
    dispatchMode: dto.dispatchMode || base.dispatchMode || '',
  };
  // quotationStatus is quotation-level, not per revision: keep the revision's own status from the list.
  delete out.status;
  return out;
}

/**
 * Sanitizes paymentTerms to ensure it is always a string or null (never an array []).
 * Database column is max 500 characters.
 */
function formatPaymentTerms(value) {
  if (!value) return null;
  if (Array.isArray(value)) {
    const valid = value
      .filter(Boolean)
      .map((item) => (typeof item === 'object' ? item.name || item.termName || item.termCode || item.value : String(item)))
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    return valid.length > 0 ? valid.join(', ').slice(0, 500) : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed.slice(0, 500) : null;
  }
  return null;
}

/**
 * Sanitizes deliveryTerms to ensure it is always a string or null (never an array []).
 * Database column is max 500 characters.
 */
function formatDeliveryTerms(value) {
  if (!value) return null;
  if (Array.isArray(value)) {
    const valid = value
      .filter(Boolean)
      .map(String)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    return valid.length > 0 ? valid.join(', ').slice(0, 500) : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed.slice(0, 500) : null;
  }
  return null;
}

function optionalNum(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function normalizeTermIds(ids, fallbackSingleId) {
  if (Array.isArray(ids)) {
    return ids.map((id) => cleanId(id)).filter((n) => typeof n === 'number' && Number.isFinite(n) && n > 0);
  }
  const single = fallbackSingleId ? cleanId(fallbackSingleId) : null;
  return typeof single === 'number' && Number.isFinite(single) && single > 0 ? [single] : [];
}

/**
 * Maps a single frontend line item into the API request shape for create/update.
 */
function mapLineItemToPayload(item, includeId) {
  const variantId = item.productVariantId || item.variantId;
  const isCustomSize = Boolean(item.isCustomSize);
  const accessoryName = item.accessoryName ? String(item.accessoryName).trim().slice(0, 200) : null;
  const hasAccessoryRate =
    item.accessoryRate !== '' &&
    item.accessoryRate !== null &&
    item.accessoryRate !== undefined &&
    !isNaN(Number(item.accessoryRate));

  return {
    id: includeId && item.quotationLineItemId ? cleanId(item.quotationLineItemId) : null,
    productId: item.productId ? cleanId(item.productId) : null,
    description: item.description || item.specification || item.productName || '',
    productVariantId: variantId ? cleanId(variantId) : null,
    standardId: item.standardId ? cleanId(item.standardId) : null,
    gradeId: item.gradeId ? cleanId(item.gradeId) : null,
    isCustomSize,
    customSize: isCustomSize && item.customSize ? String(item.customSize).trim().slice(0, 200) : null,
    hsnCode: item.hsnCode ? String(item.hsnCode).trim().slice(0, 20) : null,
    accessoryName,
    accessoryRate: hasAccessoryRate ? Number(item.accessoryRate) : null,
    quantity: Number(item.quantity) || 1,
    rate: Number(item.rate) || 0,
    discountPercent: optionalNum(item.discountPercent),
    otherCharges: Number(item.otherCharges || item.lineCharges) || 0,
    taxConfigDetailId: item.taxConfigDetailId ? cleanId(item.taxConfigDetailId) : null,
    remarks: item.remarks || null,
    options: Array.isArray(item.options) ? item.options : [],
  };
}

/**
 * Builds payload for POST /api/quotations (Create Rev 0)
 * Per Guide §5.4f.1
 */
export function buildCreateQuotationPayload(formValues = {}) {
  const lineItems = Array.isArray(formValues.items) && formValues.items.length > 0
    ? formValues.items.map((item) => mapLineItemToPayload(item, false))
    : null; // null copies the inquiry lines automatically per §5.4f.1

  const taxes = Array.isArray(formValues.taxes)
    ? formValues.taxes
      .filter((t) => t.taxConfigDetailId)
      .map((t) => ({ taxConfigDetailId: cleanId(t.taxConfigDetailId) }))
    : [];

  return {
    inquiryId: cleanId(formValues.inquiryId),
    revisionDate: formValues.revisionDate || new Date().toISOString().slice(0, 10),
    clientAddressId: formValues.clientAddressId ? cleanId(formValues.clientAddressId) : null,
    clientContactId: formValues.clientContactId ? cleanId(formValues.clientContactId) : null,
    paymentTermIds: normalizeTermIds(formValues.paymentTermIds, formValues.paymentTermId),
    deliveryTermIds: normalizeTermIds(formValues.deliveryTermIds, formValues.deliveryTermId),
    currencyId: formValues.currencyId ? cleanId(formValues.currencyId) : null,
    validUntil: formValues.validUntil || null,
    paymentTerms: formatPaymentTerms(formValues.paymentTerms),
    deliveryTerms: formatDeliveryTerms(formValues.deliveryTerms),
    dispatchMode: formValues.dispatchMode ? String(formValues.dispatchMode).trim() : null,
    termsAndConditions: formValues.termsAndConditions || '',
    packingCharges: optionalNum(formValues.packingCharges),
    freightCharges: optionalNum(formValues.freightCharges),
    freightText: formValues.freightText ? String(formValues.freightText).trim() : null,
    otherCharges: Number(formValues.otherCharges) || 0,
    otherChargesDescription: formValues.otherChargesDescription || '',
    lineItems,
    taxes,
  };
}

/**
 * Builds payload for PUT /api/quotations/{id} (Edit Latest Revision - Draft only)
 */
export function buildUpdateQuotationPayload(formValues = {}) {
  const lineItems = Array.isArray(formValues.items)
    ? formValues.items.map((item) => mapLineItemToPayload(item, true))
    : null;

  const taxes = Array.isArray(formValues.taxes)
    ? formValues.taxes
      .filter((t) => t.taxConfigDetailId)
      .map((t) => ({ taxConfigDetailId: cleanId(t.taxConfigDetailId) }))
    : [];

  return {
    revisionDate: formValues.revisionDate || new Date().toISOString().slice(0, 10),
    clientAddressId: formValues.clientAddressId ? cleanId(formValues.clientAddressId) : null,
    clientContactId: formValues.clientContactId ? cleanId(formValues.clientContactId) : null,
    paymentTermIds: normalizeTermIds(formValues.paymentTermIds, formValues.paymentTermId),
    deliveryTermIds: normalizeTermIds(formValues.deliveryTermIds, formValues.deliveryTermId),
    currencyId: formValues.currencyId ? cleanId(formValues.currencyId) : null,
    validUntil: formValues.validUntil || null,
    paymentTerms: formatPaymentTerms(formValues.paymentTerms),
    deliveryTerms: formatDeliveryTerms(formValues.deliveryTerms),
    dispatchMode: formValues.dispatchMode ? String(formValues.dispatchMode).trim() : null,
    termsAndConditions: formValues.termsAndConditions || '',
    packingCharges: optionalNum(formValues.packingCharges),
    freightCharges: optionalNum(formValues.freightCharges),
    freightText: formValues.freightText ? String(formValues.freightText).trim() : null,
    otherCharges: Number(formValues.otherCharges) || 0,
    otherChargesDescription: formValues.otherChargesDescription || '',
    lineItems,
    taxes,
  };
}

/**
 * Builds FormData for Task 61: POST /api/quotations/{id}/po-received
 * Per Guide §5.4g line 892:
 * Multipart: poReceivedDate, poNumber, poReceivedBy?, poRemarks?, files, documentTitles?, documentRemarks?
 */
export function buildPoReceivedFormData(poData = {}) {
  const formData = new FormData();
  formData.append('poNumber', (poData.poNumber || '').trim());
  formData.append('poReceivedDate', poData.receivedOn || poData.poReceivedDate || new Date().toISOString().slice(0, 10));

  if (poData.poReceivedBy) {
    formData.append('poReceivedBy', poData.poReceivedBy);
  }
  if (poData.remarks || poData.poRemarks) {
    formData.append('poRemarks', (poData.remarks || poData.poRemarks || '').trim());
  }

  // File binary (if passed)
  if (poData.file instanceof File || poData.file instanceof Blob) {
    formData.append('files', poData.file, poData.fileName || poData.file.name || 'Client-PO.pdf');
    if (poData.documentTypeName || poData.documentTitle) {
      formData.append('documentTitles', poData.documentTypeName || poData.documentTitle || 'Customer PO');
    }
    if (poData.remarks) {
      formData.append('documentRemarks', poData.remarks);
    }
  }

  return formData;
}
