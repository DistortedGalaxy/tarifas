// The way into /admin, and who somebody is in there: a signed cookie for two weeks, for a link that came by email (lib/accounts.ts) or for the one password, ADMIN_PASSWORD.
// An admin may do everything. A reader sees the same pages and changes nothing. That is decided here and in lib/mcp.ts, on the server: what the pages leave out for a reader is only so that nobody presses in vain.
import { createHash, timingSafeEqual } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { DESK, stamp } from './city';
import { rows } from './db';
import { cookie, seal, sign, signed, today, where } from './guard';
import { key, secret } from './keys';

const NAME = 'tarifas_admin', DAYS = 14, TRIES = 8, QUARTER = 900_000;
export type Role = 'admin' | 'reader';
/** Somebody who is in. id: of their account, or null for whoever came with the password, who is an admin. */
export type Me = { id: string | null; email: string | null; role: Role };
const hash = (s: string) => createHash('sha256').update(s).digest();
/** The cookies are tied to the password: a new one signs everybody out. */
const purpose = () => 'admin' + hash(key('ADMIN_PASSWORD')).toString('hex');

/** What Claude was let in with is tied to it in the same way (lib/connect.ts), and to one address of ours. */
export const lock = (what: string) => sign(`lock ${what} ${purpose()}`);

/** Without a password of a decent length nobody gets in at all. */
export const closed = () => key('ADMIN_PASSWORD').length < 10 || !secret();

/** What the cookie of somebody who is in says. id: of their account, or none for the password. */
export const pass = (id?: string, now = Date.now()) => seal(`${now + DAYS * 86400e3}${id ? `-${id}` : ''}`, purpose());
/** Whose it is, or null. The account is looked up every time, so whoever loses it, or gets another role, feels it with the next click. */
export async function whose(cookie: string | undefined): Promise<Me | null> {
  if (closed()) return null;
  const [until, id] = signed(cookie, purpose())?.split('-') || [];
  if (!until || !(+until > Date.now())) return null;
  if (id === undefined) return { id: null, email: null, role: 'admin' };
  return (await rows<Me>(sql`select id, email, role from accounts where id = ${id}`))[0] || null;
}
/** Who asks. For one request it is found out once. */
export const me = cache(async () => whose((await cookies()).get(NAME)?.value)); // the cookies are read first: a build without the password would otherwise freeze these pages as closed
export const isAdmin = async () => (await me())?.role === 'admin';
/** At the top of every action, and of a page that is only for admins. */
export async function requireAdmin() {
  const who = await me();
  if (who?.role !== 'admin') redirect(who ? '/admin' : '/admin/login');
}
/** At the top of every other page: whoever is in may look. */
export async function requireReader(): Promise<Me> {
  return (await me()) || redirect('/admin/login');
}
/** The key under which something about the way in is counted for a quarter of an hour. They all begin like this, and sweep() in lib/guard.ts drops them. */
export const quarterly = (what: string) => `login:${what}:${Math.floor(Date.now() / QUARTER)}`;
/** Counts one more. Whether there were too many already. */
export async function enough(name: string, most: number) {
  const [r] = await rows<{ n: number }>(sql`insert into usage (day, key, n) values (${today}, ${name}, 1) on conflict (day, key) do update set n = usage.n + 1 returning n`);
  return r.n > most;
}
export const SLOWLY = 'Πολλές προσπάθειες. Δοκιμάστε ξανά σε ένα τέταρτο.';
/** Whether somebody tries too often to come in, by whichever way. */
export const eager = (from: Headers) => enough(quarterly(where(from)), TRIES);
/** They are in, and stay so for two weeks. */
export async function welcome(id?: string) {
  (await cookies()).set(NAME, pass(id), { ...cookie, sameSite: 'strict', path: '/admin', maxAge: DAYS * 86400 });
}
export async function signIn(password: string): Promise<string | null> {
  if (closed()) return 'Λείπει ο κωδικός ADMIN_PASSWORD.';
  if (await eager(await headers())) return SLOWLY;
  if (!timingSafeEqual(hash(password), hash(key('ADMIN_PASSWORD')))) return 'Λάθος κωδικός.';
  await welcome();
  return null;
}
/** Goes into a form and comes back with it: made from the cookie of whoever is signed in, so that no other page can have written that form for them. */
export const slip = async (what: string) => sign(`slip ${(await cookies()).get(NAME)?.value} ${what}`);
/** Where to after the login: at most back to the page on which a program waits for an answer. */
export const onward = (to: unknown) => (typeof to === 'string' && /^\/admin\/connect\?ask=[\w.-]+$/.test(to) ? to : '/admin');
/** With this the city lets a page of /admin speak to all drivers. For the next few seconds: it is asked for each time that the button is pressed. */
export const voice = () => stamp(DESK);
export async function signOut() {
  (await cookies()).delete({ name: NAME, path: '/admin' });
}
