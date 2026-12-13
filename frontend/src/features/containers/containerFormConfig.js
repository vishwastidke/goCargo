export const CATEGORIES = [
  'Textiles and garments',
  'Auto parts',
  'Machinery parts',
  'Handicrafts',
  'Leather goods',
  'Food and agri (non-perishable)',
  'General cargo',
  'Hardware and tools',
];

export const CONTAINER_TYPES = [
  { value: '20FT', label: '20 ft' },
  { value: '40FT', label: '40 ft' },
  { value: '40HC', label: '40 hc' },
];

export const EDITABLE_FIELDS = [
  'departureAt',
  'cutoffAt',
  'estimatedArrivalAt',
  'minCbmRequired',
  'pricePerCbm',
  'categoriesAllowed',
  'isActive',
];

export const FIELD_LABELS = {
  departureAt: 'Departure',
  cutoffAt: 'Cut-off',
  estimatedArrivalAt: 'ETA',
  availableCbm: 'Available CBM',
  availableWeightKg: 'Available weight',
  minCbmRequired: 'Minimum CBM',
  pricePerCbm: 'Price per CBM',
  categoriesAllowed: 'Categories allowed',
  isActive: 'Active',
};

export const calcCbm = (l, w, h) => {
  const raw = Number((l * w * h).toFixed(6));
  const hundredths = Math.ceil(Number((raw * 100).toFixed(6)));
  const cbm = Number((hundredths / 100).toFixed(2));
  return cbm;
};

// Backend sends ISO strings, datetime-local inputs need "YYYY-MM-DDTHH:mm" in local time.
export const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export const emptyValues = {
  originTerminal: '',
  destinationTerminal: '',
  containerType: '',
  containerLength: '',
  containerWidth: '',
  containerHeight: '',
  totalWeightKg: '',
  departureAt: '',
  cutoffAt: '',
  estimatedArrivalAt: '',
  totalCbm: '',
  availableCbm: '',
  availableWeightKg: '',
  minCbmRequired: '',
  pricePerCbm: '',
  categoriesAllowed: [],
  isActive: true,
};

// Server container -> form values
export const toFormValues = (c) => ({
  originTerminal: c.originTerminal,
  destinationTerminal: c.destinationTerminal,
  containerType: c.containerType,
  containerLength: String(c.containerLength ?? ''),
  containerWidth: String(c.containerWidth ?? ''),
  containerHeight: String(c.containerHeight ?? ''),
  totalWeightKg: String(c.totalWeightKg ?? ''),
  departureAt: toLocalInput(c.departureAt),
  cutoffAt: toLocalInput(c.cutoffAt),
  estimatedArrivalAt: toLocalInput(c.estimatedArrivalAt),
  totalCbm: String(c.totalCbm ?? ''),
  minCbmRequired: String(c.minCbmRequired ?? ''),
  availableCbm: String(c.availableCbm ?? ''),
  availableWeightKg: String(c.availableWeightKg ?? ''),
  pricePerCbm: String(c.pricePerCbm ?? ''),
  categoriesAllowed: c.categoriesAllowed ?? [],
  isActive: Boolean(c.isActive),
});

// Form values -> body for the add-container route
export const toCreatePayload = (v) => {
  return {
    originTerminal: v.originTerminal,
    destinationTerminal: v.destinationTerminal,
    containerType: v.containerType,
    containerLength: Number(v.containerLength),
    containerWidth: Number(v.containerWidth),
    containerHeight: Number(v.containerHeight),
    totalCbm: calcCbm(v.containerLength, v.containerWidth, v.containerHeight),
    availableCbm: Number(v.availableCbm),
    totalWeightKg: Number(v.totalWeightKg),
    departureAt: new Date(v.departureAt).toISOString(),
    cutoffAt: new Date(v.cutoffAt).toISOString(),
    estimatedArrivalAt: new Date(v.estimatedArrivalAt).toISOString(),
    availableWeightKg: Number(v.availableWeightKg),
    minCbmRequired: Number(v.minCbmRequired),
    pricePerCbm: Number(v.pricePerCbm),
    categoriesAllowed: v.categoriesAllowed,
    isActive: true,
  };
};

// Only the editable fields that actually changed go to the update route.
export const toUpdatePayload = (v, dirtyFields) => {
  const payload = {};
  EDITABLE_FIELDS.forEach((key) => {
    if (!dirtyFields[key]) return;
    if (key === 'departureAt' || key === 'cutoffAt' || key === 'estimatedArrivalAt') {
      payload[key] = new Date(v[key]).toISOString();
    } else if (
      key === 'minCbmRequired' ||
      key === 'pricePerCbm' ||
      key === 'availableCbm' ||
      key === 'availableWeightKg'
    ) {
      payload[key] = Number(v[key]);
    } else {
      payload[key] = v[key];
    }
  });
  return payload;
};
