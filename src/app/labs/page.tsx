"use client";
import Link from "next/link";
import { useGame } from "@/store";
import { TOPICS } from "@/data/topics";
import { doneIn } from "@/engines/rewards";
import { H, Icon, Bar } from "@/components/ui";
import { AvatarHead } from "@/components/Providers";
import { Terminal, Network, Lock, LayoutTemplate, Code } from "lucide-react";

const PG = [{ k: "linux", t: "Linux Playground", d: "Свободный виртуальный Linux с твоей файловой системой", I: Terminal }, { k: "network", t: "Network Playground", d: "Меняй настройки сети и смотри трассу соединения", I: Network }, { k: "crypto", t: "Crypto Playground", d: "Шифры, хеши и RSA без заданий", I: Lock }, { k: "web", t: "Web Playground", d: "HTML, CSS и JavaScript с предпросмотром", I: LayoutTemplate }, { k: "python", t: "Python Playground", d: "Свободный Python с виртуальными файлами", I: Code }];
export default function Labs() {
  const g = useGame(); if (!g) return null;
  return <div><div className="mb-3 flex items-center gap-3"><AvatarHead size={48} emotion="focus" /><span className="text-xs text-zinc-500">Выбери лабораторию — персонаж отправится с тобой</span></div><H sub="16 лабораторий работают на общей виртуальной инфраструктуре: файлы из Linux видны в Python, логи — в криминалистике, сеть — в аудите.">Virtual Labs</H>
    <div className="mb-8 grid gap-3 md:grid-cols-2 xl:grid-cols-4">{TOPICS.map((t) => <Link key={t.id} href={`/labs/${t.labId}`} className="card p-4 transition hover:border-neon/40"><div className="mb-3 flex items-center justify-between"><div className="rounded-lg bg-cy/10 p-2 text-cy"><Icon name={t.icon} /></div><span className="mono text-[11px] text-zinc-500">LAB {String(t.id).padStart(2, "0")}</span></div><div className="text-sm font-semibold text-white">{t.lab}</div><p className="mt-1 min-h-[32px] text-xs text-zinc-400">{t.desc}</p><div className="mt-3"><Bar pct={doneIn(g, t.id) * 10} /><div className="mt-1 text-[11px] text-zinc-500">{doneIn(g, t.id)}/10 заданий</div></div></Link>)}</div>
    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-400">Playground — свободный режим</h2><p className="mb-3 text-xs text-zinc-500">Те же движки, что и в лабораториях. Без заданий, без наград — можно экспериментировать и сбрасывать среду.</p>
    <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">{PG.map((p) => <Link key={p.k} href={`/playground/${p.k}`} className="card p-4 hover:border-neon/40"><p.I className="mb-2 text-neon" size={22} /><div className="text-sm font-semibold text-white">{p.t}</div><p className="mt-1 text-xs text-zinc-400">{p.d}</p></Link>)}</div></div>;
}
