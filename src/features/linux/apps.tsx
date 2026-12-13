"use client";
import { Fragment, useEffect, useState } from "react";
import { Folder, FileText, ArrowLeft, ArrowUp, FolderPlus, FilePlus, Pencil, Copy, Scissors, ClipboardPaste, Trash2, Info, Home, Download, Image as Img, FileDown, HardDrive } from "lucide-react";
import { VirtualFS, HOME, USERS, type FNode } from "@/engines/filesystem";
import { getFS, useFsVersion, useGame, setWallpaper } from "@/store";
import { Btn, Tabs } from "@/components/ui";
import { PROCESSES, WORLD } from "@/data/world";
import { logEv } from "@/engines/events";

export const WALLPAPERS = [
  "radial-gradient(900px 500px at 70% 20%, #3b1d6e 0%, transparent 60%), linear-gradient(135deg, #0d1b2a, #1b263b 60%, #2a1a3f)",
  "radial-gradient(800px 500px at 20% 80%, #0e5c4a 0%, transparent 60%), linear-gradient(160deg, #04121a, #072a2a)",
  "linear-gradient(135deg, #1a1033, #44136b 55%, #e5533d)",
];
export const TRASH = HOME + "/.local/share/Trash/files";
const fmtSize = (n: number) => (n < 1024 ? `${n} Б` : `${(n / 1024).toFixed(1)} КБ`);
const fmtT = (t: number) => new Date(t).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
const U = "student";

export function FileManager({ start = HOME, onOpen }: { start?: string; onOpen: (p: string) => void }) {
  useFsVersion(); const fs = getFS(); if (start === TRASH && !fs.exists(TRASH)) { try { fs.mkdir(TRASH, true, U); } catch { /* */ } } const [path, setPath] = useState(start); const [hist, setHist] = useState<string[]>([]); const [sel, setSel] = useState<string | null>(null);
  const [clip, setClip] = useState<{ p: string; cut: boolean } | null>(null); const [dlg, setDlg] = useState<null | "folder" | "file" | "rename" | "props">(null); const [val, setVal] = useState(""); const [msg, setMsg] = useState("");
  const go = (p: string) => { if (p === TRASH && !fs.exists(p)) { try { fs.mkdir(TRASH, true, U); } catch { /* */ } } if (!fs.isDir(p)) { setMsg("Папка не найдена"); return; } setHist((h) => [...h, path]); setPath(p); setSel(null); setMsg(""); };
  const act = (f: () => void) => { try { f(); setMsg(""); } catch (e) { setMsg((e as Error).message); } };
  let ents: [string, FNode][] = []; try { ents = fs.list(path).sort((a, b) => (a[1].t === b[1].t ? a[0].localeCompare(b[0]) : a[1].t === "d" ? -1 : 1)); } catch { /* папка удалена */ }
  const join = (n: string) => (path === "/" ? "" : path) + "/" + n; const selNode = sel ? fs.node(sel) : null; const inTrash = path === TRASH;
  const uniq = (dir: string, name: string) => { let n = name; let i = 1; while (fs.exists(dir + "/" + n)) n = `${name}.${i++}`; return n; };
  const places: [string, string, typeof Home][] = [["Домой", HOME, Home], ["Рабочий стол", HOME + "/Desktop", FileText], ["Документы", HOME + "/Documents", FileText], ["Загрузки", HOME + "/Downloads", Download], ["Изображения", HOME + "/Pictures", Img], ["Корзина", TRASH, Trash2], ["Файловая система", "/", HardDrive]];
  const submit = () => act(() => {
    const nm = val.trim(); if (!nm || nm.includes("/")) throw new Error("Некорректное имя");
    if (dlg === "folder") fs.mkdir(join(nm), false, U); else if (dlg === "file") { if (fs.exists(join(nm))) throw new Error("Файл уже существует"); fs.write(join(nm), "", false, U); }
    else if (dlg === "rename" && sel) { if (fs.exists(join(nm))) throw new Error("Имя уже занято"); fs.move(sel, join(nm), U); setSel(join(nm)); }
    setDlg(null);
  });
  const del = () => act(() => { if (!sel) return; if (inTrash || sel.startsWith(TRASH)) fs.remove(sel, true, U); else { fs.mkdir(TRASH, true, U); fs.move(sel, TRASH + "/" + uniq(TRASH, VirtualFS.split(sel)[1]), U); } setSel(null); });
  const paste = () => act(() => { if (!clip) return; const nm = uniq(path, VirtualFS.split(clip.p)[1]); if (clip.cut) { fs.move(clip.p, join(nm), U); setClip(null); } else fs.copy(clip.p, join(nm), true, U); });
  const TB = ({ I, t, f, d }: { I: typeof Folder; t: string; f: () => void; d?: boolean }) => <button title={t} disabled={d} onClick={f} className="rounded p-1.5 text-zinc-300 hover:bg-white/10 disabled:opacity-30"><I size={15} /></button>;
  return (
    <div className="relative flex h-full text-[13px] text-zinc-200">
      <div className="w-40 shrink-0 space-y-0.5 border-r border-white/10 bg-black/20 p-1.5">{places.map(([n, p, I]) => <button key={p} onClick={() => go(p)} className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-white/10 ${path === p ? "bg-white/10" : ""}`}><I size={14} />{n}</button>)}</div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-0.5 border-b border-white/10 p-1">
          <TB I={ArrowLeft} t="Назад" d={!hist.length} f={() => { const h = [...hist]; const p = h.pop()!; setHist(h); setPath(p); setSel(null); }} /><TB I={ArrowUp} t="Вверх" d={path === "/"} f={() => go(VirtualFS.split(path)[0])} />
          <input value={path} onChange={(e) => setPath(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") go(VirtualFS.resolve(path)); }} className="mx-1 flex-1 rounded bg-black/30 px-2 py-1 text-xs outline-none mono" />
          <TB I={FolderPlus} t="Новая папка" f={() => { setVal(""); setDlg("folder"); }} /><TB I={FilePlus} t="Новый файл" f={() => { setVal(""); setDlg("file"); }} /><TB I={Pencil} t="Переименовать" d={!sel} f={() => { setVal(VirtualFS.split(sel!)[1]); setDlg("rename"); }} />
          <TB I={Copy} t="Копировать" d={!sel} f={() => sel && setClip({ p: sel, cut: false })} /><TB I={Scissors} t="Вырезать" d={!sel} f={() => sel && setClip({ p: sel, cut: true })} /><TB I={ClipboardPaste} t="Вставить" d={!clip} f={paste} />
          <TB I={Trash2} t={inTrash ? "Удалить навсегда" : "В корзину"} d={!sel} f={del} /><TB I={Info} t="Свойства" d={!sel} f={() => setDlg("props")} />
          {inTrash && <Btn className="ml-1 !px-2 !py-1 text-xs" onClick={() => act(() => { ents.forEach(([n]) => fs.remove(join(n), true, U)); setSel(null); })}>Очистить</Btn>}
        </div>
        <div className="flex-1 overflow-auto p-1.5" onClick={() => setSel(null)}>
          {!ents.length && <div className="p-6 text-center text-zinc-500">Папка пуста</div>}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-1">
            {ents.map(([n, node]) => { const p = join(n); return <button key={n} onClick={(e) => { e.stopPropagation(); setSel(p); }} onDoubleClick={() => (node.t === "d" ? go(p) : onOpen(p))} className={`flex flex-col items-center gap-1 rounded-lg p-2 text-center ${sel === p ? "bg-sky-500/25 ring-1 ring-sky-400/60" : "hover:bg-white/5"}`}>{node.t === "d" ? <Folder size={34} className="text-amber-400" fill="currentColor" fillOpacity={0.25} /> : <FileText size={32} className={node.m & 0o111 ? "text-emerald-400" : "text-sky-300"} />}<span className="w-full break-all text-[11px] leading-tight">{n}</span></button>; })}
          </div>
        </div>
        <div className="flex justify-between border-t border-white/10 px-2 py-1 text-[11px] text-zinc-400"><span>{ents.length} элементов{sel && selNode ? ` · «${VirtualFS.split(sel)[1]}» ${selNode.t === "f" ? fmtSize(fs.size(selNode)) : ""}` : ""}</span><span className="text-red-300">{msg}</span></div>
      </div>
      {(dlg === "folder" || dlg === "file" || dlg === "rename") && <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50"><div className="w-72 rounded-lg border border-white/10 bg-[#1b2230] p-3"><div className="mb-2 text-sm font-medium">{dlg === "folder" ? "Новая папка" : dlg === "file" ? "Новый файл" : "Переименовать"}</div><input autoFocus value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} className="w-full rounded bg-black/40 px-2 py-1.5 outline-none ring-1 ring-white/10 focus:ring-sky-400" /><div className="mt-3 flex justify-end gap-2"><Btn onClick={() => setDlg(null)}>Отмена</Btn><Btn v="primary" onClick={submit}>OK</Btn></div></div></div>}
      {dlg === "props" && sel && selNode && <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50"><div className="w-80 rounded-lg border border-white/10 bg-[#1b2230] p-4 text-xs"><div className="mb-2 text-sm font-medium">Свойства: {VirtualFS.split(sel)[1]}</div>
        {([["Тип", selNode.t === "d" ? "Папка" : "Файл"], ["Расположение", VirtualFS.split(sel)[0]], ["Размер", fmtSize(fs.size(selNode))], ["Владелец", selNode.o], ["Группа", selNode.g], ["Изменён", fmtT(selNode.mt)], ["Права", `${fs.modeStr(selNode)} (${selNode.m.toString(8).padStart(3, "0")})`]] as const).map(([a, b]) => <div key={a} className="flex justify-between border-b border-white/5 py-1"><span className="text-zinc-400">{a}</span><span className="mono">{b}</span></div>)}
        <div className="mt-2 grid grid-cols-4 gap-1 text-center"><span />{["Чтение", "Запись", "Запуск"].map((x) => <span key={x} className="text-zinc-400">{x}</span>)}{(["Владелец", "Группа", "Прочие"] as const).map((who, wi) => <Fragment key={who}><span className="text-left text-zinc-400">{who}</span>{[4, 2, 1].map((b) => <input key={b} type="checkbox" disabled={selNode.o !== U} checked={!!(selNode.m & (b << (6 - wi * 3)))} onChange={() => act(() => fs.chmod(sel, selNode.m ^ (b << (6 - wi * 3)), U))} />)}</Fragment>)}</div>
        <div className="mt-3 flex justify-end"><Btn onClick={() => setDlg(null)}>Закрыть</Btn></div></div></div>}
    </div>
  );
}

export function TextEditor({ path: p0 }: { path?: string }) {
  const fs = getFS(); const [path, setPath] = useState(p0 || ""); const [txt, setTxt] = useState(() => { try { return p0 ? fs.read(p0, U) : ""; } catch { return ""; } }); const [saved, setSaved] = useState(true); const [msg, setMsg] = useState(""); const [asking, setAsking] = useState(!p0); const [nm, setNm] = useState(HOME + "/");
  const save = (p = path) => { try { fs.write(p, txt, false, U); setPath(p); setSaved(true); setMsg("Сохранено"); setAsking(false); } catch (e) { setMsg((e as Error).message); } };
  useEffect(() => { if (path) { try { const t = fs.read(path, U); if (saved) setTxt(t); } catch { /* */ } } }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="relative flex h-full flex-col text-[13px]">
      <div className="flex items-center gap-2 border-b border-white/10 p-1.5"><Btn className="!px-2 !py-1 text-xs" onClick={() => (path ? save() : setAsking(true))}>Сохранить</Btn><span className="mono truncate text-xs text-zinc-400">{path || "Без имени"}{saved ? "" : " •"}</span><span className="ml-auto text-xs text-emerald-300">{msg}</span></div>
      <textarea value={txt} onChange={(e) => { setTxt(e.target.value); setSaved(false); setMsg(""); }} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); path ? save() : setAsking(true); } }} spellCheck={false} className="mono flex-1 resize-none bg-[#0d1117] p-3 text-[13px] text-zinc-100 outline-none" />
      {asking && <div className="absolute inset-0 flex items-center justify-center bg-black/50"><div className="w-80 rounded-lg border border-white/10 bg-[#1b2230] p-3"><div className="mb-2 text-sm">Сохранить как (полный путь)</div><input autoFocus value={nm} onChange={(e) => setNm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save(VirtualFS.resolve(nm))} className="mono w-full rounded bg-black/40 px-2 py-1.5 text-xs outline-none ring-1 ring-white/10" /><div className="mt-3 flex justify-end gap-2"><Btn onClick={() => setAsking(false)}>Отмена</Btn><Btn v="primary" onClick={() => save(VirtualFS.resolve(nm))}>Сохранить</Btn></div></div></div>}
    </div>
  );
}

export function SettingsApp() {
  const g = useGame(); const [t, setT] = useState("look"); useEffect(() => { logEv("settings:viewed"); }, []);
  return <div className="h-full overflow-auto p-3 text-[13px]"><Tabs value={t} onChange={setT} tabs={[{ id: "look", label: "Оформление" }, { id: "net", label: "Сеть" }, { id: "about", label: "О системе" }]} />
    {t === "look" && <div className="mt-3"><div className="mb-2 text-zinc-400">Обои рабочего стола</div><div className="grid grid-cols-3 gap-2">{WALLPAPERS.map((w, i) => <button key={i} onClick={() => setWallpaper(i)} className={`h-20 rounded-lg ring-2 ${g?.settings.wallpaper === i ? "ring-emerald-400" : "ring-transparent"}`} style={{ background: w }} aria-label={`Обои ${i + 1}`} />)}</div></div>}
    {t === "net" && <div className="mt-3 space-y-1 mono text-xs">{[["Интерфейс", "eth0 (подключено)"], ["IP-адрес", WORLD.lan.pc], ["Маска", WORLD.lan.mask], ["Шлюз", WORLD.lan.gw], ["DNS", WORLD.lan.dns]].map(([a, b]) => <div key={a} className="flex justify-between border-b border-white/5 py-1.5"><span className="text-zinc-400">{a}</span><span>{b}</span></div>)}</div>}
    {t === "about" && <div className="mt-3 space-y-1 text-xs">{[["Имя устройства", "cyberlab"], ["ОС", "CyberLab OS 24.04 LTS"], ["Ядро", "Linux 6.8.0-lab"], ["Процессор", "Virtual CPU ×2"], ["Память", "4 ГБ"], ["Пользователь", "student"]].map(([a, b]) => <div key={a} className="flex justify-between border-b border-white/5 py-1.5"><span className="text-zinc-400">{a}</span><span>{b}</span></div>)}</div>}
  </div>;
}

export function SysInfoApp() {
  const [t, setT] = useState("proc"); const [procs, setProcs] = useState(PROCESSES); useFsVersion(); const fs = getFS();
  let pw = ""; try { pw = fs.read("/etc/passwd", "root"); } catch { /* */ }
  return <div className="h-full overflow-auto p-3 text-[13px]"><Tabs value={t} onChange={setT} tabs={[{ id: "proc", label: "Процессы" }, { id: "users", label: "Пользователи и группы" }, { id: "net", label: "Сеть" }, { id: "apps", label: "Приложения" }]} />
    {t === "proc" && <table className="mono mt-3 w-full text-xs"><thead className="text-left text-zinc-500"><tr><th>PID</th><th>Пользователь</th><th>CPU%</th><th>MEM%</th><th>Команда</th><th /></tr></thead><tbody>{procs.map((p) => <tr key={p.pid} className={`border-t border-white/5 ${p.cpu > 50 ? "text-red-300" : ""}`}><td>{p.pid}</td><td>{p.user}</td><td>{p.cpu}</td><td>{p.mem}</td><td>{p.cmd}</td><td>{p.user === "student" ? <button className="text-red-300" onClick={() => setProcs(procs.filter((x) => x.pid !== p.pid))}>завершить</button> : <span className="text-zinc-600">нет прав</span>}</td></tr>)}</tbody></table>}
    {t === "users" && <div className="mt-3 mono text-xs"><div className="mb-2 text-zinc-500">Данные из /etc/passwd (общая файловая система):</div>{pw.split("\n").filter(Boolean).map((l) => { const [n, , uid, , , home] = l.split(":"); return <div key={n} className="flex justify-between border-b border-white/5 py-1.5"><span>{n}</span><span className="text-zinc-400">uid {uid} · {home} · группы: {(USERS[n]?.groups || []).join(", ")}</span></div>; })}</div>}
    {t === "net" && <div className="mt-3 mono text-xs"><div className="mb-2 text-emerald-300">● eth0: подключено (кабель)</div>{[["IP", WORLD.lan.pc], ["Шлюз", WORLD.lan.gw], ["DNS", WORLD.lan.dns], ["Соседи в сети", "10.0.0.7, 10.0.0.9, 10.0.0.10 (school.lab), 10.0.0.25, 10.0.0.60"]].map(([a, b]) => <div key={a} className="flex justify-between border-b border-white/5 py-1.5"><span className="text-zinc-400">{a}</span><span>{b}</span></div>)}</div>}
    {t === "apps" && <ul className="mt-3 grid grid-cols-2 gap-1 text-xs">{["Файлы 46.0", "Терминал 3.52", "Текстовый редактор 46", "Параметры 46", "Монитор системы 46", "Python 3 (учебный)", "bash 5.2", "coreutils 9.4", "grep 3.11", "openssh-server 9.6", "ufw (firewall) 0.36", "cyberlab-agent 1.0"].map((a) => <li key={a} className="rounded bg-white/5 px-2 py-1.5">{a}</li>)}</ul>}
  </div>;
}
void FileDown;
