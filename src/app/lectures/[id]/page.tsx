"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Lightbulb, Wrench, FlaskConical, CheckCircle2, XCircle } from "lucide-react";
import { useGame, lectureOpen, lectureRead, lectureQuiz } from "@/store";
import { LECTURES } from "@/data/lectures";
import { topicById } from "@/data/topics";
import { Rich, Btn, Badge, Card } from "@/components/ui";
import { DiagramView } from "@/features/lectures/Diagrams";
import { Avatar } from "@/components/character/Avatar";
import { STATE } from "@/features/lectures/state";
import { say } from "@/engines/character/assistant";

export default function LecturePage() {
  const { id } = useParams<{ id: string }>(); const g = useGame(); const l = LECTURES.find((x) => x.id === id); const end = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false); const [t, setT] = useState(0); const [pick, setPick] = useState<number | null>(null); const [res, setRes] = useState<"ok" | "bad" | null>(null);
  useEffect(() => { if (l) { lectureOpen(l.id); setSeen(false); setT(0); setPick(null); setRes(null); say(`Читай внимательно: тексты короткие. Нажимай на подчёркнутые термины и играй со схемой — в конце будет проверка понимания.`, "happy"); } }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const i = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(i); }, [id]);
  useEffect(() => { const el = end.current; if (!el) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true); }); o.observe(el); return () => o.disconnect(); }, [id, g]);
  useEffect(() => { if (l && seen && t >= 8) lectureRead(l.id); }, [seen, t, l]);
  if (!l || !g) return <div className="text-zinc-400">Лекция не найдена. <Link className="text-cy" href="/lectures">К списку</Link></div>;
  const topic = topicById(l.topic); const st = g.lectures[l.id] || 0; const S = STATE[st]; const idx = LECTURES.findIndex((x) => x.id === l.id); const nx = LECTURES[idx + 1];
  const section = (title: string, icon: React.ReactNode, children: React.ReactNode) => <div className="card p-4"><div className="mb-1 flex items-center gap-1.5 text-xs uppercase tracking-wider text-zinc-500">{icon}{title}</div><div className="text-sm leading-relaxed text-zinc-200">{children}</div></div>;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/lectures" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white"><ChevronLeft size={16} />Все лекции</Link>
      <div className="card flex items-center gap-4 p-5"><div className="hidden shrink-0 sm:block"><Avatar size={70} emotion={st >= 2 ? "happy" : "neutral"} /></div><div className="min-w-0 flex-1"><div className="mono text-[11px] text-zinc-500">ТЕМА {topic.id} · {topic.title.toUpperCase()}</div><h1 className="text-2xl font-semibold text-white">{l.title}</h1><p className="mt-1 text-sm text-zinc-400">{l.intro}</p></div><Badge color={S.c}>{S.t}</Badge></div>
      <DiagramView d={l.diagram} />
      <Card className="space-y-3 p-5">{l.body.map((p, i) => <p key={i} className="text-[15px] leading-relaxed text-zinc-200"><Rich text={p} /></p>)}</Card>
      {section("Пример из жизни", <Lightbulb size={13} />, <Rich text={l.example} />)}
      <div className="grid gap-4 sm:grid-cols-2">{section("Инструменты", <Wrench size={13} />, l.tools)}{section("Интересный факт", <span>✨</span>, l.fact)}</div>
      <Card className="border-neon/30 p-4"><div className="mb-1 text-xs uppercase tracking-wider text-neon">Краткий итог</div><p className="text-sm text-zinc-100">{l.summary}</p></Card>
      <Card className="p-5"><div className="mb-3 text-xs uppercase tracking-wider text-cy">Проверка понимания · +7 XP</div><p className="mb-3 text-sm font-medium text-white">{l.quiz.q}</p>
        <div className="space-y-2">{l.quiz.opts.map((o, i) => <button key={i} onClick={() => { setPick(i); setRes(null); }} className={`block w-full rounded-lg border px-3 py-2 text-left text-sm ${pick === i ? "border-neon bg-neon/10" : "border-edge bg-black/20 hover:border-neon/40"}`}>{o}</button>)}</div>
        <div className="mt-3 flex items-center gap-3"><Btn v="primary" disabled={pick === null} onClick={() => { const ok = pick === l.quiz.ok; setRes(ok ? "ok" : "bad"); if (ok) lectureQuiz(l.id, true); }}>Проверить</Btn>{st === 3 && <Badge color="#fbbf24">награда получена</Badge>}</div>
        {res && <div className={`fadein mt-3 flex gap-2 rounded-lg p-3 text-sm ${res === "ok" ? "bg-neon/10 text-neon" : "bg-red-400/10 text-red-200"}`}>{res === "ok" ? <CheckCircle2 size={18} /> : <XCircle size={18} />}<span>{res === "ok" ? "Верно! " : "Не совсем. Попробуй ещё раз. "}{l.quiz.why}</span></div>}</Card>
      <div ref={end} className="text-center text-xs text-zinc-600">{st >= 2 ? "Лекция засчитана ✔" : seen ? `Дочитай до конца… ещё ${Math.max(0, 8 - t)} сек.` : "Прокрути до конца, чтобы лекция засчиталась"}</div>
      <Card className="flex flex-wrap items-center gap-3 border-cy/30 p-4"><FlaskConical className="text-cy" /><div className="flex-1 text-sm"><div className="text-white">Пора на практику!</div><div className="text-xs text-zinc-400">{topic.lab}: 10 заданий по этой теме</div></div><Link href={`/labs/${topic.labId}`} className="rounded-lg bg-cy/15 px-3 py-2 text-sm text-cy hover:bg-cy/25">В лабораторию</Link><Link href={`/academy/${topic.id}`} className="rounded-lg bg-white/5 px-3 py-2 text-sm text-zinc-200 hover:bg-white/10">К заданиям</Link></Card>
      {nx && <div className="text-right"><Link href={`/lectures/${nx.id}`} className="text-sm text-cy hover:underline">Следующая: {nx.title} →</Link></div>}
    </div>
  );
}
