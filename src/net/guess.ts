import type { View, Me } from '../engine/view';
import type { Intent } from '../engine/types';
// What this phone will look like once the server agrees. Only the player's own choices, never results.
export function guess(v: View, i: Intent): View {
  const m = v.me; if (!m) return v; const me = (x: Partial<Me>): View => ({ ...v, me: { ...m, ...x } });
  switch (i.t) {
    case 'ready': return me({ ready: true });
    case 'vote': return me({ vote: i.door });
    case 'seal': return me({ seal: i.on });
    case 'fight': return me({ fight: i.yes, powerOn: false });
    case 'power': return v.phase === 'bossPick' ? me({ boss: 'power' }) : me({ fight: true, powerOn: true });
    case 'boss': return me({ boss: i.act });
    case 'target': return me({ target: i.to });
    case 'guess': return me({ guess: i.room });
    case 'bet': return me({ bet: i.to });
    case 'vanguard': return me({ vanguard: i.to });
    case 'buy': return me({ bought: i.items });
    case 'path': return v.fork ? { ...v, fork: { ...v.fork, mine: i.to } } : v;
    case 'lang': return { ...me({ lang: i.lang }), lang: i.lang };
    default: return v;
  }
}
