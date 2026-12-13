"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Circle, ChevronLeft } from "lucide-react";
import { useGame } from "@/store";
import { TOPICS } from "@/data/topics";
import { tasksOfTopic } from "@/data/tasks";
import { LabTool, LAB_CAPTION } from "@/features/labs/LabTool";
import { Avatar } from "@/components/character/Avatar";
import { Badge, Icon } from "@/components/ui";
import { lecturesOfTopic } from "@/data/lectures";

export default function LabPage() {
  const { id } = useParams<{ id: string }>(); const g = useGame(); const t = TOPICS.find((x) => x.labId === id); if (!g) return null;
  if (!t) return <div className="text-zinc-400">Лаборатория не найдена.</div>;
  const tasks = tasksOfTopic(t.id);
  return <div className="space-y-5"><Link href="/labs" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white"><ChevronLeft size={16} />Virtual Labs</Link>
    <div className="card flex flex-wrap items-center gap-4 p-4"><div className="overflow-hidden rounded-lg border border-edge" style={{ width: 56, height: 68 }}><Avatar size={56} emotion="focus" /></div><div className="min-w-0 flex-1"><div className="mono text-[11px] text-zinc-500">LAB {String(t.id).padStart(2, "0")} · {LAB_CAPTION[id]}</div><h1 className="flex items-center gap-2 text-xl font-semibold text-white"><Icon name={t.icon} className="text-cy" />{t.lab}</h1><p className="text-sm text-zinc-400">{t.intro}</p></div><Link href={`/academy/${t.id}`} className="rounded-lg bg-neon px-3 py-2 text-sm font-semibold text-black">Задания темы</Link></div>
    <div><div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-zinc-500"><span>Свободный режим лаборатории</span><span>изменения сохраняются в общей инфраструктуре</span></div><LabTool labId={id} /></div>
    <div><div className="mb-2 text-xs uppercase tracking-wider text-zinc-500">Задания лаборатории</div><div className="grid gap-2 md:grid-cols-2">{tasks.map((k) => <Link key={k.id} href={`/academy/${t.id}/${k.n}`} className="card flex items-center gap-3 p-3 hover:border-neon/40">{g.tasks[k.id]?.done ? <CheckCircle2 size={18} className="text-neon" /> : <Circle size={18} className="text-zinc-600" />}<span className="mono w-5 text-xs text-zinc-500">{k.n}</span><span className="flex-1 truncate text-sm text-zinc-100">{k.title}</span><Badge color="#2eea7b">{k.xp} XP</Badge></Link>)}</div></div>
    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">Теория: {lecturesOfTopic(t.id).map((l) => <Link key={l.id} className="text-cy hover:underline" href={`/lectures/${l.id}`}>{l.title}</Link>)}</div></div>;
}
