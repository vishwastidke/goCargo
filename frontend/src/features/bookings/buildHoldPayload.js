const clean = (obj) =>
  Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== '' && v !== undefined && v !== null),
  );

export function buildHoldPayload(containerId, v) {
  return {
    containerId,
    cargo: clean({
      length: Number(v.length),
      width: Number(v.width),
      height: Number(v.height),
      weightKg: Number(v.weightKg),
      category: v.category,
      instructions: v.instructions?.trim(),
    }),
    consignee: clean({
      name: v.consigneeName?.trim(),
      company: v.consigneeCompany?.trim(),
      email: v.consigneeEmail?.trim(),
      phone: v.consigneePhone?.trim(),
    }),
  };
}
