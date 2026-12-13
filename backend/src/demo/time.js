const MIN = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;
const IST_OFFSET_MIN = 330;
const MIN_LEAD_MIN = 60;

export function nextDepartures(template, { weeks = 4, now = new Date() } = {}) {
  const nowMs = now.getTime();
  const istNow = new Date(nowMs + IST_OFFSET_MIN * MIN);
  // midnight of today in India, as a normal UTC timestamp
  const todayStart =
    Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate()) -
    IST_OFFSET_MIN * MIN;

  const slots = [];
  for (let d = 0; d <= weeks * 7; d++) {
    const dayStart = todayStart + d * DAY;
    const weekday = new Date(dayStart + IST_OFFSET_MIN * MIN).getUTCDay();

    for (const dep of template.departures) {
      if (dep.weekday !== weekday) continue;
      const departureAt = new Date(dayStart + dep.hour * HOUR);
      const cutoffAt = new Date(departureAt.getTime() - template.cutoffHoursBefore * HOUR);
      if (cutoffAt.getTime() < nowMs + MIN_LEAD_MIN * MIN) continue;

      slots.push({
        departureAt,
        cutoffAt,
        estimatedArrivalAt: new Date(departureAt.getTime() + template.transitDays * DAY),
      });
    }
  }
  return slots;
}
