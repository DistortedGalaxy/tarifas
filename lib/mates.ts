// Friends in the game: two drivers who found each other on the road, and see from then on when the other one drives, in which city and with which number. Nothing else goes from one to the other: no name, no word, no address. What somebody calls a friend is for their own eyes (`call`).
// It must not become a way to pester somebody. So whoever has asked once never asks the same one again, unless that one asks them. Whoever is refused, removed or blocked is told nothing. How many somebody can ask in a day is counted, and nobody new to the game can ask at all.
// Whoever brings a new player by a link is something else: lib/friends.ts.
import { sql } from 'drizzle-orm';
import { mates } from '../db/schema';
import { close, played } from './bans';
import type { Id } from './city';
import { db, rows } from './db';
import { count } from './guard';
import type { Tx } from './hours';
import { settled } from './settings';
import { MINOR } from './terms';

export const LAPSE = 14; // days that a request waits for an answer. After that it counts as a no
export const DAILY = 10; // how many drivers one can ask in 24 hours
const OPEN = sql`state = 'asked' and at > now() - ${LAPSE}::int * interval '1 day'`;
type State = (typeof mates.$inferSelect)['state'];
type Row = { id: string; from: string; to: string; state: State; city: Id; fromCab: number; toCab: number; fromSays: string | null; toSays: string | null; open: boolean };
const COLS = sql`id, from_id as "from", to_id as "to", state, city, from_cab as "fromCab", to_cab as "toCab", from_says as "fromSays", to_says as "toSays", (${OPEN}) as open`;

/** Where somebody drives now. */
export type Cab = { city: string; licence: number };
/** says: what this player calls them. */
export type Friend = { id: string; says?: string; was: number; met: string; since: number; now?: Cab };
export type Mates = { asks: { id: string; was: number; met: string; at: number; now?: Cab }[]; friends: Friend[]; blocked: { id: string; says?: string; was: number; met: string }[]; shy: boolean };
/** What the page «Φίλοι» shows. where: who drives now, by their numbers, which stay here. Of whom they have asked and not heard from it says nothing, or they could see that somebody has refused. */
export async function list(player: string, where: Map<string, Cab> = new Map()): Promise<Mates> {
  const [l, [me]] = await Promise.all([
    rows<Row & { at: number; since: number }>(sql`select ${COLS}, (extract(epoch from at) * 1000)::float8 as at, (extract(epoch from since) * 1000)::float8 as since from mates
      where (to_id = ${player} and (state in ('friends', 'blocked') or ${OPEN})) or (from_id = ${player} and state = 'friends') order by coalesce(since, at) desc`),
    rows<{ shy: boolean }>(sql`select shy from players where id = ${player}`),
  ]);
  const of = (r: Row) => { const mine = r.from === player, now = where.get(mine ? r.to : r.from), says = mine ? r.fromSays : r.toSays; return { id: r.id, ...(says && { says }), was: mine ? r.toCab : r.fromCab, met: r.city, ...(now && { now }) }; };
  return {
    asks: l.filter((r) => r.state === 'asked').map((r) => ({ ...of(r), at: r.at })),
    friends: l.filter((r) => r.state === 'friends').map((r) => ({ ...of(r), since: r.since })).sort((a, b) => +!!b.now - +!!a.now),
    blocked: l.filter((r) => r.state === 'blocked').map((r) => { const { now: _, ...is } = of(r); return is; }), // whether these drive is none of their business any more
    shy: !!me?.shy,
  };
}

/** sent: it is on its way, or would be if the other one wanted to hear of it: nobody learns the difference. friends: they are now, or were already. new: they have to bring a passenger to the end of a ride first. quiet: not while they are off the wireless. */
export type Asked = 'sent' | 'friends' | 'new' | 'quiet' | 'enough' | 'off';
/** Somebody asks another driver of the same city. deaf: that one has just muted them. */
export async function ask(player: string, cab: number, whom: { id: string; licence: number; deaf?: boolean }, city: string): Promise<Asked> {
  const { mates: on, quiet } = await settled();
  if (on === 'off') return 'off';
  if (quiet[player] > Date.now()) return 'quiet';
  if (!(await played(player))) return 'new';
  const d = await db(), said = await d.transaction(async (t): Promise<Asked | 'asked' | 'joined'> => {
    const both = await rows<Row>(sql`select ${COLS} from mates where (from_id = ${player} and to_id = ${whom.id}) or (from_id = ${whom.id} and to_id = ${player}) for update`, t);
    const mine = both.find((r) => r.from === player), theirs = both.find((r) => r.from !== player);
    if (both.some((r) => r.state === 'friends')) return 'friends';
    if (theirs?.open) return await join(t, theirs), 'joined'; // both have asked
    if (theirs?.state === 'blocked') await rows(sql`update mates set state = 'no' where id = ${theirs.id}`, t); // they think better of it
    if (mine) return 'sent'; // once, and never again
    const [{ n }] = await rows<{ n: number }>(sql`select count(*)::int as n from mates where from_id = ${player} and at > now() - interval '1 day'`, t);
    if (n >= DAILY) return 'enough';
    const [them] = await rows<{ shy: boolean }>(sql`select shy from players where id = ${whom.id}`, t);
    if (!them || them.shy || quiet[whom.id] === MINOR) return 'sent'; // of a child nobody is told when they play
    const no = whom.deaf || (await close(player, sql`select from_id from mates where to_id = ${whom.id} and state = 'blocked'`, t)); // the second: somebody whom they have blocked may be back in another browser
    const made = await rows(sql`insert into mates (from_id, to_id, state, city, from_cab, to_cab) values (${player}, ${whom.id}, ${no ? 'no' : 'asked'}, ${city}, ${cab}::int, ${whom.licence}::int) on conflict do nothing returning id`, t);
    return made.length && !no ? 'asked' : 'sent';
  });
  if (said === 'asked') return await count({ 'mates:asked': 1 }), 'sent';
  if (said === 'joined') return await count({ 'mates:friends': 1 }), 'friends';
  return said;
}
/** They are friends from now on. One line is enough for both. */
async function join(t: Tx, { id, from, to }: Pick<Row, 'id' | 'from' | 'to'>) {
  await rows(sql`update mates set state = 'friends', since = now() where id = ${id}`, t);
  await rows(sql`delete from mates where from_id = ${to} and to_id = ${from}`, t);
}

export const DOES = ['yes', 'no', 'drop', 'block', 'free'] as const;
/** yes, no: to a request. drop: not friends any more. block: somebody who has asked, or a friend. free: takes that back. The other one is told of none of it but a yes. False if there is nothing by that name that they can do this to. */
export async function answer(player: string, id: string, what: (typeof DOES)[number]): Promise<boolean> {
  const done = await (await db()).transaction(async (t) => {
    const [r] = await rows<Row>(sql`select ${COLS} from mates where id = ${id}::uuid and (from_id = ${player} or to_id = ${player}) for update`, t);
    if (!r) return false;
    const asked = r.open && r.to === player, friends = r.state === 'friends';
    if (what === 'yes') return asked && (await join(t, r), true);
    if (what === 'free') return r.state === 'blocked' && r.to === player && (await rows(sql`update mates set state = 'no', to_says = null where id = ${r.id}`, t), true); // one hears them again, and they still do not ask
    if (what === 'no' ? !asked : what === 'drop' ? !friends : !asked && !friends) return false;
    // from now on the line says that the other one may not ask, also if it was this one who had asked once
    const state = what === 'block' ? 'blocked' : 'no';
    await rows(sql`delete from mates where from_id = ${player} and to_id = ${r.from === player ? r.to : r.from} and state = 'asked'`, t); // what they had asked themselves. That the other one does not want to be asked by them stays
    // what the other one called them goes, and what they called the other one stays only with a block, to know who it is
    const says = what === 'block' ? (r.to === player ? r.toSays : r.fromSays) : null;
    if (r.to === player) await rows(sql`update mates set state = ${state}, since = null, from_says = null, to_says = ${says} where id = ${r.id}`, t);
    else await rows(sql`delete from mates where from_id = ${r.to} and to_id = ${player}`, t), await rows(sql`update mates set state = ${state}, since = null, from_id = to_id, to_id = from_id, from_cab = to_cab, to_cab = from_cab, from_says = null, to_says = ${says}, at = at - interval '1 day' where id = ${r.id}`, t); // a day: they have not asked anybody by it
    return true;
  });
  if (done) await count({ [`mates:${{ yes: 'friends', no: 'no', drop: 'dropped', block: 'blocked', free: 'freed' }[what]}`]: 1 });
  return done;
}
export const LONG = 24; // letters of what one calls a friend
/** What they call a friend, for themselves: the number of a taxi is another one in each shift. The other one is not told, and nobody else sees it. Empty: only the number again. */
export async function call(player: string, id: string, says: string): Promise<boolean> {
  const is = [...says.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, LONG).join('').trim() || null;
  return (await rows(sql`update mates set from_says = case when from_id = ${player} then ${is} else from_says end, to_says = case when to_id = ${player} then ${is} else to_says end
    where id = ${id}::uuid and state = 'friends' and (from_id = ${player} or to_id = ${player}) returning id`)).length > 0;
}
/** Whether nobody can ask them. */
export const hide = (player: string, shy: boolean) => rows(sql`update players set shy = ${shy} where id = ${player}`);

/** What the city has to know of those who are there (server/city.ts). was: as which taxi the first of them knows the second, and says: what they call them. */
export type Circle = { friends: { id: string; of: string; is: string; was: number; since: number; says?: string | null }[]; asks: { of: string; was: number; at: number }[]; blocked: { by: string; whom: string }[] };
export async function circle(here: string[]): Promise<Circle> {
  const { mates: on } = await settled();
  if (!here.length) return { friends: [], asks: [], blocked: [] };
  const all = sql.param(`{${here.join(',')}}`), l = await rows<Row & { at: number; since: number }>(sql`
    select ${COLS}, (extract(epoch from at) * 1000)::float8 as at, (extract(epoch from since) * 1000)::float8 as since from mates
    where (state in ('friends', 'blocked') and from_id = any (${all}::uuid[]) and to_id = any (${all}::uuid[])) or (to_id = any (${all}::uuid[]) and ${OPEN})`);
  const blocked = l.filter((r) => r.state === 'blocked').map((r) => ({ by: r.to, whom: r.from }));
  if (on === 'off') return { friends: [], asks: [], blocked }; // whoever is blocked stays so
  return {
    friends: l.filter((r) => r.state === 'friends').flatMap(({ id, from, to, fromCab, toCab, fromSays, toSays, since }) => [{ id, of: from, is: to, was: toCab, since, says: fromSays }, { id, of: to, is: from, was: fromCab, since, says: toSays }]),
    asks: l.filter((r) => r.state === 'asked').map((r) => ({ of: r.to, was: r.fromCab, at: r.at })),
    blocked,
  };
}

const STRONG: State[] = ['blocked', 'friends', 'no', 'asked'];
/** The same player goes on under another number (lib/moves.ts): their friends go along, and so does everybody who does not want to be asked by them. was: the numbers until now. Where two of them knew the same driver, one line stays, and a block goes before everything else. */
export async function carry(t: Tx, was: string[], to: string) {
  const olds = new Set([...was, to]), now = (id: string) => (olds.has(id) ? to : id), all = sql.param(`{${[...olds].join(',')}}`);
  const l = await rows<Row>(sql`select ${COLS} from mates where from_id = any (${all}::uuid[]) or to_id = any (${all}::uuid[]) order by at for update`, t);
  const best = new Map<string, Row>(), key = (r: Row) => `${now(r.from)} ${now(r.to)}`, back = (r: Row) => `${now(r.to)} ${now(r.from)}`;
  for (const r of l.sort((a, b) => STRONG.indexOf(a.state) - STRONG.indexOf(b.state))) {
    const other = best.get(back(r));
    if (now(r.from) === now(r.to) || best.has(key(r)) || other?.state === 'friends' || (r.state === 'friends' && other?.state === 'blocked')) continue;
    best.set(key(r), r);
  }
  const stay = new Set([...best.values()].map((r) => r.id));
  for (const r of l) if (!stay.has(r.id)) await rows(sql`delete from mates where id = ${r.id}`, t);
  for (const r of best.values()) await rows(sql`update mates set from_id = ${now(r.from)}, to_id = ${now(r.to)} where id = ${r.id}`, t);
  await rows(sql`update players set shy = true where id = ${to} and exists (select from players where id = any (${all}::uuid[]) and shy)`, t);
}
/** For their own copy of what we have. Whoever has not answered them is there as asked, whatever became of it. */
export async function own(player: string) {
  const l = await rows<{ mine: boolean; state: State; cab: number; says: string | null; city: string; at: string; since: string | null }>(sql`
    select from_id = ${player} as mine, state, case when from_id = ${player} then to_cab else from_cab end as cab, case when from_id = ${player} then from_says else to_says end as says, city, at, since from mates where from_id = ${player} or to_id = ${player} order by at`);
  return l.map(({ mine, state, cab, says, ...r }) => ({ taxi: cab, ...(says && { you_call_them: says }), ...r, is: state === 'friends' ? 'friends' : mine ? 'you asked' : { asked: 'asked you', no: 'may not ask you', blocked: 'blocked by you' }[state] }));
}
