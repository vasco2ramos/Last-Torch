'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { View, PubPlayer } from '../engine/view';
import type { Intent, Item, Room, Fact, Char, Theme } from '../engine/types';
import { SCENES } from '../engine/pace';
import { CFG } from '../engine/config';
import { CHARS, ROOMS, ALL_FACTS } from '../engine/core';
import { tr, factText, factShort, noteText, doorName, placeName, floorName, charName, charText, charGoal, roomName, errorText, bossName, bossText, LANGS, evText, powerName, powerText, itemName, itemText } from '../i18n';
import { HeroPic, Hearts, Gold, Fuse, Sprite, Icon, useClock, useStable } from './bits';
import { markSprite } from '../art/marks';
import { itemSprite } from '../art/items';
import { Scene } from './Scene';
import { shown, secs, steps } from '../art/timeline';

export type Send = (i: Intent) => Promise<string | null>;
const GOAL: Record<Char, number> = { knight: CFG.knight.perHeart, healer: CFG.healer.perHeart, thief: CFG.thief.perRob, scout: CFG.scout.perGuess, merchant: CFG.merchant.perDeal, bard: CFG.bard.perRoom };

export function Phone({ v, send, now, page, peek }: { v: View; send: Send; now: () => number; page?: boolean; peek?: boolean }) {
  useClock(SCENES.includes(v.phase) || v.phase === 'finale' ? 250 : 0);
  const me = v.me!, l = me.lang, t = tr(l), pub = v.players.find(p => p.id === me.id)!, name = (id: string) => v.players.find(p => p.id === id)?.name ?? '';
  const [err, setErr] = useState<string | null>(null);
  const go = async (i: Intent) => { const e = await send(i); setErr(e); if (e) setTimeout(() => setErr(null), 2600); };
  const st = shown(v, now())[me.id], lead = v.leader === me.id && st.alive, hp = useRef(st.hearts);
  useEffect(() => { if (st.hearts < hp.current && page) navigator.vibrate?.([80, 40, 80]); hp.current = st.hearts; }, [st.hearts, page]);
  const g = v.groups.find(x => x.players.includes(me.id)), th: Theme = v.themes[v.floor] ?? 'road';
  const mates = v.players.filter(p => p.alive && g?.players.includes(p.id) && p.id !== me.id), leadName = v.leader ? name(v.leader) : '';
  const key = `${v.phase}-${v.floor}-${v.stop}-${v.boss?.round ?? 0}`;
  const look = (children?: ReactNode) => <><Scene v={v} now={now} /><div className="mid" style={{ margin: 0 }}>{children}</div></>;
  const ReadyBtn = useStable(({ label }: { label?: string }) => <div className="foot"><button className="b go" disabled={me.ready} onClick={() => go({ t: 'ready' })}>{me.ready ? t('readyDone') : label ?? t('ready')}</button></div>);
  const Doors = useStable(({ on, pick, only }: { on: number | null; pick: (i: number) => void; only?: number[] }) => <div className={'doors ' + th}>{Array.from({ length: g!.doors }, (_, i) => <button key={i} className={'b dr' + (on === i ? ' on' : '')} disabled={only && !only.includes(i)} onClick={() => pick(i)}><strong>{i + 1}</strong><span className="small">{doorName(l, th, g!.loc, i)}</span></button>)}</div>);
  const People = useStable(({ list, on, pick, sub, off }: { list: PubPlayer[]; on: string | null; pick: (id: string) => void; sub?: (p: PubPlayer) => ReactNode; off?: (p: PubPlayer) => boolean }) => <div className="ppl">{list.map(p => <button key={p.id} className={'b pp' + (on === p.id ? ' on' : '')} disabled={off?.(p)} onClick={() => pick(p.id)}><HeroPic c={p.char!} k={1.6} /><span>{p.name}</span>{sub?.(p)}</button>)}</div>);

  const Power = useStable(({ on, go }: { on: boolean; go: () => void }) => <button className={'b opt pw' + (on ? ' on' : '')} onClick={go}><b>★ {powerName(l, pub.char!)}</b><small>{powerText(l, pub.char!)} {t('once', { g: CFG.power.glory })}</small></button>);

  const items = me.items.length > 0 && <Items list={me.items} l={l} t={t} />;

  let body: ReactNode = null;
  if (v.phase === 'lobby') body = <>
    <NameField key={pub.name} name={pub.name} go={go} t={t} />
    <h2>{t('pickChar')}</h2>
    <div className="chars">{CHARS.map(c => { const others = v.players.filter(p => p.id !== me.id).map(p => p.char), taken = others.includes(c) && !CHARS.every(k => others.includes(k)); return <button key={c} className={'b pp' + (pub.char === c ? ' on' : '')} disabled={taken} onClick={() => go({ t: 'char', char: c })}><HeroPic c={c} k={2.2} /><span>{charName(l, c)}</span>{taken && <span className="small">{t('taken')}</span>}</button>; })}</div>
    {pub.char && <div className="panel"><b className="gold">{charName(l, pub.char)}</b><p>{charText(l, pub.char)}</p><p><b className="gold">{t('inFights')}: {powerName(l, pub.char)}.</b> {powerText(l, pub.char)}</p><p className="dim small">{charGoal(l, pub.char, GOAL[pub.char])}</p></div>}
    <p className="dim">{t('waitHost')}</p>
    <div className="row foot">{LANGS.map(x => <button key={x.id} className={'b sm' + (l === x.id ? ' on' : '')} style={{ width: 'auto' }} onClick={() => go({ t: 'lang', lang: x.id })}>{x.label}</button>)}</div>
  </>;
  else if (v.phase === 'roles') body = <>
    <h2>{t('loyalty')}</h2><p className="dim">{t('keepSecret')}</p>
    <Secret key={key} label={t('loyalty')} show={t('secretShow')} hide={t('secretHide')} open={peek}>{`${t(me.loyalty === 'servant' ? 'servant' : 'hero')}\n`}<span className="small">{me.loyalty === 'servant' ? t('servantText', { n: CFG.servant.dragonAlive * v.floors, c: CFG.servant.capPerFloor }) : t('heroText', { n: CFG.hero.dragonDead * v.floors })}{me.partners.length > 0 && '\n' + t('partner', { p: me.partners.map(name).join(', ') })}</span></Secret>
    {pub.char && <div className="panel"><div className="row"><HeroPic c={pub.char} k={2} /><b className="gold">{charName(l, pub.char)}</b></div><p>{charText(l, pub.char)}</p><p><b className="gold">{t('inFights')}: {powerName(l, pub.char)}.</b> {powerText(l, pub.char)}</p><p className="dim small">{charGoal(l, pub.char, GOAL[pub.char])}</p></div>}
    <ReadyBtn />
  </>;
  else if (v.phase === 'finale') { const s = secs(v, now()), pos = v.order!.indexOf(me.id) + 1; body = s < 7 && page ? look() : <div className="mid"><HeroPic c={pub.char!} k={4} /><h2 className="gold">{t('place', { n: pos })}</h2><p style={{ fontSize: 44 }}>{pub.glory! + pub.hidden!} {t('glory')}</p><p className="dim">{t(v.dragonDead ? 'dragonDead' : 'dragonWins')}</p><p className="dim">{t('waitAgain')}</p></div>; }
  else if (v.phase === 'scores') body = <><h2>{t('scores')}</h2><div className="lines">{[...v.players].sort((a, b) => b.glory! - a.glory!).map(p => <div key={p.id} className="line"><HeroPic c={p.char!} k={1.4} /><span className={'n' + (p.id === me.id ? ' gold' : '')}>{p.name}</span><b>{p.glory}</b></div>)}</div>{me.loyalty === 'servant' && <Secret key={key} label={t('loyalty')} show={t('secretShow')} hide={t('secretHide')} open={peek}>{t('secretGlory', { n: me.hidden })}</Secret>}<p className="dim">{t('nextLeader')}</p><ReadyBtn /></>;
  else if (v.phase === 'intro') body = look(<><p className="gold">{floorName(l, th)}</p>{lead && <p>{t('youLead')}</p>}</>);
  else if (v.phase === 'reveal' || v.phase === 'bossReveal') { const s = secs(v, now()), mine = steps(v).filter(x => s >= x.at && [x.ev.who, x.ev.to, x.ev.by].includes(me.id) && !['open', 'did', 'power'].includes(x.ev.k)).slice(-4); body = look(<>{mine.map((x, i) => <p key={i} className={x.ev.k === 'hit' || x.ev.k === 'death' ? '' : 'gold'}>{evText(l, x.ev, name)}</p>)}</>); }
  else if (v.phase === 'bossIntro') body = look(<><p className="gold">{bossName(l, v.boss!.kind)}</p><p>{bossText(l, v.boss!.kind)}</p></>);
  else if (!st.alive) body = <div className="mid g"><HeroPic c={pub.char!} k={4} live={false} /><h2>{t('ghost')}</h2>{v.phase === 'act' || v.phase === 'bossPick' ? <><p>{t('ghostBet')}</p><div style={{ width: '100%' }}><People list={v.players.filter(p => p.alive)} on={me.bet} pick={to => go({ t: 'bet', to })} /></div></> : <p>{t(v.floor === v.floors - 1 ? 'ghostLast' : 'ghostWait')}</p>}</div>;
  else if (v.phase === 'shop') body = me.bought ? look(<><p>{t(me.bought.length ? 'bought' : 'boughtNone')}</p>{me.bought.map(i => <div key={i} className="row"><Sprite px={itemSprite(i)} k={3} /><b className="gold">{itemName(l, i)}</b></div>)}<p className="dim">{t('readyDone')}</p></>)
    : <Shop key={key} v={v} gold={pub.gold} full={pub.hearts >= CFG.hearts.max} l={l} go={go} t={t} />;
  else if (v.phase === 'fork') body = <><div><h2>{t('t_fork')}</h2><p className="dim">{t('forkHint')}</p></div><div className="opts">{(['A', 'B'] as const).map(x => { const calm = v.fork!.calm === x; return <button key={x} className={'b opt' + (v.fork!.mine === x ? ' on' : '')} onClick={() => go({ t: 'path', to: x })}><b>{x}: {placeName(l, th, x.toLowerCase() + '1')}</b><small>{t(calm ? 'calm' : 'rich')}. {t(calm ? 'calmT' : 'richT')}</small></button>; })}</div>{v.fork!.mine && <p className="dim">{t('chosen')}</p>}</>;
  else if (v.phase === 'clues' || v.phase === 'talk') {
    const talk = v.phase === 'talk', inc = me.offers.filter(o => o.to === me.id), out = me.offers.find(o => o.from === me.id);
    const servant = me.sight && me.sight.map(x => (me.sight!.length > 1 ? `${t('path')} ${x.group}\n` : '') + x.doors.map((r, i) => `${t('door')} ${i + 1}: ${roomName(l, r)}`).join('\n')).join('\n');
    body = <>
      <div><h2>{placeName(l, th, g!.loc)}</h2><p className="dim">{talk ? t('talkHint') : t('keepSecret')}</p></div>
      <Secret key={key.replace(/^\w+/, '')} label={t('clue')} show={t('secretShow')} hide={t('secretHide')} open={peek}>{me.clue && <><span className="piece"><Sprite px={markSprite(me.clue.mark)} k={6} title="?" /><span>{t('youSaw', { d: me.clue.door + 1 })}</span></span><span className="piece"><Sprite px={markSprite(me.clue.about)} k={6} title="?" /><span><span className="dim small">{t('youKnow')}</span><br />{factText(l, me.clue.fact)}</span></span></>}{servant && <span className="small" style={{ display: 'block', marginTop: 10 }}>{t('sees')}{'\n'}{servant}</span>}</Secret>
      {me.notes.map((n, i) => <p key={i} className="gold">{noteText(l, n)}</p>)}
      {inc.map(o => <div key={o.id} className="panel col"><p>{o.status === 'yes' ? t('promised', { n: o.amt, d: o.door + 1 }) : t('offerIn', { p: name(o.from), n: o.amt, d: o.door + 1 })}</p>{o.status === 'open' && <div className="row"><button className="b go" onClick={() => go({ t: 'answer', id: o.id, yes: true })}>{t('accept')}</button><button className="b" onClick={() => go({ t: 'answer', id: o.id, yes: false })}>{t('decline')}</button></div>}</div>)}
      {items}
      {talk && me.peeks > 0 && <div className="panel col"><b>{t('peekAsk')} <span className="dim small">({me.peeks})</span></b><div className="row">{Array.from({ length: g!.doors }, (_, i) => <button key={i} className="b" onClick={() => go({ t: 'peek', door: i })}>{i + 1}</button>)}</div></div>}
      {talk && pub.char === 'merchant' && (out ? <p className="gold">{t(out.status === 'yes' ? 'offerYes' : out.status === 'no' ? 'offerNo' : 'offerWait', { p: name(out.to) })}</p> : pub.gold < 1 ? <p className="dim">{t('noGold')}</p> : <Offer key={key} v={v} l={l} doors={g!.doors} mates={mates} gold={pub.gold} go={go} People={People} />)}
      {talk && v.hasBots && me.said < 3 && <Say key={me.said} l={l} doors={g!.doors} go={go} />}
      <ReadyBtn />
    </>;
  }
  else if (v.phase === 'vote') { body = <><h2>{t('voteAsk')}</h2>
    {me.offers.filter(o => o.to === me.id && o.status === 'yes').map(o => <p key={o.id} className="gold">{t('promised', { n: o.amt, d: o.door + 1 })}</p>)}
    {me.offers.filter(o => o.to === me.id && o.status === 'open').map(o => <div key={o.id} className="panel col"><p>{t('offerIn', { p: name(o.from), n: o.amt, d: o.door + 1 })}</p><div className="row"><button className="b go" onClick={() => go({ t: 'answer', id: o.id, yes: true })}>{t('accept')}</button><button className="b" onClick={() => go({ t: 'answer', id: o.id, yes: false })}>{t('decline')}</button></div></div>)}
    {me.notes.map((n, i) => <p key={i} className="gold">{noteText(l, n)}</p>)}
    <Doors on={me.vote} pick={d => go({ t: 'vote', door: d })} />
    {(me.seal || me.items.includes('seal')) && <button className={'b opt pw' + (me.seal ? ' on' : '')} aria-pressed={me.seal} onClick={() => go({ t: 'seal', on: !me.seal })}><span className="row"><Sprite px={itemSprite('seal')} k={2} /><b>{t(me.seal ? 'sealOn' : 'sealAsk')}</b></span>{!me.seal && <small>{itemText(l, 'seal')}</small>}</button>}
    {me.vote !== null && <p className="dim">{t('voted', { d: me.vote + 1 })}</p>}
    {me.live && <div className="panel col"><b>{t('bardLive')}</b>{Object.keys(me.live).filter(id => id !== me.id).length ? <div className="ppl">{mates.filter(p => me.live![p.id] !== undefined).map(p => <span key={p.id} className="pp lv"><HeroPic c={p.char!} k={1.4} /><span>{p.name}</span><b className="gold">{me.live![p.id] + 1}</b></span>)}</div> : <p className="dim">{t('bardNone')}</p>}</div>}</>; }
  else if (v.phase === 'tie') body = lead && g!.tied.length ? <><h2>{t('tieAsk')}</h2><Doors on={null} only={g!.tied} pick={d => go({ t: 'tie', door: d })} /></> : look(<><p>{t('tieWait', { p: leadName })}</p></>);
  else if (v.phase === 'tally' || v.phase === 'opening') body = look();
  else if (v.phase === 'act' && me.idle) body = look(<p className="gold">{t('opened', { d: g!.winner! + 1 })}</p>);
  else if (v.phase === 'act') {
    const c = pub.char!, rob = (p: PubPlayer) => Math.round(100 * (p.gold > pub.gold ? CFG.thief.richer : CFG.thief.poorer));
    const heal = [pub, ...mates], tog = (id: string) => go({ t: 'target', to: me.target === id ? null : id });
    body = <><h2>{t('opened', { d: g!.winner! + 1 })}</h2>
      {lead && mates.length > 0 && <div className="col"><div><b className="gold">{t('vanAsk')}</b><p className="dim small">{t('vanHint')}</p></div><People list={mates} on={me.vanguard} pick={to => go({ t: 'vanguard', to })} sub={p => <Hearts n={p.hearts} k={1.4} />} /></div>}
      {!lead && g!.vanguard && <p className="gold">{evText(l, { k: 'vanguard', who: g!.vanguard }, name)}</p>}
      {c === 'knight' && <div className="col"><div><b>{t('shieldAsk')}</b><p className="dim small">{t('shieldHint')} {me.freeHit && t('armorOn')}</p></div><People list={mates} on={me.target} pick={tog} sub={p => <Hearts n={p.hearts} k={1.4} />} /></div>}
      {c === 'healer' && me.uses > 0 && <div className="col"><b>{t('healAsk')} <span className="dim small">{t('usesLeft', { n: me.uses })}</span></b><People list={heal} on={me.target} pick={tog} off={p => p.hearts >= CFG.hearts.max} sub={p => <Hearts n={p.hearts} k={1.4} />} /></div>}
      {c === 'thief' && me.uses > 0 && <div className="col"><b>{t('robAsk')} <span className="dim small">{t('usesLeft', { n: me.uses })}</span></b>{mates.some(p => p.gold > 0) ? <People list={mates} on={me.target} pick={tog} off={p => p.gold < 1} sub={p => <><Gold n={p.gold} k={1.6} />{p.gold > 0 && <small>{t('robOdds', { n: rob(p) })}</small>}</>} /> : <p className="dim">{t('noTarget')}</p>}</div>}
      {c === 'scout' && <div className="col"><b>{t('guessAsk')}</b><div className="opts" style={{ gridTemplateColumns: '1fr 1fr' }}>{ROOMS.map((r: Room) => <button key={r} className={'b' + (me.guess === r ? ' on' : '')} onClick={() => go({ t: 'guess', room: r })}>{roomName(l, r)}</button>)}</div></div>}
      {!lead && (c === 'merchant' || c === 'bard' || ((c === 'healer' || c === 'thief') && me.uses < 1)) && <p className="dim">{t('noAct')}</p>}
      <ReadyBtn label={t('done')} /></>;
  }
  else if (v.phase === 'monster') body = g?.room === 'monster' ? <><Scene v={v} now={now} /><div><h2>{t('fightAsk')}</h2><p className="dim">{t(g.need < 2 ? 'fightNone' : 'fightNeed', { n: g.need })}</p></div><div className="opts"><button className={'b opt' + (me.fight === true && !me.powerOn ? ' on' : '')} onClick={() => go({ t: 'fight', yes: true })}><b>{t('fight')}</b><small>{t('fightT', { a: CFG.monster.allFight })}</small></button><button className={'b opt' + (me.fight === false ? ' on' : '')} onClick={() => go({ t: 'fight', yes: false })}><b>{t('sneak')}</b><small>{t('sneakT', { s: CFG.monster.loneSneak })}</small></button>{(me.power || me.powerOn) && <Power on={me.powerOn} go={() => go({ t: 'power' })} />}</div>{me.fight !== null && <p className="dim">{t('chosen')}</p>}{items}</> : null;
  else if (v.phase === 'camp') body = lead ? <><h2>{t('campAsk')}</h2><div className="opts"><button className="b opt" onClick={() => go({ t: 'camp', pick: 'hearts' })}><Sprite px={Icon.heart} k={4} /><b>{t('campHearts')}</b></button><button className="b opt" onClick={() => go({ t: 'camp', pick: 'gold' })}><Sprite px={Icon.coin} k={4} /><b>{t('campGold')}</b></button></div></> : look(<><p>{t('leaderPicks', { p: leadName })}</p></>);
  else if (v.phase === 'bossPick') body = <><div><h2>{bossName(l, v.boss!.kind)}</h2><p className="dim">{bossText(l, v.boss!.kind)}</p><p>{t('bossAsk', { n: v.boss!.round, m: CFG.boss.rounds })}</p></div><div className="opts">{(['strike', 'strong', 'guard', 'loot'] as const).map(a => <button key={a} className={'b opt' + (me.boss === a ? ' on' : '')} disabled={a === 'strong' && pub.gold < CFG.gold.strongStrike} onClick={() => go({ t: 'boss', act: a })}><b>{t(a)}</b><small>{t((a + 'T') as 'strikeT')}</small></button>)}{(me.power || me.boss === 'power') && <Power on={me.boss === 'power'} go={() => go({ t: 'power' })} />}</div>{me.boss && <p className="dim">{t('chosen')}</p>}{items}</>;
  else if (v.phase === 'spoils') body = lead ? <Spoils v={v} go={go} t={t} /> : look(<><p>{t('leaderPicks', { p: leadName })}</p></>);
  else if (v.phase === 'bank') body = me.bank ? look(<><p>{t('readyDone')}</p></>) : <Bank key={key} pub={pub} go={go} t={t} />;

  return <div className={'phone' + (page ? ' page' : '')} lang={l === 'pt' ? 'pt-PT' : l}>
    <div className="top">{pub.char && <HeroPic c={pub.char} k={1.7} live={st.alive} />}<div className="who"><b>{pub.name}{lead && <span className="gold"> · {t('leader')}</span>}</b>{v.phase !== 'lobby' && <span className="row" style={{ gap: 12 }}><Hearts n={st.hearts} /><Gold n={st.gold} /></span>}</div>{v.phase !== 'lobby' && v.phase !== 'finale' && <div style={{ textAlign: 'right', lineHeight: 1 }}><b style={{ fontSize: 30 }}>{me.glory}</b><span className="dim small">{t('glory')}</span></div>}</div>
    {v.phase !== 'lobby' && v.phase !== 'finale' && <Fuse v={v} now={now} />}
    <main>{v.paused !== null && <p className="gold">{t('paused')}</p>}{body}</main>
    {err && <div className="toast" role="alert">{errorText(l, err)}</div>}
  </div>;
}
function NameField({ name, go, t }: { name: string; go: Go; t: Tt }) {
  const [n, set] = useState(name), ok = n.trim() && n.trim() !== name;
  return <form className="col" style={{ gap: 6 }} onSubmit={e => { e.preventDefault(); if (ok) go({ t: 'name', name: n.trim() }); }}><label className="col" style={{ gap: 6, textAlign: 'left' }}><b style={{ fontSize: 32, alignSelf: 'flex-start' }}>{t('name')}</b><span className="row" style={{ flexWrap: 'nowrap', width: '100%', alignSelf: 'stretch' }}><input className="t" style={{ flex: 1, minWidth: 0 }} value={n} maxLength={12} autoComplete="off" autoCapitalize="words" enterKeyHint="done" onFocus={e => e.target.select()} onChange={e => set(e.target.value)} /><button className="b go" disabled={!ok}>{t('nameSave')}</button></span></label><span className="dim small">{t('nameHint')}</span></form>;
}
function Items({ list, l, t }: { list: Item[]; l: View['lang']; t: Tt }) {
  const [on, set] = useState<Item | null>(null);
  return <div className="items"><span className="dim small">{t('yourItems')}</span><div className="row">{list.map(i => <button key={i} className={'b sm it' + (on === i ? ' on' : '')} aria-expanded={on === i} onClick={() => set(on === i ? null : i)}><Sprite px={itemSprite(i)} k={2} />{itemName(l, i)}</button>)}</div>{on && list.includes(on) && <p className="small">{itemText(l, on)}</p>}</div>;
}
function Shop({ v, gold, full, l, go, t }: { v: View; gold: number; full: boolean; l: View['lang']; go: Go; t: Tt }) {
  const me = v.me!, [m, set] = useState<Item[]>([]), cost = m.reduce((a, i) => a + CFG.items[i], 0), rest = gold - cost;
  return <><div><h2>{t('t_shop')}</h2><p className="dim">{t('shopHint', { n: CFG.shop.perVisit })}</p></div>
    <div className="opts">{v.shop.map(i => { const on = m.includes(i), own = me.items.includes(i), off = !on && (own || m.length >= CFG.shop.perVisit || CFG.items[i] > rest || (i === 'elixir' && full)); return <button key={i} className={'b opt si' + (on ? ' on' : '')} disabled={off} aria-pressed={on} onClick={() => set(on ? m.filter(x => x !== i) : [...m, i])}><Sprite px={itemSprite(i)} k={3} /><span><b>{itemName(l, i)}</b><small>{own ? t('owned') : itemText(l, i)}</small></span><Gold n={CFG.items[i]} /></button>; })}</div>
    <div className="foot stick">{cost > 0 && <p className="dim" style={{ textAlign: 'center', marginBottom: 6 }}>{t('goldLeft', { n: rest })}</p>}<button className="b go" onClick={() => go({ t: 'buy', items: m })}>{cost ? t('buy', { n: cost }) : t('keepGold')}</button></div></>;
}
function Secret({ label, show, hide, children, open }: { label: string; show: string; hide: string; children: ReactNode; open?: boolean }) {
  const [on, set] = useState(false); const vis = on || open;
  useEffect(() => { if (on) { const i = setTimeout(() => set(false), 12000); return () => clearTimeout(i); } }, [on]);
  return <button className={'b secret' + (vis ? '' : ' shut')} aria-expanded={!!vis} onClick={() => set(!on)}><span className="lbl"><span>{label}</span><span>{vis ? hide : ''}</span></span><span className="body">{vis ? children : show}</span></button>;
}
type Go = (i: Intent) => void; type Tt = ReturnType<typeof tr>;
function Offer({ l, doors, mates, gold, go, People }: { v: View; l: View['lang']; doors: number; mates: PubPlayer[]; gold: number; go: Go; People: (p: { list: PubPlayer[]; on: string | null; pick: (id: string) => void }) => ReactNode }) {
  const t = tr(l), [to, setTo] = useState<string | null>(null), [amt, setAmt] = useState(1), [d, setD] = useState(0), mx = Math.min(gold, CFG.merchant.maxOffer);
  return <div className="panel col"><b>{t('offerAsk')}</b>{People({ list: mates, on: to, pick: setTo })}<div className="row"><span className="dim">{t('door')}</span>{Array.from({ length: doors }, (_, i) => <button key={i} className={'b sm' + (d === i ? ' on' : '')} onClick={() => setD(i)}>{i + 1}</button>)}</div><div className="step"><button className="b" aria-label="-" disabled={amt <= 1} onClick={() => setAmt(amt - 1)}>−</button><output className="gold">{amt}</output><button className="b" aria-label="+" disabled={amt >= mx} onClick={() => setAmt(amt + 1)}>+</button><button className="b go sp" disabled={!to} onClick={() => to && go({ t: 'offer', to, amt, door: d })}>{t('offerSend', { n: amt })}</button></div></div>;
}
function Say({ l, doors, go }: { l: View['lang']; doors: number; go: Go }) {
  const t = tr(l), [open, set] = useState(false), [d, setD] = useState(0), [s, setS] = useState<Fact | null>(null);
  if (!open) return <button className="b ghosty" onClick={() => set(true)}>{t('sayAsk')}</button>;
  return <div className="panel col"><div><b>{t('sayAsk')}</b><p className="dim small">{t('sayHint')}</p></div><div className="row"><span className="dim">{t('door')}</span>{Array.from({ length: doors }, (_, i) => <button key={i} className={'b sm' + (d === i ? ' on' : '')} onClick={() => setD(i)}>{i + 1}</button>)}</div><div className="opts" style={{ gridTemplateColumns: '1fr 1fr', gap: 4 }}>{ALL_FACTS.map(x => <button key={x} className={'b sm' + (s === x ? ' on' : '')} onClick={() => setS(x)}>{factShort(l, x)}</button>)}</div><button className="b go" disabled={!s} onClick={() => s && go({ t: 'say', door: d, fact: s })}>{t('say')}</button></div>;
}
function Stepper({ n, set, min, max }: { n: number; set: (n: number) => void; min: number; max: number }) { return <span className="step"><button className="b sm" aria-label="-" disabled={n <= min} onClick={() => set(n - 1)}>−</button><output>{n}</output><button className="b sm" aria-label="+" disabled={n >= max} onClick={() => set(n + 1)}>+</button></span>; }
function Spoils({ v, go, t }: { v: View; go: Go; t: Tt }) {
  const live = v.players.filter(p => p.alive), [m, set] = useState<Record<string, number>>(() => Object.fromEntries(live.map(p => [p.id, 0]))), sum = Object.values(m).reduce((a, b) => a + b, 0), rest = v.pot - sum;
  return <><h2>{t('spoilsAsk', { n: v.pot, m: CFG.spoils.maxEach })}</h2><p className="gold">{t('leftOver', { n: rest })}</p><div className="lines">{live.map(p => <div key={p.id} className="line"><HeroPic c={p.char!} k={1.4} /><span className="n">{p.name}</span><Stepper n={m[p.id]} set={n => set({ ...m, [p.id]: n })} min={0} max={Math.min(CFG.spoils.maxEach, m[p.id] + rest)} /></div>)}</div><div className="foot"><button className="b go" disabled={rest !== 0} onClick={() => go({ t: 'spoils', split: m })}>{t('confirm')}</button></div></>;
}
function Bank({ pub, go, t }: { pub: PubPlayer; go: Go; t: Tt }) {
  const [h, setH] = useState(0), [k, setK] = useState(0), cost = h * CFG.hearts.price, free = pub.gold - cost, keep = Math.min(k, free), bank = free - keep;
  return <><h2>{t('bankAsk')}</h2><div className="lines"><div className="panel line"><span className="n"><b>{t('buyHearts')}</b><br /><span className="dim small">{t('buyT')}</span></span><Stepper n={h} set={setH} min={0} max={Math.min(CFG.hearts.max - pub.hearts, Math.floor(pub.gold / CFG.hearts.price))} /></div><div className="panel line"><span className="n"><b>{t('keep')}</b><br /><span className="dim small">{t('keepT')}</span></span><Stepper n={keep} set={setK} min={0} max={free} /></div><div className="panel line"><span className="n"><b>{t('bankIt')}</b><br /><span className="dim small">{t('bankT')}</span></span><b className="gold" style={{ fontSize: 36 }}>{bank}</b></div></div><div className="foot"><button className="b go" onClick={() => go({ t: 'bank', hearts: h, bank })}>{t('confirm')}</button></div></>;
}
