"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useGame } from "@/store";
import { taskById } from "@/data/tasks";
import { TaskRunner } from "@/features/tasks/TaskRunner";

export default function TaskPage() {
  const { topic, n } = useParams<{ topic: string; n: string }>(); const g = useGame(); const t = taskById(`${topic}-${n}`);
  if (!g) return null;
  if (!t) return <div className="text-zinc-400">Задание не найдено. <Link className="text-cy" href="/academy">К Academy</Link></div>;
  return <TaskRunner key={t.id} task={t} backHref={`/academy/${topic}`} backLabel={`Тема ${topic}`} />;
}
