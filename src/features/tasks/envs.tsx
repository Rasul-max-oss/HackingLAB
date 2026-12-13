"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Play, RotateCcw, ArrowUp, ArrowDown, FileText, Folder, ChevronRight, ChevronDown } from "lucide-react";
import type { Task, TaskSpec, SeedFile, NetResult } from "@/types";
import { getFS, useFsVersion } from "@/store";
import { runPython } from "@/engines/python";
import { runNet } from "@/engines/network";
import { checkFs, checkAnswers, checkOrder, checkMatch, checkMail, checkRules, checkPython, checkJs, fsIO, runJsFn, sqlInjectable, xssDetected, type CheckResult } from "@/engines/mission";
import { mark, sinceMark } from "@/engines/events";
import { LAB } from "@/data/tasks/helpers";
import { HOME, VirtualFS, type FNode } from "@/engines/filesystem";
import { TerminalView } from "@/features/linux/TerminalView";
import { LinuxDesktop } from "@/features/linux/Desktop";
import { Views, MailClient } from "./views";
import { Btn, Badge } from "@/components/ui";

export type Bind = (f: () => CheckResult | Promise<CheckResult>) => void;
type S<K extends TaskSpec["kind"]> = Extract<TaskSpec, { kind: K }>;

// ---------- Подсветка и редактор кода ----------
const KW: Record<string, string> = {
  py: "def return if elif else for while in not and or is import from as try except finally with pass break continue lambda True False None print",
  js: "function return if else for while const let var new true false null this typeof document window",
  css: "", html: "",
};
function hlCode(code: string, lang: string): ReactNode[] {
  const kw = new Set((KW[lang] || "").split(" "));
  const re = lang === "html" ? /(<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>)/g : lang === "css" ? /(\/\*[\s\S]*?\*\/|[.#]?[\w-]+(?=\s*\{)|[\w-]+(?=\s*:)|#[0-9a-fA-F]{3,8}\b)/g : /(#[^\n]*|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`[^`]*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/g;
  const out: ReactNode[] = []; let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(code))) {
    if (m.index > last) out.push(code.slice(last, m.index)); const t = m[0]; let c = "";
    if (lang === "html") c = t.startsWith("<!--") ? "text-zinc-500" : "text-sky-300"; else if (lang === "css") c = t.startsWith("/*") ? "text-zinc-500" : t.startsWith("#") && /^#[0-9a-f]{3,8}$/i.test(t) ? "text-amber-300" : /^[.#]/.test(t) ? "text-emerald-300" : "text-sky-300";
    else if (t[0] === "#" && lang === "py" || t.startsWith("//")) c = "text-zinc-500"; else if (/^["'`]/.test(t)) c = "text-amber-300"; else if (/^\d/.test(t)) c = "text-fuchsia-300"; else if (kw.has(t)) c = "text-sky-400 font-semibold"; else if (/^[A-Za-z_]/.test(t) && code[m.index + t.length] === "(") c = "text-emerald-300";
    out.push(c ? <span key={i++} className={c}>{t}</span> : t); last = m.index + t.length; if (t.length === 0) re.lastIndex++;
  }
  out.push(code.slice(last)); return out;
}
export function CodeEditor({ value, onChange, lang = "py", height = 300 }: { value: string; onChange: (s: string) => void; lang?: string; height?: number }) {
  const pre = useRef<HTMLPreElement>(null); const nums = useRef<HTMLDivElement>(null); const lines = value.split("\n").length;
  const sync = (e: React.UIEvent<HTMLTextAreaElement>) => { const t = e.currentTarget; if (pre.current) { pre.current.scrollTop = t.scrollTop; pre.current.scrollLeft = t.scrollLeft; } if (nums.current) nums.current.scrollTop = t.scrollTop; };
  const key = (e: React.KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Tab") { e.preventDefault(); const t = e.currentTarget; const s = t.selectionStart; onChange(value.slice(0, s) + "    " + value.slice(t.selectionEnd)); requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 4; }); } };
  const font = "mono text-[13px] leading-[1.55] p-2.5 whitespace-pre"; 
  return <div className="relative flex overflow-hidden rounded-lg border border-edge bg-[#0b1119] focus-within:border-neon/60" style={{ height }}>
    <div ref={nums} className="mono w-9 shrink-0 select-none overflow-hidden border-r border-edge bg-black/30 py-2.5 pr-1.5 text-right text-[13px] leading-[1.55] text-zinc-600">{Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}</div>
    <div className="relative flex-1"><pre ref={pre} aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden text-zinc-200 ${font}`}>{hlCode(value, lang)}{"\n"}</pre>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} onScroll={sync} onKeyDown={key} spellCheck={false} aria-label="Редактор кода" className={`absolute inset-0 h-full w-full resize-none overflow-auto bg-transparent text-transparent caret-white outline-none ${font}`} /></div></div>;
}

// ---------- Файловое дерево ----------
function Tree({ path, depth = 0 }: { path: string; depth?: number }) {
  const fs = getFS(); const [open, setOpen] = useState<Record<string, boolean>>({ [HOME]: true, [LAB.slice(0, -1)]: true });
  let ents: [string, FNode][] = []; try { ents = fs.list(path).filter(([n]) => depth > 0 || ["lab", "Desktop", "Documents"].includes(n) || !n.startsWith(".")); } catch { return null; }
  return <ul className="text-[12px]">{ents.slice(0, 60).map(([n, nd]) => { const p = (path === "/" ? "" : path) + "/" + n; const o = open[p]; return <li key={p}><button onClick={() => nd.t === "d" && setOpen({ ...open, [p]: !o })} className="flex w-full items-center gap-1 rounded px-1 py-0.5 text-left hover:bg-white/5" style={{ paddingLeft: depth * 12 + 4 }}>{nd.t === "d" ? (o ? <ChevronDown size={12} /> : <ChevronRight size={12} />) : <span className="w-3" />}{nd.t === "d" ? <Folder size={13} className="text-amber-400" /> : <FileText size={13} className={nd.m & 0o111 ? "text-emerald-400" : "text-sky-300"} />}<span className="mono truncate">{n}</span></button>{nd.t === "d" && o && <Tree path={p} depth={depth + 1} />}</li>; })}</ul>;
}
export function FileTree() { useFsVersion(); return <div className="max-h-[380px] overflow-auto"><div className="mb-1 text-[11px] uppercase tracking-wider text-zinc-500">Файловая система (~)</div><Tree path={HOME} /></div>; }

export function seedTask(files: SeedFile[] | undefined, force = false) {
  if (!files?.length) return; const fs = getFS(); const by = new Map<string, SeedFile[]>();
  for (const f of files) { const p = f.p.startsWith("/") ? f.p : LAB + f.p; const rel = p.startsWith(LAB) ? p.slice(LAB.length) : null; const top = rel ? LAB + rel.split("/")[0] : p; const arr = by.get(top) || []; arr.push({ ...f, p }); by.set(top, arr); }
  by.forEach((fl, top) => { if (force) { const sub = fl.filter((f) => f.p !== top).map((f) => ({ ...f, p: f.p.slice(top.length) })); fs.reseed(top, sub); return; } const miss = fl.filter((f) => !fs.exists(f.p)); if (miss.length) fs.seed(miss, ""); });
}

// ---------- Терминал / рабочий стол ----------
export function TermEnv({ spec, bind }: { task: Task; spec: S<"term">; bind: Bind }) {
  const m = useRef(mark()); const [seeded, setSeeded] = useState(false); const fs = getFS();
  useEffect(() => { seedTask(spec.seed); m.current = mark(); setSeeded(true); }, [spec]);
  bind(() => checkFs(spec.checks, { fs, ...sinceMark(m.current) }));
  if (!seeded) return null;
  return spec.desk ? <LinuxDesktop height={560} /> : <div className="grid gap-3 lg:grid-cols-[1fr_220px]"><div className="h-[420px] overflow-hidden rounded-lg border border-edge"><TerminalView /></div><div className="rounded-lg border border-edge bg-black/30 p-2"><FileTree /></div></div>;
}
export const resetTerm = (spec: S<"term">) => seedTask(spec.seed, true);

// ---------- Python ----------
export function PyEnv({ task, spec, bind }: { task: Task; spec: S<"py">; bind: Bind }) {
  const key = "cl.code." + task.id; const [code, setCode] = useState(spec.starter); const [out, setOut] = useState(""); const [err, setErr] = useState<string | null>(null); const [inputs, setInputs] = useState(""); const m = useRef(mark()); const fs = getFS();
  useEffect(() => { try { const s = localStorage.getItem(key); if (s) setCode(s); } catch { /* */ } seedTask(spec.files as SeedFile[] | undefined); m.current = mark(); }, [key, spec]);
  useEffect(() => { try { localStorage.setItem(key, code); } catch { /* */ } }, [code, key]);
  const run = () => { if (spec.files) fs.seed(spec.files, ""); const r = runPython(code, fsIO(fs), inputs ? inputs.split("\n") : []); setOut(r.out); setErr(r.err); };
  bind(() => checkPython(spec, code, fs, sinceMark(m.current)));
  return <div className="space-y-2"><CodeEditor value={code} onChange={setCode} lang="py" height={300} />
    <div className="flex flex-wrap items-center gap-2"><Btn v="primary" onClick={run}><Play size={14} />Запустить</Btn><Btn onClick={() => { setCode(spec.starter); setOut(""); setErr(null); }}><RotateCcw size={14} />Начальный код</Btn><input value={inputs} onChange={(e) => setInputs(e.target.value)} placeholder="Ввод для input() (по строке через \n)" className="mono min-w-[160px] flex-1 rounded-lg border border-edge bg-black/40 px-2 py-1.5 text-xs outline-none" /></div>
    <div className="mono min-h-[110px] whitespace-pre-wrap rounded-lg border border-edge bg-black/50 p-3 text-[13px]"><div className="mb-1 text-[11px] uppercase tracking-wider text-zinc-500">Консоль</div><span className="text-zinc-200">{out}</span>{err && <span className="text-red-400">{err}</span>}{!out && !err && <span className="text-zinc-600">Нажми «Запустить»</span>}</div></div>;
}
export function PyPlayground() {
  const [code, setCode] = useState("# Python Playground — пиши любой учебный код\nname = input('Имя: ')\nfor i in range(3):\n    print(f'Привет, {name}! #{i + 1}')\n\nwith open('/home/student/playground.txt', 'w') as f:\n    f.write('Файл создан из Python!')\nprint(open('/home/student/playground.txt').read())\n");
  const [out, setOut] = useState(""); const [err, setErr] = useState<string | null>(null); const [inp, setInp] = useState("Агент"); const fs = getFS();
  return <div className="space-y-2"><CodeEditor value={code} onChange={setCode} height={320} /><div className="flex flex-wrap gap-2"><Btn v="primary" onClick={() => { const r = runPython(code, fsIO(fs), inp.split("\n")); setOut(r.out); setErr(r.err); }}><Play size={14} />Запустить</Btn><input value={inp} onChange={(e) => setInp(e.target.value)} placeholder="Ввод для input()" className="mono flex-1 rounded-lg border border-edge bg-black/40 px-2 py-1.5 text-xs" /></div><div className="mono min-h-[110px] whitespace-pre-wrap rounded-lg border border-edge bg-black/50 p-3 text-[13px]">{out}<span className="text-red-400">{err}</span></div></div>;
}

// ---------- Ответы на вопросы ----------
export function AnswerEnv({ spec, bind }: { spec: S<"answer">; bind: Bind }) {
  const [a, setA] = useState<string[]>(spec.qs.map(() => ""));
  bind(() => checkAnswers(spec.qs, a));
  return <div className="space-y-4"><Views views={spec.views} />
    <div className="card space-y-3 p-4"><div className="text-xs uppercase tracking-wider text-zinc-500">Ответы</div>{spec.qs.map((q, i) => <label key={i} className="block"><span className="text-sm text-zinc-200">{i + 1}. {q.q}</span><input value={a[i]} onChange={(e) => setA(a.map((x, j) => (j === i ? e.target.value : x)))} placeholder={q.ph || "Твой ответ"} className="mono mt-1 w-full rounded-lg border border-edge bg-black/40 px-3 py-2 text-sm outline-none focus:border-neon" /></label>)}</div></div>;
}

// ---------- Порядок ----------
const shuffle = <T,>(arr: T[], seed: string): T[] => { let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0; const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) & 0x7fffffff; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } if (a.every((x, i) => x === arr[i])) a.push(a.shift()!); return a; };
export function OrderEnv({ task, spec, bind }: { task: Task; spec: S<"order">; bind: Bind }) {
  const [items, setItems] = useState(() => shuffle(spec.items, task.id)); const [drag, setDrag] = useState<number | null>(null);
  const mv = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= items.length) return; const n = [...items]; [n[i], n[j]] = [n[j], n[i]]; setItems(n); };
  bind(() => checkOrder(spec.items, items));
  return <div className="space-y-2"><div className="text-sm text-zinc-400">Перетаскивай элементы мышью или двигай стрелками.</div>{items.map((it, i) => <div key={it} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag === null) return; const n = [...items]; const [x] = n.splice(drag, 1); n.splice(i, 0, x); setItems(n); setDrag(null); }} className="flex cursor-grab items-center gap-3 rounded-lg border border-edge bg-black/30 p-3 text-sm active:cursor-grabbing"><span className="mono w-6 text-center text-xs text-zinc-500">{i + 1}</span><span className="flex-1">{it}</span><button onClick={() => mv(i, -1)} aria-label="Выше" className="rounded p-1 hover:bg-white/10"><ArrowUp size={15} /></button><button onClick={() => mv(i, 1)} aria-label="Ниже" className="rounded p-1 hover:bg-white/10"><ArrowDown size={15} /></button></div>)}</div>;
}
// ---------- Сопоставление ----------
export function MatchEnv({ task, spec, bind }: { task: Task; spec: S<"match">; bind: Bind }) {
  const [a, setA] = useState<Record<string, string>>({}); const opts = useMemo(() => shuffle(Array.from(new Set([...spec.pairs.map((p) => p[1]), ...(spec.decoys || [])])), task.id), [spec, task.id]);
  bind(() => checkMatch(spec.pairs, a));
  return <div className="space-y-2">{spec.pairs.map(([l]) => <div key={l} className="flex flex-col gap-2 rounded-lg border border-edge bg-black/30 p-3 sm:flex-row sm:items-center"><div className="flex-1 text-sm text-zinc-100">{l}</div><select value={a[l] || ""} onChange={(e) => setA({ ...a, [l]: e.target.value })} className="rounded-lg border border-edge bg-[#0b1119] px-2 py-2 text-sm outline-none focus:border-neon sm:w-[55%]"><option value="">— выбери —</option>{opts.map((o) => <option key={o} value={o}>{o}</option>)}</select></div>)}</div>;
}
// ---------- Почта ----------
export function MailEnv({ spec, bind }: { spec: S<"mail">; bind: Bind }) {
  const [v, setV] = useState<Record<string, boolean | undefined>>({}); const [f, setF] = useState<Record<string, string[]>>({});
  bind(() => checkMail(spec.emails, v, f));
  return <div className="space-y-2"><div className="text-sm text-zinc-400">Открой каждое письмо, нажми «показать адрес отправителя», наведи на ссылки и вынеси вердикт.{spec.flags.length ? " Для фишинга отметь признаки обмана." : ""}</div><MailClient emails={spec.emails} classify verdict={v} setVerdict={(id, x) => setV({ ...v, [id]: x })} flags={f} setFlags={(id, x) => setF({ ...f, [id]: x })} flagOptions={spec.flags} /></div>;
}
// ---------- Конфигурация ----------
export function CfgEnv({ spec, bind, live = false }: { spec: S<"cfg">; bind: Bind; live?: boolean }) {
  const [s, setS] = useState<Record<string, any>>(() => Object.fromEntries(spec.fields.map((f) => [f.id, f.init])));
  const net: NetResult | undefined = useMemo(() => (spec.net ? runNet({ ip: String(s.ip ?? ""), mask: String(s.mask ?? ""), gw: String(s.gw ?? ""), dns: String(s.dns ?? ""), scheme: String(s.scheme ?? "http"), target: spec.net.target }) : undefined), [s, spec.net]);
  bind(() => checkRules(spec.rules, s, net));
  return <div className="space-y-4">{spec.views && <Views views={spec.views} />}
    <div className="grid gap-3 xl:grid-cols-2"><div className="card space-y-3 p-4"><div className="text-xs uppercase tracking-wider text-zinc-500">Настройки</div>
      {spec.fields.map((f) => <label key={f.id} className="flex flex-col gap-1 text-sm"><span className="text-zinc-300">{f.label}</span>
        {f.type === "toggle" ? <button type="button" onClick={() => setS({ ...s, [f.id]: !s[f.id] })} className={`w-14 rounded-full p-0.5 transition ${s[f.id] ? "bg-neon" : "bg-white/15"}`} aria-pressed={!!s[f.id]}><span className={`block h-5 w-5 rounded-full bg-white transition ${s[f.id] ? "translate-x-8" : ""}`} /></button>
          : f.type === "select" ? <select value={String(s[f.id])} onChange={(e) => setS({ ...s, [f.id]: e.target.value })} className="rounded-lg border border-edge bg-[#0b1119] px-2 py-2 outline-none focus:border-neon">{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
          : f.type === "range" ? <div className="flex items-center gap-3"><input type="range" min={f.min} max={f.max} value={Number(s[f.id])} onChange={(e) => setS({ ...s, [f.id]: Number(e.target.value) })} className="flex-1 accent-emerald-400" /><span className="mono w-8 text-right text-neon">{s[f.id]}</span></div>
          : <input value={String(s[f.id])} onChange={(e) => setS({ ...s, [f.id]: e.target.value })} autoComplete="off" className="mono rounded-lg border border-edge bg-black/40 px-3 py-2 outline-none focus:border-neon" />}
        {f.help && <span className="text-[11px] text-zinc-500">{f.help}</span>}</label>)}</div>
      {live && <div className="card space-y-1 p-4 text-xs"><div className="mb-1 uppercase tracking-wider text-zinc-500">Состояние защиты</div>{spec.rules.map((r) => { let ok = false; try { ok = r.ok(s, net); } catch { /* */ } return <div key={r.label} className={ok ? "text-neon" : "text-red-300"}>{ok ? "✔" : "✘"} {r.label}</div>; })}</div>}
      {net && <div className="card p-4"><div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-zinc-500"><span>Симуляция: открываем {spec.net!.target}</span><Badge color={net.ok ? "#2eea7b" : "#f87171"}>{net.ok ? "соединение есть" : "нет соединения"}</Badge></div><ol className="space-y-1.5 text-xs">{net.steps.map((st, i) => <li key={i} className={`flex gap-2 rounded-md px-2 py-1.5 ${st.ok ? "bg-neon/5 text-zinc-200" : "bg-red-400/10 text-red-200"}`}><span>{st.ok ? "✔" : "✘"}</span><span className="mono text-zinc-500">{st.from}→{st.to}</span><span>{st.msg}</span></li>)}</ol>{net.ok && <div className="mono mt-2 text-xs text-cy">Получен ответ {net.status} OK от {net.ip}</div>}</div>}</div></div>;
}
// ---------- Web ----------
const buildDoc = (html: string, css: string, js: string) => `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;margin:12px}${css}</style></head><body>${html}<script>try{${js.replace(/<\/script>/gi, "")}\n}catch(e){document.body.insertAdjacentHTML('beforeend','<pre style="color:#c00">JS: '+e.message+'</pre>')}</script></body></html>`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function runWeb(html: string, css: string, js: string, steps: S<"web">["steps"]): Promise<CheckResult> {
  const f = document.createElement("iframe"); f.setAttribute("sandbox", "allow-scripts allow-same-origin"); f.style.cssText = "position:fixed;left:-9999px;top:0;width:900px;height:700px;border:0"; document.body.appendChild(f);
  { const dd = f.contentDocument!; dd.open(); dd.write(buildDoc(html, css, js)); dd.close(); } await sleep(80);
  const d = f.contentDocument!; const w = f.contentWindow!; const items: CheckResult["items"] = [];
  for (const s of steps) {
    try {
      if (s.do) { const el = d.querySelector(s.sel) as HTMLElement | null; if (!el) { items.push({ label: s.label, ok: false, note: `элемент ${s.sel} не найден` }); continue; } if (s.do === "type") { (el as HTMLInputElement).value = s.val || ""; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); } else el.click(); await sleep(25); items.push({ label: s.label, ok: true }); continue; }
      const els = Array.from(d.querySelectorAll(s.sel)); let ok = s.exists === false ? els.length === 0 : els.length >= (s.count ?? 1);
      if (ok && s.text !== undefined) ok = els.some((e) => new RegExp(s.text!, "i").test(e.textContent || ""));
      if (ok && s.style) ok = new RegExp(s.style[1]).test(w.getComputedStyle(els[0]).getPropertyValue(s.style[0]));
      if (ok && s.attr) ok = els.some((e) => new RegExp(s.attr![1]).test(e.getAttribute(s.attr![0]) || ""));
      items.push({ label: s.label, ok });
    } catch (e) { items.push({ label: s.label, ok: false, note: (e as Error).message }); }
  }
  f.remove(); const ok = items.every((i) => i.ok); return { ok, items, msg: ok ? "Сайт работает как нужно!" : "Не все проверки пройдены — посмотри чек-лист." };
}
export function WebEnv({ task, spec, bind }: { task: Task; spec: S<"web">; bind: Bind }) {
  const key = "cl.web." + task.id; const [c, setC] = useState({ html: spec.html, css: spec.css, js: spec.js }); const [tab, setTab] = useState<"html" | "css" | "js">("html"); const [doc, setDoc] = useState(buildDoc(spec.html, spec.css, spec.js)); const [url, setUrl] = useState("school.lab/index.html");
  useEffect(() => { try { const s = localStorage.getItem(key); if (s) { const v = JSON.parse(s); setC(v); setDoc(buildDoc(v.html, v.css, v.js)); } } catch { /* */ } }, [key]);
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(c)); } catch { /* */ } }, [c, key]);
  bind(() => runWeb(c.html, c.css, c.js, spec.steps));
  return <div className="grid gap-3 lg:grid-cols-2"><div className="space-y-2"><div className="flex gap-1">{(["html", "css", "js"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`mono rounded-md px-3 py-1 text-xs uppercase ${tab === t ? "bg-neon text-black" : "bg-white/5 text-zinc-300"}`}>{t}</button>)}<Btn v="primary" className="ml-auto !py-1 text-xs" onClick={() => setDoc(buildDoc(c.html, c.css, c.js))}><Play size={13} />Запустить</Btn></div><CodeEditor key={tab} value={c[tab]} onChange={(s) => setC({ ...c, [tab]: s })} lang={tab} height={340} /></div>
    <div className="overflow-hidden rounded-lg border border-edge bg-white"><div className="flex items-center gap-2 bg-zinc-200 px-2 py-1.5"><span className="flex gap-1"><i className="h-2.5 w-2.5 rounded-full bg-red-400" /><i className="h-2.5 w-2.5 rounded-full bg-amber-400" /><i className="h-2.5 w-2.5 rounded-full bg-green-500" /></span><input value={url} onChange={(e) => setUrl(e.target.value)} className="mono flex-1 rounded bg-white px-2 py-0.5 text-xs text-zinc-700 outline-none" aria-label="Адрес" /></div><iframe title="Виртуальный браузер" sandbox="allow-scripts allow-same-origin" srcDoc={doc} className="h-[340px] w-full bg-white" /></div></div>;
}
// ---------- Исправление кода ----------
export function JsFixEnv({ task, spec, bind }: { task: Task; spec: S<"jsfix">; bind: Bind }) {
  const key = "cl.js." + task.id; const [code, setCode] = useState(spec.starter); const [i1, setI1] = useState("anna"); const [i2, setI2] = useState("secret"); const [res, setRes] = useState<{ text: string; warn: string[] } | null>(null);
  useEffect(() => { try { const s = localStorage.getItem(key); if (s) setCode(s); } catch { /* */ } }, [key]);
  useEffect(() => { try { localStorage.setItem(key, code); } catch { /* */ } }, [code, key]);
  const two = spec.tests.some((t) => t.args.length > 1);
  const run = async () => {
    const r = await runJsFn(code, spec.fn, [two ? [i1, i2] : [i1]]); if (r.err) { setRes({ text: "Ошибка: " + r.err, warn: [] }); return; }
    const v = r.res[0]; const text = typeof v === "string" ? v : JSON.stringify(v, null, 1); const warn: string[] = [];
    const strs: string[] = typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).filter((x) => typeof x === "string") as string[] : [];
    if (strs.some(xssDetected)) warn.push("⚠ Учебная модель XSS: опасный тег или обработчик попал на страницу!");
    if (typeof v === "string" && /select/i.test(v) && sqlInjectable(v)) warn.push("⚠ Учебная модель SQL-инъекции: ввод изменил структуру запроса!");
    if (v && typeof v === "object" && typeof v.sql === "string" && !v.sql.includes("?") && sqlInjectable(v.sql)) warn.push("⚠ SQL-запрос содержит вставленный ввод пользователя без параметров!");
    if (!warn.length) warn.push("✔ Этот ввод не нарушил безопасность модели");
    setRes({ text, warn });
  };
  bind(() => checkJs(spec.tests, code, spec.fn));
  return <div className="space-y-2"><CodeEditor value={code} onChange={setCode} lang="js" height={300} />
    <div className="card space-y-2 p-3"><div className="text-xs uppercase tracking-wider text-zinc-500">Песочница: вызов {spec.fn}() с твоим вводом (изолированная учебная модель)</div><div className="flex flex-wrap gap-2"><input value={i1} onChange={(e) => setI1(e.target.value)} aria-label="Ввод 1" className="mono min-w-[140px] flex-1 rounded-lg border border-edge bg-black/40 px-2 py-1.5 text-xs outline-none" />{two && <input value={i2} onChange={(e) => setI2(e.target.value)} aria-label="Ввод 2" className="mono min-w-[120px] flex-1 rounded-lg border border-edge bg-black/40 px-2 py-1.5 text-xs outline-none" />}<Btn v="primary" onClick={run}><Play size={14} />Запустить</Btn></div>
      <div className="text-[11px] text-zinc-500">Попробуй вредный ввод: <code className="mono text-amber-300">{spec.demo === "sql" ? "admin'--" : "<script>alert(1)</script>"}</code></div>
      {res && <div className="space-y-1"><pre className="mono whitespace-pre-wrap break-all rounded-lg bg-black/50 p-2 text-xs text-zinc-200">{res.text}</pre>{res.warn.map((w) => <div key={w} className={`text-xs ${w.startsWith("✔") ? "text-neon" : "text-red-300"}`}>{w}</div>)}</div>}</div></div>;
}
void VirtualFS; void checkFs;
