const FAKE_DOMAINS = ['example.com', 'example.org', 'example.net'];

function domainsOf(to) {
  const list = Array.isArray(to) ? to : String(to ?? '').split(',');
  return list
    .map((item) => {
      const m = String(item).match(/<([^>]+)>/);
      const address = (m ? m[1] : String(item)).trim().toLowerCase();
      return address.slice(address.lastIndexOf('@') + 1);
    })
    .filter(Boolean);
}

export function isFakeAddress(to) {
  const domains = domainsOf(to);
  return (
    domains.length > 0 &&
    domains.every((d) => FAKE_DOMAINS.some((f) => d === f || d.endsWith(`.${f}`)))
  );
}

export const shouldSkipMail = (to) => process.env.MAIL_SKIP_FAKE === 'true' && isFakeAddress(to);
