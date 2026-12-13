export function buildBookUrl(containerId, search) {
  const p = new URLSearchParams();
  ['length', 'width', 'height', 'weightKg', 'category'].forEach((k) => {
    if (search[k]) p.set(k, search[k]);
  });
  const qs = p.toString();
  return `/book/${containerId}${qs ? `?${qs}` : ''}`;
}
