"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Folder, Terminal as TermI, FileText, Settings, Activity, Trash2, Wifi, Volume2, BatteryFull, Power, Minus, Square, X, Plus, LogOut, RotateCw, Search, Home as HomeI } from "lucide-react";
import { TerminalView } from "./TerminalView";
import { FileManager, TextEditor, SettingsApp, SysInfoApp, WALLPAPERS, TRASH } from "./apps";
import { useFsVersion, getFS, useGame, setFlag, setLinuxSession } from "@/store";
import { logEv, emit } from "@/engines/events";
import { HOME, VirtualFS } from "@/engines/filesystem";
import { Avatar } from "@/components/character/Avatar";
import { say } from "@/engines/character/assistant";

type App = "files" | "terminal" | "editor" | "settings" | "sysinfo";
interface Win { id: number; app: App; title: string; x: number; y: number; w: number; h: number; min: boolean; max: boolean; z: number; props?: { path?: string } }
const META: Record<App, { t: string; I: typeof Folder; w: number; h: number; c: string }> = {
  files: { t: "Файлы", I: Folder, w: 640, h: 400, c: "#f59e0b" }, terminal: { t: "Терминал", I: TermI, w: 600, h: 380, c: "#22c55e" }, editor: { t: "Текстовый редактор", I: FileText, w: 520, h: 380, c: "#38bdf8" },
  settings: { t: "Параметры", I: Settings, w: 520, h: 380, c: "#a78bfa" }, sysinfo: { t: "Монитор системы", I: Activity, w: 620, h: 400, c: "#f43f5e" },
};
const BOOT = ["[  OK  ] Загружено ядро Linux 6.8.0-lab", "[  OK  ] Запуск systemd", "[  OK  ] Подключена виртуальная файловая система", "[  OK  ] Запущена сеть eth0 (10.0.0.5)", "[  OK  ] Запущен сервис sshd", "[  OK  ] Запущен cyberlab-agent", "[  OK  ] Готов экран входа"];

export function LinuxDesktop({ height = 620 }: { height?: number }) {
  const g = useGame(); const [phase, setPhase] = useState<"off" | "boot" | "login" | "desktop">("off");
  const [bootN, setBootN] = useState(0); const [user, setUser] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState(false);
  const [wins, setWins] = useState<Win[]>([]); const zc = useRef(10); const idc = useRef(1); const box = useRef<HTMLDivElement>(null); const [now, setNow] = useState(new Date()); const [menu, setMenu] = useState(false); const [dockHint, setDockHint] = useState("");
  useFsVersion(); const fs = getFS();
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const power = () => { logEv("boot"); setPhase("boot"); setBootN(0); setUser(""); setPw(""); setWins([]); setMenu(false); };
  useEffect(() => { if (phase !== "boot") return; if (bootN >= BOOT.length) { const t = setTimeout(() => setPhase("login"), 500); return () => clearTimeout(t); } const t = setTimeout(() => setBootN((n) => n + 1), 380); return () => clearTimeout(t); }, [phase, bootN]);
  useEffect(() => { if (phase === "boot" && bootN === 0) say("Нажимай на значки в доке слева, чтобы запускать приложения. Файлы и терминал работают с одной и той же файловой системой!", "focus"); }, [phase, bootN]);
  const login = () => { if (user.trim() === "student" && pw === "cyberlab") { logEv("login"); setFlag("linux_login"); setLinuxSession(true); setPhase("desktop"); setErr(false); emit({ type: "linuxBoot" }); } else { setErr(true); setPw(""); } };
  const logout = () => { logEv("logout"); setLinuxSession(false); setPhase("login"); setWins([]); setUser(""); setPw(""); setMenu(false); };

  const open = (app: App, props?: Win["props"], title?: string) => {
    logEv("app:" + app);
    setWins((ws) => {
      const m = META[app]; const n = ws.length; const W = box.current?.clientWidth ?? 900; const H = (box.current?.clientHeight ?? height) - 30;
      const w = Math.min(m.w, W - 60); const h = Math.min(m.h, H - 20);
      return [...ws, { id: idc.current++, app, title: title || m.t, x: Math.max(60, 80 + (n % 6) * 28), y: 40 + (n % 6) * 26, w, h, min: false, max: false, z: ++zc.current, props }];
    });
  };
  const focus = (id: number) => setWins((ws) => ws.map((w) => (w.id === id ? { ...w, z: ++zc.current, min: false } : w)));
  const upd = (id: number, p: Partial<Win>) => setWins((ws) => ws.map((w) => (w.id === id ? { ...w, ...p } : w)));
  const dockClick = (app: App, shift: boolean) => {
    const mine = wins.filter((w) => w.app === app);
    if (!mine.length || shift) { open(app); return; }
    const top = [...mine].sort((a, b) => b.z - a.z)[0]; const maxZ = Math.max(...wins.map((w) => w.z));
    if (top.min || top.z < maxZ) focus(top.id); else upd(top.id, { min: true });
  };
  const openFile = (p: string) => open("editor", { path: p }, VirtualFS.split(p)[1]);
  const drag = (e: React.PointerEvent, w: Win, mode: "move" | "size") => {
    if (w.max) return; e.preventDefault(); focus(w.id); const sx = e.clientX; const sy = e.clientY; const o = { ...w };
    const mv = (ev: PointerEvent) => { const dx = ev.clientX - sx; const dy = ev.clientY - sy; if (mode === "move") upd(w.id, { x: Math.max(-o.w + 80, o.x + dx), y: Math.max(0, o.y + dy) }); else upd(w.id, { w: Math.max(300, o.w + dx), h: Math.max(180, o.h + dy) }); };
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
  };

  let desk: [string, boolean][] = []; try { desk = fs.list(HOME + "/Desktop").map(([n, nd]) => [n, nd.t === "d"] as [string, boolean]); } catch { /* */ }
  const wp = WALLPAPERS[g?.settings.wallpaper ?? 0] || WALLPAPERS[0];
  const frame = (children: ReactNode) => <div ref={box} className="relative w-full select-none overflow-hidden rounded-xl border border-edge bg-black" style={{ height }}>{children}</div>;

  if (phase === "off") return frame(<><div className="flex h-full flex-col items-center justify-center gap-4 bg-black"><div className="mono text-xs tracking-[0.4em] text-zinc-500">CYBERLAB · ВИРТУАЛЬНЫЙ КОМПЬЮТЕР</div><button onClick={power} className="flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/50 text-emerald-300 transition hover:bg-emerald-400/10" style={{ animation: "pulse-ring 2s infinite" }} aria-label="Включить"><Power size={34} /></button><div className="text-sm text-zinc-400">Нажми, чтобы включить компьютер</div></div></>);
  if (phase === "boot") return frame(<><div className="relative flex h-full flex-col items-center justify-center bg-[#05080c] p-6">
    <div className="absolute bottom-6 left-6 flex items-end gap-4"><div style={{ animation: "walk 1.6s ease-out both" }}>{g && <Avatar size={96} bare emotion="focus" look={g.look} still />}</div><div className="mb-8 h-20 w-32 rounded-md border-2 border-zinc-600 bg-[#0b1a14]"><div className="m-1 h-[calc(100%-8px)] rounded-sm bg-emerald-400/10" /></div></div>
    <div className="mono text-2xl font-bold tracking-[0.3em] text-white">CYBERLAB<span className="text-emerald-400"> OS</span></div>
    <div className="mt-4 h-1 w-64 overflow-hidden rounded bg-white/10"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${(bootN / BOOT.length) * 100}%` }} /></div>
    <div className="mono mt-4 w-full max-w-md space-y-0.5 text-[11px] text-zinc-400">{BOOT.slice(0, bootN).map((l) => <div key={l}><span className="text-emerald-400">{l.slice(0, 8)}</span>{l.slice(8)}</div>)}</div></div></>);
  if (phase === "login") return frame(<><div className="flex h-full items-center justify-center" style={{ background: wp }}><form onSubmit={(e) => { e.preventDefault(); login(); }} className={`w-72 rounded-2xl border border-white/10 bg-black/50 p-5 text-center backdrop-blur ${err ? "animate-pulse" : ""}`}><div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-2xl">👤</div><div className="mb-3 text-sm text-white">Вход в CyberLab OS</div>
    <input autoFocus value={user} onChange={(e) => setUser(e.target.value)} placeholder="Логин" aria-label="Логин" className="mb-2 w-full rounded-lg bg-white/10 px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-orange-400" />
    <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Пароль" aria-label="Пароль" className="mb-3 w-full rounded-lg bg-white/10 px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-orange-400" />
    <button type="submit" className="w-full rounded-lg bg-orange-500 py-2 text-sm font-semibold text-white hover:bg-orange-400">Войти</button>
    {err && <div className="mt-2 text-xs text-red-300">Ошибка аутентификации. Попробуй ещё раз.</div>}<div className="mt-3 text-[11px] text-zinc-400">Подсказка: логин <b>student</b>, пароль <b>cyberlab</b></div></form></div></>);

  return frame(<>
    <div className="absolute inset-0" style={{ background: wp }} onClick={() => setMenu(false)}>
      <div className="absolute left-14 top-9 grid grid-flow-col grid-rows-5 gap-1">
        {[["Домашняя папка", HOME, HomeI], ["Корзина", TRASH, Trash2]].map(([n, p, I]) => { const Ic = I as typeof HomeI; return <button key={n as string} onDoubleClick={() => open("files", { path: p as string }, n as string)} className="flex w-20 flex-col items-center gap-1 rounded p-1.5 text-center text-[11px] text-white hover:bg-white/10"><Ic size={30} className="text-amber-300" /><span>{n as string}</span></button>; })}
        {desk.map(([n, d]) => <button key={n} onDoubleClick={() => (d ? open("files", { path: HOME + "/Desktop/" + n }, n) : openFile(HOME + "/Desktop/" + n))} className="flex w-20 flex-col items-center gap-1 rounded p-1.5 text-center text-[11px] text-white hover:bg-white/10">{d ? <Folder size={30} className="text-amber-300" /> : <FileText size={30} className="text-sky-200" />}<span className="break-all">{n}</span></button>)}
      </div>
      {wins.map((w) => { const M = META[w.app]; const st = w.max ? { left: 0, top: 0, width: "100%", height: "100%" } : { left: w.x, top: w.y, width: w.w, height: w.h }; return (
        <div key={w.id} onPointerDown={() => focus(w.id)} className="win-shadow absolute flex flex-col overflow-hidden rounded-lg border border-white/10 bg-[#161b24]" style={{ ...st, zIndex: w.z, display: w.min ? "none" : "flex" }}>
          <div onPointerDown={(e) => drag(e, w, "move")} onDoubleClick={() => upd(w.id, { max: !w.max })} className="flex h-8 shrink-0 cursor-move items-center gap-2 bg-[#222a36] px-2.5 text-xs text-zinc-200"><M.I size={13} style={{ color: M.c }} /><span className="truncate">{w.title}</span>
            <div className="ml-auto flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>{w.app === "terminal" && <button title="Новое окно терминала" onClick={() => open("terminal")} className="rounded p-1 hover:bg-white/10"><Plus size={13} /></button>}<button aria-label="Свернуть" onClick={() => upd(w.id, { min: true })} className="rounded p-1 hover:bg-white/10"><Minus size={13} /></button><button aria-label="Развернуть" onClick={() => upd(w.id, { max: !w.max })} className="rounded p-1 hover:bg-white/10"><Square size={11} /></button><button aria-label="Закрыть" onClick={() => setWins((ws) => ws.filter((x) => x.id !== w.id))} className="rounded p-1 hover:bg-red-500"><X size={13} /></button></div></div>
          <div className="min-h-0 flex-1 overflow-hidden">
            {w.app === "files" && <FileManager start={w.props?.path} onOpen={openFile} />}
            {w.app === "terminal" && <TerminalView onExit={() => setWins((ws) => ws.filter((x) => x.id !== w.id))} />}
            {w.app === "editor" && <TextEditor path={w.props?.path} />}
            {w.app === "settings" && <SettingsApp />}{w.app === "sysinfo" && <SysInfoApp />}
          </div>
          {!w.max && <div onPointerDown={(e) => drag(e, w, "size")} className="absolute bottom-0 right-0 h-4 w-4 cursor-nwse-resize" />}
        </div>); })}
    </div>
    <div className="absolute inset-x-0 top-0 z-[500] flex h-7 items-center justify-between bg-black/75 px-3 text-xs text-white backdrop-blur" onClick={(e) => e.stopPropagation()}>
      <button className="flex items-center gap-1 font-medium" onClick={() => setDockHint(dockHint ? "" : "Запускай приложения из дока слева")}><Search size={12} /> Обзор</button>
      <div className="mono">{now.toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "short" })} {now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</div>
      <div className="relative flex items-center gap-3"><span title="Сеть: eth0 10.0.0.5" className="flex items-center gap-1"><Wifi size={13} />10.0.0.5</span><Volume2 size={13} /><span className="flex items-center gap-1"><BatteryFull size={14} />100%</span>
        <button aria-label="Питание" onClick={() => setMenu(!menu)}><Power size={13} /></button>
        {menu && <div className="fadein absolute right-0 top-6 w-44 rounded-lg border border-white/10 bg-[#1b2230] p-1 text-sm shadow-xl"><div className="px-2 py-1 text-[11px] text-zinc-400">student</div><button onClick={logout} className="flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-white/10"><LogOut size={14} />Завершить сеанс</button><button onClick={power} className="flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-white/10"><RotateCw size={14} />Перезагрузить</button><button onClick={() => { setPhase("off"); setWins([]); setMenu(false); setLinuxSession(false); }} className="flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-white/10"><Power size={14} />Выключить</button></div>}</div>
    </div>
    {dockHint && <div className="absolute left-16 top-9 z-[400] rounded bg-black/70 px-2 py-1 text-xs text-white">{dockHint}</div>}
    <div className="absolute bottom-2 left-2 top-9 z-[400] flex w-12 flex-col items-center gap-1.5 rounded-2xl bg-black/50 py-2 backdrop-blur" onClick={(e) => e.stopPropagation()}>
      {(["files", "terminal", "editor", "settings", "sysinfo"] as App[]).map((a) => { const M = META[a]; const run = wins.some((w) => w.app === a); return <button key={a} title={M.t + (a === "terminal" ? " (Shift — новое окно)" : "")} aria-label={M.t} onClick={(e) => dockClick(a, e.shiftKey)} className="relative flex h-9 w-9 items-center justify-center rounded-lg transition hover:scale-110 hover:bg-white/10"><M.I size={20} style={{ color: M.c }} />{run && <span className="absolute -left-1 h-1.5 w-1.5 rounded-full bg-orange-400" />}</button>; })}
      <div className="flex-1" /><button title="Корзина" aria-label="Корзина" onClick={() => open("files", { path: TRASH }, "Корзина")} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10"><Trash2 size={19} className="text-zinc-300" /></button>
    </div>
  </>);
}
