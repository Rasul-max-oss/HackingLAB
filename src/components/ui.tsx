"use client";
import { useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import * as L from "lucide-react";
import type { Rarity } from "@/types";
import { RARITY_COLOR } from "@/data/shop";

const ICONS: Record<string, L.LucideIcon> = {
  ShieldCheck: L.ShieldCheck, KeyRound: L.KeyRound, Code2: L.Code, Globe: L.Globe, Terminal: L.Terminal, Search: L.Search, MailWarning: L.MailWarning, Lock: L.Lock,
  LayoutTemplate: L.LayoutTemplate, Bug: L.Bug, Network: L.Network, ClipboardCheck: L.ClipboardCheck, Shield: L.Shield, Wrench: L.Wrench, Flag: L.Flag, Trophy: L.Trophy,
  Footprints: L.Footprints, SquareTerminal: L.SquareTerminal, BookOpen: L.BookOpen, GraduationCap: L.GraduationCap, ShoppingBag: L.ShoppingBag, TrendingUp: L.TrendingUp,
};
export const Icon = ({ name, size = 18, className = "" }: { name: string; size?: number; className?: string }) => { const C = ICONS[name] || L.Circle; return <C size={size} className={className} />; };

const V = { primary: "bg-neon text-black hover:brightness-110 font-semibold", ghost: "bg-white/5 text-zinc-200 hover:bg-white/10 border border-edge", cy: "bg-cy/15 text-cy border border-cy/30 hover:bg-cy/25", danger: "bg-red-500/10 text-red-300 border border-red-500/30 hover:bg-red-500/20" };
export function Btn({ v = "ghost", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { v?: keyof typeof V }) {
  return <button {...p} className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm transition disabled:opacity-40 disabled:cursor-not-allowed ${V[v]} ${className}`} />;
}
export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => <div className={`card ${className}`}>{children}</div>;
export const Badge = ({ children, color = "#38bdf8", className = "" }: { children: ReactNode; color?: string; className?: string }) => <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${className}`} style={{ color, background: color + "1a", border: `1px solid ${color}40` }}>{children}</span>;
export const RarityBadge = ({ r }: { r: Rarity }) => <Badge color={RARITY_COLOR[r]}>{r.toUpperCase()}</Badge>;
export function Bar({ pct, color = "#2eea7b", h = 6 }: { pct: number; color?: string; h?: number }) {
  return <div className="w-full overflow-hidden rounded-full bg-white/5" style={{ height: h }}><div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} /></div>;
}
export function Modal({ children, onClose, wide = false }: { children: ReactNode; onClose?: () => void; wide?: boolean }) {
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}><div className={`pop card max-h-[92vh] w-full overflow-auto ${wide ? "max-w-3xl" : "max-w-md"}`} onClick={(e) => e.stopPropagation()}>{children}</div></div>;
}
export function Tabs({ tabs, value, onChange, className = "" }: { tabs: { id: string; label: ReactNode }[]; value: string; onChange: (v: string) => void; className?: string }) {
  return <div className={`flex flex-wrap gap-1 border-b border-edge ${className}`}>{tabs.map((t) => <button key={t.id} onClick={() => onChange(t.id)} className={`-mb-px border-b-2 px-3 py-2 text-sm transition ${value === t.id ? "border-neon text-white" : "border-transparent text-zinc-400 hover:text-zinc-200"}`}>{t.label}</button>)}</div>;
}
export function Term({ w, d }: { w: string; d: string }) {
  const [o, setO] = useState(false);
  return <span className="relative inline-block"><button type="button" onClick={() => setO(!o)} onMouseEnter={() => setO(true)} onMouseLeave={() => setO(false)} className="border-b border-dashed border-cy font-medium text-cy">{w}</button>{o && <span className="fadein absolute left-0 top-full z-30 mt-1 w-64 rounded-lg border border-cy/30 bg-[#0b1622] p-2.5 text-xs font-normal leading-snug text-zinc-200 shadow-xl">{d}</span>}</span>;
}
/** Разбирает текст с [[термин|определение]] в интерактивные подсказки */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\[\[[^\]]+\]\])/g);
  return <>{parts.map((p, i) => { const m = /^\[\[([^|]+)\|([^\]]+)\]\]$/.exec(p); return m ? <Term key={i} w={m[1]} d={m[2]} /> : <span key={i}>{p}</span>; })}</>;
}
export const H = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => <div className="mb-4"><h1 className="text-xl font-semibold tracking-tight text-white md:text-2xl">{children}</h1>{sub && <p className="mt-1 text-sm text-zinc-400">{sub}</p>}</div>;
export const Stat = ({ label, value, color = "#fff" }: { label: string; value: ReactNode; color?: string }) => <div className="rounded-lg border border-edge bg-black/20 px-3 py-2"><div className="text-[11px] uppercase tracking-wider text-zinc-500">{label}</div><div className="text-lg font-semibold" style={{ color }}>{value}</div></div>;
export const fmtDate = (t: number) => new Date(t).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
