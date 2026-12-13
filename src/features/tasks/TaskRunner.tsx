"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Lightbulb, CheckCircle2, XCircle, RotateCcw, ChevronLeft, Lock, BookOpen, Sparkles } from "lucide-react";
import type { Task } from "@/types";
import { useGame, startTask, recordAttempt, useHintLevel, completeTask, useTeacher } from "@/store";
import { topicById } from "@/data/topics";
import { LECTURES } from "@/data/lectures";
import type { CheckResult } from "@/engines/mission";
import { Avatar, type Emotion } from "@/components/character/Avatar";
import { Btn, Badge, Modal, Card, Icon } from "@/components/ui";
import { say } from "@/engines/character/assistant";
import { TermEnv, PyEnv, AnswerEnv, OrderEnv, MatchEnv, MailEnv, CfgEnv, WebEnv, JsFixEnv, resetTerm, type Bind } from "./envs";

const MOOD: Record<number, string> = { 1: "изучает журнал инцидента", 2: "проверяет защиту аккаунтов", 3: "пишет код за редактором", 4: "изучает схему сети", 5: "работает за виртуальным компьютером", 6: "исследует цифровые следы", 7: "разбирает подозрительную почту", 8: "работает с криптографическими инструментами", 9: "верстает учебный сайт", 10: "анализирует учебный сайт на уязвимости", 11: "изучает сетевой трафик", 12: "проводит аудит инфраструктуры", 13: "изучает настройки защиты", 14: "собирает инструмент безопасности", 15: "участвует в CTF-испытании", 16: "проходит финальную миссию" };

export function TaskRunner({ task, backHref, backLabel }: { task: Task; backHref: string; backLabel: string }) {
  const g = useGame(); const tcfg = useTeacher(); const [res, setRes] = useState<CheckResult | null>(null); const [busy, setBusy] = useState(false); const [rk, setRk] = useState(0); const [card, setCard] = useState(false); const fn = useRef<() => CheckResult | Promise<CheckResult>>(() => ({ ok: false, items: [], msg: "" }));
  const bind: Bind = (f) => { fn.current = f; };
  const prog = g?.tasks[task.id]; const topic = topicById(task.topic); const locked = !task.ctf && tcfg.locked.includes(task.topic); const [shown, setShown] = useState(0);
  useEffect(() => { setRes(null); setRk(0); setShown(g?.tasks[task.id]?.hints ?? 0); if (locked) return; startTask(task.id); const k = "cl.m." + task.id; if (!sessionStorage.getItem(k) && !g?.tasks[task.id]?.done) { sessionStorage.setItem(k, "1"); setCard(true); } say(`Цель: ${task.goal}. ${task.instr}`, "focus"); }, [task.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g) return null;
  if (locked) return <Card className="p-8 text-center"><Lock className="mx-auto mb-3 text-zinc-500" /><div className="text-white">Тема закрыта преподавателем</div><p className="mt-1 text-sm text-zinc-400">Эта тема пока недоступна. Обратись к учителю.</p><Link href="/academy" className="mt-3 inline-block text-cy">← К Academy</Link></Card>;
  const check = async () => {
    setBusy(true); let r: CheckResult; try { r = await fn.current(); } catch (e) { r = { ok: false, items: [], msg: "Ошибка проверки: " + (e as Error).message }; }
    setBusy(false); setRes(r); recordAttempt(task.id, r.ok, r.items.filter((i) => !i.ok).map((i) => i.label).join("; ") || r.msg);
    if (r.ok) completeTask(task); else { const bad = r.items.find((i) => !i.ok); say(bad ? `Пока не получилось: «${bad.label}»${bad.note ? " — " + bad.note : ""}. Загляни в подсказку, если нужно.` : r.msg, "focus"); }
  };
  const reset = () => { setRes(null); if (task.spec.kind === "term") resetTerm(task.spec); if (["py", "web", "jsfix"].includes(task.spec.kind)) { try { ["cl.code.", "cl.web.", "cl.js."].forEach((p) => localStorage.removeItem(p + task.id)); } catch { /* */ } } setRk((x) => x + 1); };
  const reveal = (n: number) => { setShown(Math.max(shown, n)); useHintLevel(task.id, n); say(task.hints[n - 1], "happy"); };
  const emo: Emotion = res?.ok ? "success" : res ? "surprised" : "focus";
  const rel = LECTURES.filter((l) => l.topic === task.topic);
  const sp = task.spec; const env = (() => {
    switch (sp.kind) {
      case "term": return <TermEnv key={rk} task={task} spec={sp} bind={bind} />; case "py": return <PyEnv key={rk} task={task} spec={sp} bind={bind} />; case "answer": return <AnswerEnv key={rk} spec={sp} bind={bind} />;
      case "order": return <OrderEnv key={rk} task={task} spec={sp} bind={bind} />; case "match": return <MatchEnv key={rk} task={task} spec={sp} bind={bind} />; case "mail": return <MailEnv key={rk} spec={sp} bind={bind} />;
      case "cfg": return <CfgEnv key={rk} spec={sp} bind={bind} />; case "web": return <WebEnv key={rk} task={task} spec={sp} bind={bind} />; case "jsfix": return <JsFixEnv key={rk} task={task} spec={sp} bind={bind} />;
    }
  })();
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm"><Link href={backHref} className="flex items-center gap-1 text-zinc-400 hover:text-white"><ChevronLeft size={16} />{backLabel}</Link><span className="text-zinc-600">/</span><span className="text-zinc-400">{topic.lab}</span></div>
      <div className="grid gap-4 lg:grid-cols-[350px_minmax(0,1fr)]">
        <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-4">
            <div className="flex items-start gap-3"><div className="shrink-0 overflow-hidden rounded-lg border border-edge" style={{ width: 64, height: 78 }}><Avatar size={64} emotion={emo} /></div><div className="min-w-0"><div className="mono text-[11px] text-zinc-500">{task.ctf ? "CTF" : `ТЕМА ${task.topic} · ЗАДАНИЕ ${task.n}/10`}</div><h1 className="text-base font-semibold leading-tight text-white">{task.title}</h1><div className="mt-1 flex flex-wrap gap-1.5"><Badge color="#2eea7b">+{task.xp} XP</Badge><Badge color="#fbbf24">+{task.coins} CC</Badge>{prog?.done && <Badge color="#38bdf8">выполнено</Badge>}</div></div></div>
            <p className="mt-2 text-[11px] italic text-zinc-500">Персонаж {MOOD[task.topic]}.</p>
            <div className="mt-3 space-y-2.5 text-sm"><div><div className="text-[11px] uppercase tracking-wider text-zinc-500">Сюжет</div><p className="text-zinc-300">{task.story}</p></div><div><div className="text-[11px] uppercase tracking-wider text-neon">Цель</div><p className="text-white">{task.goal}</p></div><div><div className="text-[11px] uppercase tracking-wider text-zinc-500">Инструкция</div><p className="text-zinc-300">{task.instr}</p></div></div>
          </Card>
          <Card className="p-4">
            <div className="mb-2 flex items-center justify-between"><div className="text-xs uppercase tracking-wider text-zinc-500">Подсказки</div><span className="text-[11px] text-zinc-600">без штрафа к XP</span></div>
            <div className="space-y-2">{[1, 2, 3].map((n) => shown >= n ? <div key={n} className="fadein rounded-lg border border-amber-400/20 bg-amber-400/5 p-2.5 text-xs text-amber-100"><b>Подсказка {n}.</b> {task.hints[n - 1]}</div> : <Btn key={n} disabled={shown < n - 1} onClick={() => reveal(n)} className="w-full !justify-start text-xs"><Lightbulb size={14} />Подсказка {n}: {["куда смотреть", "какой инструмент", "пример действия"][n - 1]}</Btn>)}</div>
          </Card>
          <Card className="p-4">
            <div className="flex gap-2"><Btn v="primary" className="flex-1" onClick={check} disabled={busy}><CheckCircle2 size={16} />{busy ? "Проверяю…" : "Проверить"}</Btn><Btn onClick={reset} title="Сбросить среду"><RotateCcw size={15} /></Btn></div>
            {res && <div className={`fadein mt-3 rounded-lg border p-3 text-sm ${res.ok ? "border-neon/40 bg-neon/5" : "border-red-400/30 bg-red-400/5"}`}>
              <div className={`mb-2 font-medium ${res.ok ? "text-neon" : "text-red-300"}`}>{res.msg}</div>
              <ul className="space-y-1 text-xs">{res.items.map((i, k) => <li key={k} className="flex gap-2">{i.ok ? <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-neon" /> : <XCircle size={14} className="mt-0.5 shrink-0 text-red-400" />}<span className={i.ok ? "text-zinc-300" : "text-zinc-200"}>{i.label}{i.note && <span className="text-zinc-500"> — {i.note}</span>}</span></li>)}</ul>
              {res.ok && <div className="mt-3 border-t border-neon/20 pt-2 text-xs text-zinc-300"><div className="mb-1 flex items-center gap-1 text-neon"><Sparkles size={13} />Почему это верно</div>{task.expl}</div>}
              {!res.ok && prog && prog.attempts >= 2 && shown < 1 && <div className="mt-2 text-xs text-amber-200">Застрял? Открой первую подсказку.</div>}</div>}
            {prog?.done && <div className="mt-2 text-[11px] text-zinc-500">Задание уже выполнено — можно проходить повторно ради практики (награда выдаётся один раз). Попыток: {prog.attempts}.</div>}
          </Card>
          {rel.length > 0 && <Card className="p-3"><div className="mb-1 flex items-center gap-1 text-xs uppercase tracking-wider text-zinc-500"><BookOpen size={13} />Теория по теме</div><div className="space-y-1">{rel.map((l) => <Link key={l.id} href={`/lectures/${l.id}`} className="block text-xs text-cy hover:underline">→ {l.title}</Link>)}</div></Card>}
        </div>
        <div className="min-w-0">{env}</div>
      </div>
      {card && <Modal onClose={() => setCard(false)}><div className="p-6"><div className="flex items-center gap-4"><Avatar size={84} emotion="focus" /><div><div className="mono text-[11px] tracking-widest text-neon">НОВОЕ ЗАДАНИЕ</div><h2 className="text-lg font-semibold text-white">{task.title}</h2><div className="mt-1 flex gap-1.5"><Badge color="#2eea7b">+{task.xp} XP</Badge><Badge color="#fbbf24">+{task.coins} CC</Badge></div></div></div><p className="mt-4 text-sm text-zinc-300">{task.story}</p><div className="mt-3 rounded-lg border border-neon/30 bg-neon/5 p-3 text-sm"><span className="text-neon">Цель: </span>{task.goal}</div><div className="mt-4 flex items-center gap-2 text-xs text-zinc-500"><Icon name={topic.icon} size={14} />{topic.lab}</div><Btn v="primary" className="mt-4 w-full" onClick={() => setCard(false)}>Принять задание</Btn></div></Modal>}
    </div>
  );
}
