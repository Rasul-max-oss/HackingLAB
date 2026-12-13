"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, RotateCcw } from "lucide-react";
import { LabTool } from "@/features/labs/LabTool";
import { Btn } from "@/components/ui";
import { getFS } from "@/store";

const MAP: Record<string, [string, string]> = { linux: ["linux", "Linux Playground"], network: ["internet", "Network Playground"], crypto: ["crypto", "Crypto Playground"], web: ["webdev", "Web Playground"], python: ["python", "Python Playground"] };
export default function Playground() {
  const { kind } = useParams<{ kind: string }>(); const [k, setK] = useState(0); const m = MAP[kind];
  if (!m) return <div className="text-zinc-400">Режим не найден.</div>;
  const reset = () => { if (kind === "linux" && !confirm("Сбросить всю виртуальную файловую систему к начальному состоянию? Файлы заданий тоже будут удалены.")) return; if (kind === "linux") getFS().reset(); if (kind === "web") { try { localStorage.removeItem("cl.web.pg-web"); } catch { /* */ } } setK(k + 1); };
  return <div className="space-y-4"><Link href="/labs" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white"><ChevronLeft size={16} />Virtual Labs</Link>
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h1 className="text-xl font-semibold text-white">{m[1]}</h1><p className="text-sm text-zinc-400">Свободный режим: экспериментируй без заданий и наград. Используются те же движки, что и в лабораториях.</p></div><Btn onClick={reset}><RotateCcw size={14} />Сбросить среду</Btn></div>
    <LabTool key={k} labId={m[0]} /></div>;
}
