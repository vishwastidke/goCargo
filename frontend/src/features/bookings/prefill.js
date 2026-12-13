const TWO_DP = /^\d+(\.\d{1,2})?$/;

const cleanNumber = (v) => (v && TWO_DP.test(v) && Number(v) > 0 ? v : '');

export function readPrefill(searchParams, container) {
  const category = searchParams.get('category');
  return {
    length: cleanNumber(searchParams.get('length')),
    width: cleanNumber(searchParams.get('width')),
    height: cleanNumber(searchParams.get('height')),
    weightKg: cleanNumber(searchParams.get('weight')),
    category: container.categoriesAllowed?.includes(category) ? category : '',
    instructions: '',
    consigneeName: '',
    consigneeCompany: '',
    consigneeEmail: '',
    consigneePhone: '',
  };
}
