"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, GraduationCap, BookOpen, FlaskConical, Flag, ShoppingBag, UserRound, Coins, Users, LogOut, X, Sparkles } from "lucide-react";
import { initStore, useGame, createProfile, switchProfile, importProfile, logout } from "@/store";
import { readIndex, allProfiles } from "@/engines/save";
import { levelInfo, rankFor, ACHS } from "@/engines/rewards";
import { onGameEvent, emit, type GameEvent } from "@/engines/events";
import { useAssist, say } from "@/engines/character/assistant";
import { nextTask } from "@/data/tasks";
import { Avatar, type Emotion } from "@/components/character/Avatar";
import { Btn, Modal, Bar, Icon, Badge } from "@/components/ui";
import { itemById } from "@/data/shop";

const NAV = [
  { href: "/", label: "Dashboard", I: LayoutDashboard }, { href: "/academy", label: "Academy", I: GraduationCap }, { href: "/lectures", label: "Lectures", I: BookOpen },
  { href: "/labs", label: "Virtual Labs", I: FlaskConical }, { href: "/ctf", label: "CTF Arena", I: Flag }, { href: "/shop", label: "Cyber Shop", I: ShoppingBag }, { href: "/profile", label: "Profile", I: UserRound },
];

export function AvatarHead({ size = 44, emotion = "neutral" as Emotion }) {
  return <div className="shrink-0 overflow-hidden rounded-full border border-edge bg-black/30" style={{ width: size, height: size }}><div style={{ marginLeft: -size * 0.66, marginTop: -size * 0.26 }}><Avatar bare still size={size * 2.2} emotion={emotion} /></div></div>;
}

function ProfileGate() {
  const [name, setName] = useState(""); const [err, setErr] = useState(""); const idx = typeof window !== "undefined" ? readIndex() : { ids: [] as string[] }; const profiles = typeof window !== "undefined" ? allProfiles() : [];
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="fadein w-full max-w-xl">
        <div className="mb-6 text-center"><div className="mono text-xs tracking-[0.4em] text-neon">CYBER · LAB</div><h1 className="mt-2 text-3xl font-semibold text-white">Академия кибербезопасности</h1><p className="mt-2 text-sm text-zinc-400">Создай хакера, пройди 160 практических заданий и стань специалистом.</p></div>
        <div className="card p-5">
          {idx.ids.length > 0 && <div className="mb-5"><div className="mb-2 text-xs uppercase tracking-wider text-zinc-500">Продолжить игру</div><div className="space-y-2">{profiles.map((p) => <button key={p.id} onClick={() => switchProfile(p.id)} className="flex w-full items-center gap-3 rounded-lg border border-edge bg-black/20 p-2 text-left hover:border-neon/50"><AvatarHead size={40} /><div><div className="text-sm font-medium text-white">{p.name}</div><div className="text-xs text-zinc-500">Ур. {levelInfo(p.xp).level} · {rankFor(levelInfo(p.xp).level)}</div></div></button>)}</div></div>}
          <div className="text-xs uppercase tracking-wider text-zinc-500">Новый профиль</div>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim().length < 2) { setErr("Введи имя (от 2 символов)"); return; } createProfile(name); }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя твоего хакера" maxLength={20} className="flex-1 rounded-lg border border-edge bg-black/30 px-3 py-2 text-sm outline-none focus:border-neon" />
            <Btn v="primary" type="submit">Начать</Btn>
          </form>
          {err && <div className="mt-2 text-xs text-red-300">{err}</div>}
          <div className="mt-4 flex items-center justify-between text-xs text-zinc-500"><span>Импорт сохранения (JSON)</span><input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { importProfile(await f.text()); } catch (x) { setErr((x as Error).message); } }} /><Btn onClick={() => fileRef.current?.click()}>Выбрать файл</Btn></div>
          <p className="mt-4 rounded-lg border border-amber-400/20 bg-amber-400/5 p-2.5 text-xs leading-relaxed text-amber-200/80">Прогресс хранится только в этом браузере (localStorage). Преподаватель не видит данные с других устройств — для переноса используй экспорт/импорт JSON в профиле.</p>
        </div>
      </div>
    </div>
  );
}

function Confetti() { return <div className="pointer-events-none absolute inset-0 overflow-hidden">{Array.from({ length: 28 }, (_, i) => <div key={i} className="confetti-piece" style={{ left: `${(i * 37) % 100}%`, background: ["#2eea7b", "#38bdf8", "#fbbf24", "#c084fc"][i % 4], animationDelay: `${(i % 9) * 0.12}s` }} />)}</div>; }

type Scene = { key: number; kind: string; data: any };
function Scenes() {
  const g = useGame(); const [q, setQ] = useState<Scene[]>([]); const buf = useRef<Scene[]>([]); const tm = useRef<ReturnType<typeof setTimeout> | null>(null); const k = useRef(0); const [toast, setToast] = useState<string | null>(null); const router = useRouter();
  useEffect(() => onGameEvent((e: GameEvent) => {
    if (e.type === "lecture") { setToast(`Лекция: +${e.data.xp} XP, +${e.data.coins} CC${e.data.quiz ? " · проверка пройдена" : ""}`); setTimeout(() => setToast(null), 3200); return; }
    if (!["taskDone", "levelUp", "achievement", "purchase", "welcome"].includes(e.type)) return;
    buf.current.push({ key: ++k.current, kind: e.type, data: e.data });
    if (tm.current) clearTimeout(tm.current);
    tm.current = setTimeout(() => { const pr: Record<string, number> = { welcome: 0, taskDone: 0, purchase: 0, levelUp: 1, achievement: 2 }; const b = buf.current.sort((a, c) => pr[a.kind] - pr[c.kind]); buf.current = []; setQ((x) => [...x, ...b]); }, 150);
  }), []);
  useEffect(() => { if (q[0]?.kind === "welcome") { const t = setTimeout(() => setQ((x) => x.slice(1)), 3600); return () => clearTimeout(t); } }, [q]);
  const cur = q[0]; const close = () => setQ((x) => x.slice(1));
  return <>
    {toast && <div className="fadein fixed bottom-20 left-1/2 z-[90] -translate-x-1/2 rounded-full border border-neon/40 bg-[#07130d] px-4 py-2 text-sm text-neon">{toast}</div>}
    {cur && g && (() => {
      const li = levelInfo(g.xp);
      if (cur.kind === "welcome") return <div className="fadein fixed left-1/2 top-4 z-[95] flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-neon/30 bg-[#08140e]/95 p-3 pr-5 shadow-2xl" onClick={close}><Avatar size={64} emotion="happy" look={g.look} bare /><div><div className="text-sm font-semibold text-white">Привет, {g.name}!</div><div className="text-xs text-zinc-400">Уровень {li.level} · {rankFor(li.level)}</div></div></div>;
      if (cur.kind === "taskDone") {
        const { task, first, xp, coins, bonus, replay } = cur.data; const nx = task.ctf ? undefined : nextTask(task.id);
        return <Modal onClose={close}><div className="relative p-6 text-center"><Confetti /><div className="mx-auto w-fit"><Avatar size={120} emotion={replay ? "happy" : "success"} look={g.look} /></div><h2 className="mt-3 text-xl font-semibold text-neon">{replay ? "Снова верно!" : "Задание выполнено!"}</h2><p className="mt-1 text-sm text-zinc-300">{task.title}</p>
          {first ? <div className="mt-4 flex justify-center gap-3"><Badge color="#2eea7b">+{xp} XP</Badge><Badge color="#fbbf24">+{coins} CC</Badge>{bonus > 0 && <Badge color="#c084fc">Бонус +{bonus} XP</Badge>}</div> : <p className="mt-3 text-xs text-zinc-500">Награда за это задание уже получена — повторное прохождение для практики.</p>}
          <Bar pct={li.pct * 100} />
          <div className="mt-1 text-xs text-zinc-500">Уровень {li.level}: {li.into}/{li.need} XP</div>
          <div className="mt-5 flex justify-center gap-2">{nx && <Btn v="primary" onClick={() => { close(); router.push(`/academy/${nx.topic}/${nx.n}`); }}>Следующее задание</Btn>}<Btn onClick={close}>Закрыть</Btn></div></div></Modal>;
      }
      if (cur.kind === "levelUp") return <Modal onClose={close}><div className="relative p-7 text-center"><Confetti /><div className="mx-auto w-fit"><Avatar size={130} emotion="reward" look={g.look} /></div><div className="mono mt-2 text-xs tracking-[0.3em] text-warn">LEVEL UP</div><h2 className="text-3xl font-bold text-white">Уровень {cur.data.level}</h2><p className="mt-1 text-neon">{rankFor(cur.data.level)}</p><p className="mt-2 text-sm text-zinc-400">Поздравляем, {g.name}! Ты стал сильнее.</p><Btn v="primary" className="mt-5" onClick={close}>Продолжить</Btn></div></Modal>;
      if (cur.kind === "achievement") { const a = ACHS.find((x) => x.id === cur.data.id)!; return <Modal onClose={close}><div className="relative p-6 text-center"><Confetti /><div className="mx-auto w-fit"><Avatar size={110} emotion="reward" look={g.look} /></div><div className="mono mt-2 text-xs tracking-[0.3em] text-cy">ДОСТИЖЕНИЕ</div><div className="mx-auto mt-2 flex h-12 w-12 items-center justify-center rounded-full bg-warn/15 text-warn"><Icon name={a.icon} size={24} /></div><h2 className="mt-2 text-lg font-semibold text-white">{a.name}</h2><p className="text-sm text-zinc-400">{a.desc}</p><div className="mt-3"><Badge color="#fbbf24">+{a.coins} CC</Badge></div><Btn v="primary" className="mt-4" onClick={close}>Круто!</Btn></div></Modal>; }
      if (cur.kind === "purchase") { const it = cur.data.item; return <Modal onClose={close}><div className="p-6 text-center"><div className="mx-auto w-fit"><Avatar size={130} emotion="happy" look={g.look} /></div><h2 className="mt-3 text-lg font-semibold text-white">Новый образ!</h2><p className="text-sm text-zinc-300">{it.name} — {itemById(it.id)?.desc}</p><p className="mt-1 text-xs text-zinc-500">Предмет надет и виден во всех разделах платформы.</p><Btn v="primary" className="mt-4" onClick={close}>Отлично</Btn></div></Modal>; }
      return null;
    })()}
  </>;
}

function Assistant() {
  const m = useAssist(); const g = useGame(); const [open, setOpen] = useState(false); const path = usePathname();
  useEffect(() => { if (m) { setOpen(true); const t = setTimeout(() => setOpen(false), 14000); return () => clearTimeout(t); } }, [m]);
  useEffect(() => { setOpen(false); }, [path]);
  if (!g) return null;
  return <div className="fixed bottom-3 right-3 z-[60] flex max-w-[280px] flex-col items-end gap-2">
    {open && m && <div className="fadein rounded-xl border border-neon/25 bg-[#08140e]/95 p-3 text-xs leading-relaxed text-zinc-200 shadow-xl"><div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-neon"><span>Помощник</span><button onClick={() => setOpen(false)} aria-label="Скрыть"><X size={12} /></button></div>{m.text}{m.link && <Link href={m.link.href} className="mt-2 block text-cy underline">{m.link.label}</Link>}</div>}
    <button onClick={() => setOpen(!open)} className="rounded-full ring-1 ring-neon/40 transition hover:ring-neon" aria-label="Помощник"><AvatarHead size={46} emotion={m?.emotion === "happy" ? "happy" : m?.emotion === "focus" ? "focus" : "neutral"} /></button>
  </div>;
}

export function Providers({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false); const g = useGame(); const path = usePathname();
  useEffect(() => { initStore(); setMounted(true); }, []);
  useEffect(() => { if (g && typeof window !== "undefined" && !sessionStorage.getItem("cl_welcomed")) { sessionStorage.setItem("cl_welcomed", "1"); emit({ type: "welcome" }); setTimeout(() => say(`Привет, ${g.name}! Начни с Academy: тема 1, задание 1. Я буду подсказывать по ходу.`, "happy", { href: "/academy/1/1", label: "К первому заданию →" }), 4200); } }, [g]);
  if (!mounted) return <div className="flex min-h-screen items-center justify-center"><div className="mono text-sm text-neon">CYBER LAB · загрузка…</div></div>;
  if (!g) return <ProfileGate />;
  if (path.startsWith("/teacher")) return <>{children}<Scenes /></>;
  const li = levelInfo(g.xp);
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-16 shrink-0 flex-col border-r border-edge bg-[#060b12]/90 md:flex lg:w-56">
        <div className="flex h-14 items-center gap-2 border-b border-edge px-4"><div className="h-2.5 w-2.5 rounded-full bg-neon" style={{ animation: "pulse-ring 2s infinite" }} /><span className="mono hidden text-sm font-semibold tracking-widest text-white lg:block">CYBER LAB</span></div>
        <nav className="flex-1 space-y-1 p-2">{NAV.map(({ href, label, I }) => { const a = href === "/" ? path === "/" : path.startsWith(href); return <Link key={href} href={href} title={label} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${a ? "bg-neon/10 text-neon" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}><I size={18} /><span className="hidden lg:block">{label}</span></Link>; })}</nav>
        <div className="space-y-1 border-t border-edge p-2"><Link href="/teacher" title="Teacher Dashboard" className="flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-zinc-500 hover:bg-white/5 hover:text-white"><Users size={16} /><span className="hidden lg:block">Teacher Dashboard</span></Link><button onClick={logout} title="Сменить профиль" className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs text-zinc-500 hover:bg-white/5 hover:text-white"><LogOut size={16} /><span className="hidden lg:block">Сменить профиль</span></button></div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-edge bg-[#060b12]/85 px-3 backdrop-blur md:px-5">
          <div className="flex gap-1 overflow-x-auto md:hidden">{NAV.map(({ href, I }) => <Link key={href} href={href} className={`rounded-md p-2 ${(href === "/" ? path === "/" : path.startsWith(href)) ? "bg-neon/10 text-neon" : "text-zinc-400"}`}><I size={18} /></Link>)}</div>
          <div className="ml-auto flex items-center gap-4">
            <Link href="/profile" className="flex items-center gap-2.5"><AvatarHead size={36} /><div className="hidden text-right sm:block"><div className="text-xs font-medium text-white">{g.name}</div><div className="text-[11px] text-zinc-500">{rankFor(li.level)}</div></div></Link>
            <div className="hidden w-36 sm:block"><div className="flex justify-between text-[10px] text-zinc-500"><span>LVL {li.level}</span><span>{li.into}/{li.need} XP</span></div><Bar pct={li.pct * 100} /></div>
            <Link href="/shop" className="flex items-center gap-1.5 rounded-lg border border-warn/30 bg-warn/10 px-2.5 py-1 text-sm font-semibold text-warn"><Coins size={15} />{g.coins}</Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-3 md:p-6">{children}</main>
      </div>
      <Scenes /><Assistant />
      <Sparkles className="hidden" />
    </div>
  );
}
