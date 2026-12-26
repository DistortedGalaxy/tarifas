// What a driver has: the one copy that counts. The browser plays with another (src/game/save.js), so that the game needs nobody to answer, and brings us whatever is new in it.
// Who writes is known by a number that each page makes up when it is opened. A browser remembers the last one that we have heard of: if it is not ours, somebody else has written since, and what that browser has is old. Then it gets ours, and not the other way round.
// So a copy of a browser's memory, put back or taken somewhere else, is worth nothing.
import { randomUUID } from 'node:crypto';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { players, saves } from '../db/schema';
import { ITEMS, LONGEST, STREETS, purse, worth } from '../src/game/saved.js';
import { db, rows } from './db';
import { count } from './guard';

/** null: it is gone from there. What is too long to be true is left out, and the rest still counts. */
const text = (most: number) => z.string().max(most).transform((s) => s.replaceAll('\0', '')).nullable().optional().catch(undefined);
const by = (names: string[], most: number) => z.object(Object.fromEntries(names.map((n) => [n, text(most)]))).default({});
/** me: the page that writes. v: those that this browser knows to have written before, itself among them. open: the page has only just been opened, and takes what we have if its own is old. all: this is everything it has, and not only what is new. */
export const Save = z.object({ me: z.uuid(), v: z.array(z.uuid()).max(12), open: z.boolean().default(false), all: z.boolean().default(false), items: by(ITEMS, LONGEST.item), streets: by(STREETS, LONGEST.streets) });
export type Save = z.infer<typeof Save>;
type All = Record<string, string>;
/** v: who has written last, once this is done. take: this is what they have, all of it. moved: because it has gone to another browser. old: the same to a page in the middle of a shift, which cannot take anything. all: we have nothing of theirs and need everything. Without v: there is nothing to keep yet. */
export type Kept = { v?: string; take?: All; moved?: true; old?: true; all?: true };

const SURE = 500, TIMES = 3; // euros that we believe without looking: on 27 Dec 2026, after four days, 9 of 2,727 drivers had more than 200. And how many times what their rides brought
/** Money is what the page says, as long as it could be. More than that stays in that browser, and nobody loses it there: it is only not carried to another. */
async function fair(player: string, items: Save['items']) {
  if (!items.tarifas) return items;
  const has = purse(items.tarifas);
  if (has.money > SURE) {
    const [{ brought }] = await rows<{ brought: number }>(sql`select coalesce(sum(greatest(fare + tip + story - coalesce(cut, 0), 0)), 0)::float8 as brought from rides where player_id = ${player} and outcome = 'paid'`), most = Math.max(SURE, brought * TIMES);
    if (has.money > most) (has.money = Math.round(most)), await count({ 'save:cut': 1 });
  }
  return { ...items, tarifas: JSON.stringify(has) };
}
const some = (l: Record<string, unknown>) => Object.values(l).some((v) => v !== undefined);
const there = (l: Save['items']) => Object.fromEntries(Object.entries(l).filter(([, v]) => typeof v === 'string')) as All;

/** A page brings what is new, or asks whether what it has is still good. */
export async function save(player: string, q: Save): Promise<Kept> {
  const d = await db(), mine = eq(saves.playerId, player), [is] = await d.select({ v: saves.v, moved: saves.moved, now: sql<string | null>`${saves.items}->>'tarifas'`, before: sql<string | null>`${saves.before}->>'tarifas'` }).from(saves).where(mine);
  if (!is) return first(player, q);
  const old = async (): Promise<Kept> => {
    if (!q.open) return { old: true, ...(is.moved && { moved: true }) };
    const [{ v, items, streets, moved }] = await d.select().from(saves).where(mine);
    return { v, take: { ...items, ...streets }, ...(moved && { moved: true }) };
  };
  if (!q.v.includes(is.v)) return old();
  if (!some(q.items) && !some(q.streets)) return { v: is.v };
  const add = (to: typeof saves.items | typeof saves.streets, l: Save['items']) => sql`jsonb_strip_nulls(${to} || ${JSON.stringify(l)}::jsonb)`;
  const has = purse(is.now), anew = q.items.tarifas !== undefined && purse(q.items.tarifas).done < has.done && purse(is.before).done <= has.done; // a new game. What they had stays beside it, unless there is more in what is there already
  const done = await d.update(saves).set({ v: q.me, moved: false, savedAt: sql`now()`, ...(anew && { before: sql`${saves.items}`, beforeAt: sql`now()` }), ...(some(q.items) && { items: add(saves.items, await fair(player, q.items)) }), ...(some(q.streets) && { streets: add(saves.streets, q.streets) }) })
    .where(and(mine, inArray(saves.v, q.v))).returning({ v: saves.v }); // it may have gone to another browser since we looked
  return done.length ? { v: q.me } : old();
}
/** We have nothing by this number. Either they have just begun, or from before we kept it, and then we take it as it is; or their cookie is gone and the rest is not, and then it goes from that number to this one. */
async function first(player: string, q: Save): Promise<Kept> {
  const d = await db();
  if (q.v.length && (await d.transaction(async (t) => {
    const [was] = await t.select({ id: saves.playerId }).from(saves).where(inArray(saves.v, q.v)).limit(1).for('update');
    if (!was) return false;
    await t.insert(players).values({ id: player }).onConflictDoNothing();
    await t.update(saves).set({ playerId: player }).where(eq(saves.playerId, was.id));
    await t.insert(saves).values({ playerId: was.id, v: randomUUID(), moved: true }); // whoever still has that number has nothing any more
    return true;
  }))) return save(player, q);
  const items = there(q.items), streets = there(q.streets);
  if (!q.all) return some(q.items) || some(q.streets) ? { all: true } : {};
  if (!worth({ ...items, ...streets })) return {};
  await d.insert(players).values({ id: player }).onConflictDoNothing();
  const made = await d.insert(saves).values({ playerId: player, v: q.me, items: there(await fair(player, items)), streets }).onConflictDoNothing().returning({ v: saves.v });
  return made.length ? { v: q.me } : save(player, q); // two pages of theirs in the same moment
}
