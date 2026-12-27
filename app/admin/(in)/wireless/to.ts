// The way to the page of all that was said (said/page.tsx), at what somebody looks for.
import type { Talk } from '@/lib/moderate';

export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';
export const to = (o: Record<string, string | number>) => `/admin/wireless/said?${new URLSearchParams(Object.entries(o).filter(([, v]) => v).map(([k, v]) => [k, String(v)]))}#${o.on ? 'here' : 'log'}`;
/** What everybody said before and after it, in its city: each has a channel of its own. */
export const around = (t: Pick<Talk, 'id' | 'at' | 'city'>) => to({ at: t.at, on: t.id, city: t.city });
