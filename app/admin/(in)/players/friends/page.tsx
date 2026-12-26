import type { Metadata } from 'next';
import Link from 'next/link';
import { requireReader } from '@/lib/admin';
import { STEPS, type Step, numbers } from '@/lib/friends';
import { DAILY, settled } from '@/lib/settings';
import { Head } from '../../head';
import { dayName, n1, pick } from '../../say';
import { tabs } from '../tabs';
import { Bring } from './form';

export const metadata: Metadata = { title: 'Φέρτε φίλους' };
const DAYS = [7, 14, 30, 90];
const NAMES: Record<Step, string> = { page: 'Άνοιξαν τη σελίδα', link: 'Πήραν σύνδεσμο', sent: 'Τον έστειλαν', open: 'Τον άνοιξαν', began: 'Οδήγησαν', counted: 'Μετράνε', 'no:home': 'Όχι, δίκτυο του αποστολέα', 'no:network': 'Όχι, τρίτος στο δίκτυο', pass: 'Πάσα' };

/** Three friends for a pass, day by day: from the page to the pass. And its switch. */
export default async function Page({ searchParams }: PageProps<'/admin/players/friends'>) {
  await requireReader();
  const days = pick((await searchParams).days, DAYS, 14), [list, s, more] = await Promise.all([numbers(days), settled(), tabs()]), sum = (k: Step | 'fresh') => list.reduce((n, d) => n + d[k], 0);
  return (
    <>
      <Head title="Παίκτες" more={more}>
        <span className="sign all">Όλες οι πόλεις</span>
        <nav className="pick" aria-label="Διάστημα">{DAYS.map((d) => <Link key={d} href={`/admin/players/friends?days=${d}`} aria-current={d === days ? 'true' : undefined}>{d} μέρες</Link>)}</nav>
      </Head>
      <div className="board">
        <section>
          <header><h2>Φέρτε τρεις φίλους</h2><span className="soft">από τη σελίδα ως το πάσο</span></header>
          {list.length ? <div className="wide"><table>
            <thead><tr><th>Ημέρα</th>{STEPS.map((k) => <th key={k} className="n">{NAMES[k]}</th>)}<th className="n">Όλοι οι νέοι</th></tr></thead>
            <tbody>{list.toReversed().map((d) => <tr key={d.day}><td style={{ whiteSpace: 'nowrap' }}>{dayName(d.day)}</td>{[...STEPS, 'fresh' as const].map((k) => <td key={k} className="n">{n1(d[k])}</td>)}</tr>)}</tbody>
            <tfoot><tr><td>Σύνολο</td>{[...STEPS, 'fresh' as const].map((k) => <td key={k} className="n">{n1(sum(k))}</td>)}</tr></tfoot>
          </table></div> : <p className="soft">Κανείς ακόμα.</p>}
          <p className="under">Σύνδεσμο παίρνει και όποιος στείλει απόδειξη. Μετράει όποιος οδήγησε πάνω από 10 λεπτά και τελείωσε μία κούρσα. Τα πάσα και το κόστος τους είναι στα <Link href="/admin/codes">Πάσα και κωδικοί</Link>.</p>
        </section>
        <Bring key={`${s.friends} ${s.rewards}`} now={s.friends} rewards={s.rewards} most={DAILY} />
      </div>
    </>
  );
}
