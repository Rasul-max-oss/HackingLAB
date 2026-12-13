"use client";
import { useState } from "react";
import { Coins, Lock, Check } from "lucide-react";
import { useGame, buyItem, canBuy, equip, unequip } from "@/store";
import { ITEMS, RARITY_COLOR, SLOT_EMOJI } from "@/data/shop";
import type { Item, ShopCat, Slot } from "@/types";
import { Avatar, type Emotion } from "@/components/character/Avatar";
import { H, Btn, RarityBadge, fmtDate } from "@/components/ui";

const CATS: ("Все" | ShopCat)[] = ["Все", "Одежда", "Причёски", "Лица", "Аксессуары", "Обувь", "Фоны", "Рамки", "Эффекты"];
export default function Shop() {
  const g = useGame(); const [cat, setCat] = useState<(typeof CATS)[number]>("Все"); const [sel, setSel] = useState<Item | null>(null); const [msg, setMsg] = useState(""); const [show, setShow] = useState(false);
  if (!g) return null;
  const list = ITEMS.filter((i) => (cat === "Все" || i.cat === cat) && !(i.price === 0 && !i.grant)); const owned = (i: Item) => g.owned.includes(i.id); const worn = (i: Item) => g.look.slots[i.slot] === i.id;
  const prev = sel ? { ...g.look, slots: { ...g.look.slots, [sel.slot]: sel.id } } : g.look; const err = sel ? canBuy(sel) : null;
  return <div className="space-y-5"><div className="flex flex-wrap items-end justify-between gap-3"><H sub="Cyber Coins зарабатываются за задания, лекции, достижения и CTF. Лутбоксов нет — ты всегда видишь предмет и цену заранее.">Cyber Shop</H><div className="flex items-center gap-2 rounded-xl border border-warn/30 bg-warn/10 px-4 py-2 text-xl font-bold text-warn"><Coins size={20} />{g.coins} CC</div></div>
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]"><div>
      <div className="mb-4 flex flex-wrap gap-1.5">{CATS.map((c) => <button key={c} onClick={() => setCat(c)} className={`rounded-lg px-3 py-1.5 text-sm ${cat === c ? "bg-neon text-black" : "bg-white/5 text-zinc-300 hover:bg-white/10"}`}>{c}</button>)}</div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{list.map((i) => { const e = canBuy(i); return <button key={i.id} onClick={() => { setSel(i); setMsg(""); setShow(false); }} className={`card p-3 text-left transition hover:border-neon/40 ${sel?.id === i.id ? "border-neon" : ""}`}>
        <div className="mb-2 flex h-20 items-center justify-center rounded-lg text-4xl" style={{ background: `linear-gradient(135deg, ${RARITY_COLOR[i.rarity]}22, transparent)`, border: `1px solid ${RARITY_COLOR[i.rarity]}44` }}>{SLOT_EMOJI[i.slot]}</div>
        <div className="flex items-start justify-between gap-2"><div className="text-sm font-medium text-white">{i.name}</div><RarityBadge r={i.rarity} /></div><p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">{i.desc}</p>
        <div className="mt-2 flex items-center justify-between text-sm">{owned(i) ? <span className="flex items-center gap-1 text-neon"><Check size={14} />{worn(i) ? "Надето" : "Куплено"}</span> : i.grant ? <span className="flex items-center gap-1 text-xs text-zinc-400"><Lock size={12} />{i.req?.text}</span> : <span className={`flex items-center gap-1 font-semibold ${e ? "text-zinc-500" : "text-warn"}`}><Coins size={14} />{i.price}</span>}</div></button>; })}</div></div>
      <div className="card h-fit space-y-3 p-4 lg:sticky lg:top-20"><div className="mx-auto w-fit"><Avatar size={170} look={prev} emotion={show ? "happy" : "neutral"} /></div>
        {sel ? <><div><div className="flex items-center justify-between"><div className="text-base font-semibold text-white">{sel.name}</div><RarityBadge r={sel.rarity} /></div><div className="text-xs text-zinc-500">{sel.cat} · {sel.desc}</div>{sel.req && <div className="mt-1 text-xs text-amber-300">Условие: {sel.req.text}</div>}</div>
          {owned(sel) ? (worn(sel) ? <Btn className="w-full" onClick={() => unequip(sel.slot)}>Снять</Btn> : <Btn v="primary" className="w-full" onClick={() => { equip(sel.slot, sel.id); setShow(true); }}>Надеть</Btn>) : <><Btn v="primary" className="w-full" disabled={!!err} onClick={() => { const r = buyItem(sel.id); setMsg(r.msg); }}>{sel.grant ? "Награда за достижение" : `Купить за ${sel.price} CC`}</Btn>{err && <div className="text-center text-xs text-red-300">{err}</div>}</>}
          {msg && <div className="text-center text-xs text-neon">{msg}</div>}</> : <p className="text-center text-sm text-zinc-500">Выбери предмет — он сразу появится на персонаже.</p>}</div></div>
    <div className="card p-4"><div className="mb-2 text-xs uppercase tracking-wider text-zinc-500">История Cyber Coins</div><div className="grid gap-x-8 gap-y-1 text-sm md:grid-cols-2">{g.coinLog.slice(0, 10).map((c, i) => <div key={i} className="flex justify-between border-b border-edge py-1"><span className="truncate text-zinc-300">{c.why}</span><span className={`mono ${c.amount > 0 ? "text-neon" : "text-red-300"}`}>{c.amount > 0 ? "+" : ""}{c.amount} <span className="text-[10px] text-zinc-600">{fmtDate(c.t)}</span></span></div>)}</div></div></div>;
}
