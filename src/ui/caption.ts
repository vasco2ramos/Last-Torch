import type { View } from '../engine/view';
import { secs, steps, tally } from '../art/timeline';
import { tr, evText } from '../i18n';
// What the scene is saying right now, on the TV and under the picture on phones.
export function caption(v: View, now: number): string {
  const s = secs(v, now), t = tr(v.lang), name = (id: string) => v.players.find(p => p.id === id)?.name ?? '';
  if (v.phase === 'tally') {
    const { list, end } = tally(v), g = v.groups[0]; if (s >= end) return g.winner === null ? t('tieNow') : t('opened', { d: g.winner + 1 });
    const x = list.filter(q => s >= q.at).pop(); return x ? t(g.seals.includes(x.who) ? 'voteTwice' : 'voteFor', { p: name(x.who), d: x.door + 1 }) : '';
  }
  const x = steps(v).filter(q => s >= q.at).pop(); return x && x.ev.k !== 'open' ? evText(v.lang, x.ev, name) : '';
}
