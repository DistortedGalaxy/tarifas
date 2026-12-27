// The second way in which passengers speak: our own model (lib/talk/drama.ts) next to ElevenLabs. The game calls them A, ElevenLabs, and B, ours, and says nowhere which is which.
// Every driver has one of them, by their passes (sideOf), and can take the other one in the menu (src/game/taste.js). An admin says with change_settings whether there is a B at all, and where it runs (lib/mcp.ts): that counts within seconds.
// And what came of it (compared), for read_log.
// It stands beside the other settings (lib/settings.ts) and not among them: the city server and the panel have no use for it, and there is a key in the address.
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { settings } from '../db/schema';
import { db, rows } from './db';
import { handy } from './handy';

/** An address as «https://key@host», or nothing. */
export const At = z.string().trim().max(300).refine((s) => !s || (URL.canParse(s) && new URL(s).protocol === 'https:'), 'https://key@host');
/** since: when it was switched on for the first time. It stays when it is off for a while, for it says who has which voice. */
const Trial = z.object({ on: z.boolean(), at: At, since: z.iso.datetime().nullable() });
export type Trial = z.infer<typeof Trial>;
const OFF: Trial = { on: false, at: '', since: null };

export const trial = async (): Promise<Trial> => Trial.catch(OFF).parse((await rows<{ value: unknown }>(sql`select value from settings where key = 'drama'`))[0]?.value);
/** The same for whoever talks: asked for once every few seconds, for all of them. */
export const trying = handy('drama', trial, OFF);
/** Whether there is a B: not without a place where it runs. */
export const runs = ({ on, at }: Trial) => on && !!at;
export async function tryOn(change: Partial<Pick<Trial, 'on' | 'at'>>, now = Date.now()) {
  const value = { ...(await trial()), ...change };
  if (runs(value)) value.since ??= new Date(now).toISOString();
  await (await db()).insert(settings).values({ key: 'drama', value }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: sql`now()` } });
  return value;
}

export type SideOf = 'A' | 'B';
/** What a driver hears who has chosen nothing. Whoever had paid for a pass before there was a B goes on with A, also with the next one they buy. Everybody else who has or had a pass, paid for or given, has B. Without one it is A, as ever. */
export async function sideOf(player: string | null, { since }: Trial): Promise<SideOf> {
  if (!player || !since) return 'A';
  const [{ all, early }] = await rows<{ all: number; early: boolean | null }>(sql`select count(*)::int as all, bool_or(kind = 'paid' and created_at < ${since}::timestamptz) as early from passes where player_id = ${player} and refunded_at is null`);
  return all && !early ? 'B' : 'A';
}

/** Who a driver is, by their passes. */
export const GROUPS = ['bought_before', 'free_code', 'bought_since', 'no_pass'] as const;
export type Group = (typeof GROUPS)[number];
/** What one driver did in one stretch of time. talked: rides in which they said something to the passenger. answers: how often, in all of those. ended: rides after which the shift was over. */
type Row = { player: string; kind: Group; rides: number; talked: number; answers: number; minutes: number; ended: number };
type Sum = Omit<Row, 'player' | 'kind'> & { players: number };
/** b: how many of the rides since then were in B, part: those in either. was: the three days before. more: how much more or less they said in a ride with a conversation than drivers of their kind had before, as a part of it, and between which two numbers that lies with 95 % certainty. */
export type Kind = { kind: Group; now: Sum & { b: number; part: number }; was: Sum; more: [is: number, from: number, to: number] | null };
/** How soon one of the two was heard. wait: ms from the first word that Claude wrote until the voice could be heard, in the middle, and late: for one in ten. silent: answers that nobody heard. */
export type Pace = { model: 'drama' | 'eleven'; heard: number; wait: number | null; late: number | null; silent: number };
/** Who changed from one to the other in the menu. back: those of them who had had enough of it, and are where they began. rides: with how many passengers they had heard the first one until then, in the middle. */
export type Change = { from: SideOf; players: number; back: number; rides: number };
const LEFT = 10, BEFORE = 3; // minutes after which a shift from which nothing comes is over, and days that stand for how it was

/** Drawn anew from the players and not from the rides, for a few of them talk most of the time. */
export function apart(now: Row[], was: Row[], draws = 1000, random = Math.random): Kind['more'] {
  const per = (some: Row[]) => some.reduce((n, r) => n + r.answers, 0) / some.reduce((n, r) => n + r.talked, 0), again = (some: Row[]) => some.map(() => some[Math.floor(random() * some.length)]);
  const [a, b] = [now, was].map((l) => l.filter((r) => r.talked)), is = per(a) / per(b) - 1;
  if (!Number.isFinite(is)) return null;
  const all = Array.from({ length: draws }, () => per(again(a)) / per(again(b)) - 1).sort((x, y) => x - y);
  return [is, all[Math.floor(draws * 0.025)], all[Math.floor(draws * 0.975)]];
}

/** All of it since B was there, or for the last minutes. */
export async function compared({ since }: Trial, minutes: number) {
  const from = sql`greatest(${since ?? new Date().toISOString()}::timestamptz, now() - ${minutes} * interval '1 minute')`, begun = sql`${since ?? new Date().toISOString()}::timestamptz`;
  const done = (a: ReturnType<typeof sql>, b: ReturnType<typeof sql>, late: ReturnType<typeof sql>) => rows<Row & { b: number; part: number }>(sql`
    with who as (select player_id, bool_or(kind = 'paid' and created_at < ${begun}) as early, bool_or(kind = 'paid' and created_at >= ${begun}) as late from passes where player_id is not null and refunded_at is null group by 1),
         r as (select r.*, (select count(*) from answers a where a.ride_id = r.id)::int as said, s.seen_at < now() - ${LEFT} * interval '1 minute' and not exists (select 1 from rides n where n.player_id = r.player_id and n.session_id = r.session_id and n.started_at > r.started_at) as last
               from rides r join sessions s on s.id = r.session_id where r.started_at >= ${a} and r.started_at < ${b})
    select r.player_id::text as player, case when who.early then 'bought_before' when who.late then ${late} when who.player_id is not null then 'free_code' else 'no_pass' end as kind,
           count(*)::int as rides, count(*) filter (where said > 0)::int as talked, sum(said)::int as answers, coalesce(sum(seconds), 0)::float8 / 60 as minutes, count(*) filter (where last)::int as ended,
           count(*) filter (where voice like 'drama %' or voice like 'fell %')::int as b, count(*) filter (where voice like 'drama %' or voice like 'fell %' or voice like 'eleven %')::int as part
    from r left join who on who.player_id = r.player_id group by 1, 2`);
  const [now, was, paces, fell, turns] = await Promise.all([
    done(from, sql`now()`, sql`'bought_since'`), done(sql`${begun} - ${BEFORE} * interval '1 day'`, begun, sql`'free_code'`), // whoever bought later had been given what they had until then
    // what a page says is not to be trusted: only numbers that can be true
    rows<Pace>(sql`
      with a as (select e -> 2 ->> 'model' as model, e -> 2 ? 'unheard' as silent, case when jsonb_typeof(e -> 2 -> 'voice') = 'number' and jsonb_typeof(e -> 2 -> 'first') = 'number' then (e -> 2 ->> 'voice')::float8 - (e -> 2 ->> 'first')::float8 end as ms
                 from logs l, jsonb_array_elements(l.items) e where l.created_at > ${from} and e ->> 1 = 'answer' and e -> 2 ->> 'model' in ('drama', 'eleven'))
      select model, count(ms)::int as heard, percentile_cont(0.5) within group (order by ms) as wait, percentile_cont(0.9) within group (order by ms) as late, count(*) filter (where silent)::int as silent from a where ms is null or ms between 0 and 60000 group by 1`),
    rows<{ why: string; n: number }>(sql`select left(e -> 2 ->> 'fell', 10) as why, count(*)::int as n from logs l, jsonb_array_elements(l.items) e where l.created_at > ${from} and e ->> 1 = 'answer' and e -> 2 ->> 'fell' in ('slow', 'failed', 'rests', 'full', 'off') group by 1`),
    // whoever starts no shift belongs to nobody, and counts by the visit
    rows<{ player: string; to: string; rides: number }>(sql`
      select coalesce(s.player_id, l.visit)::text as player, e -> 2 ->> 'to' as to, case when jsonb_typeof(e -> 2 -> 'rides') = 'number' then least((e -> 2 ->> 'rides')::float8, 1e5)::int else 0 end as rides
      from logs l cross join lateral jsonb_array_elements(l.items) e left join lateral (select player_id from sessions where visit = l.visit limit 1) s on true
      where l.created_at > ${from} and e ->> 1 = 'voices' and e -> 2 ->> 'to' in ('A', 'B') order by l.created_at, (e ->> 0)::float8`),
  ]);
  const sum = (l: Row[], k: Exclude<keyof Row, 'player' | 'kind'> | 'b' | 'part') => l.reduce((n, r) => n + ((r as unknown as Record<string, number>)[k] || 0), 0);
  const all = (l: Row[]): Sum => ({ players: l.length, rides: sum(l, 'rides'), talked: sum(l, 'talked'), answers: sum(l, 'answers'), minutes: sum(l, 'minutes'), ended: sum(l, 'ended') });
  const kinds = GROUPS.map((kind): Kind => {
    const mine = now.filter((r) => r.kind === kind), then = was.filter((r) => r.kind === (kind === 'bought_since' ? 'bought_before' : kind)); // the new ones have no days before that, so those who had paid for theirs stand for them
    return { kind, now: { ...all(mine), b: sum(mine, 'b'), part: sum(mine, 'part') }, was: all(then), more: apart(mine, then) };
  });
  const each = [...Map.groupBy(turns, (t) => t.player).values()], middle = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1] ?? 0;
  const changes = (['A', 'B'] as const).map((side): Change => {
    const mine = each.filter((l) => l[0].to !== side);
    return { from: side, players: mine.length, back: mine.filter((l) => l.at(-1)!.to === side).length, rides: middle(mine.map((l) => l[0].rides)) };
  });
  return { kinds, paces, fell: Object.fromEntries(fell.map((f) => [f.why, f.n])), changes };
}
