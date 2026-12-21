const WIB_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function minutesToTime(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function timeToMinutes(time: string): number {
  const [hrsStr = '0', minsStr = '0'] = time.split(':');
  return Number(hrsStr) * 60 + Number(minsStr);
}

export function getTodayDateString(): string {
  return WIB_DATE_FORMATTER.format(new Date());
}

export function getTomorrowDateString(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return WIB_DATE_FORMATTER.format(tomorrow);
}
