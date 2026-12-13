"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useGame } from "@/store";
import { taskById } from "@/data/tasks";
import { TaskRunner } from "@/features/tasks/TaskRunner";

export default function CtfTask() {
  const { id } = useParams<{ id: string }>(); const g = useGame(); const t = taskById(id);
  if (!g) return null;
  if (!t || !(t.ctf || t.topic === 15)) return <div className="text-zinc-400">Испытание не найдено. <Link className="text-cy" href="/ctf">К арене</Link></div>;
  return <TaskRunner key={t.id} task={{ ...t, ctf: true }} backHref="/ctf" backLabel="CTF Arena" />;
}
