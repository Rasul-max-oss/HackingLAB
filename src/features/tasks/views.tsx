"use client";
import { useMemo, useState } from "react";
import type { View, Email, FileRec, Packet } from "@/types";
import { Tabs, Badge } from "@/components/ui";
import { CryptoTool, PassTool } from "@/features/crypto/CryptoTool";
import { WORLD } from "@/data/world";

function LogView({ title, lines }: { title: string; lines: string[] }) {
  const [q, setQ] = useState(""); const [only, setOnly] = useState(true); const [res, setRes] = useState<string | null>(null);
  const re = useMemo(() => { if (!q) return null; try { return q.length > 2 && q.startsWith("/") && q.endsWith("/") ? new RegExp(q.slice(1, -1), "i") : new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); } catch { return null; } }, [q]);
  const vis = lines.map((l, i) => ({ l, i })).filter((x) => !only || !re || re.test(x.l));
  const topIp = () => { const m: Record<string, number> = {}; vis.forEach((x) => (x.l.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g) || []).forEach((ip) => (m[ip] = (m[ip] || 0) + 1))); setRes("Топ IP среди показанных строк:\n" + Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([a, b]) => `${String(b).padStart(3)} × ${a}`).join("\n")); };
  const topUser = () => { const m: Record<string, number> = {}; vis.forEach((x) => { const r = /for (?:invalid user )?(\w+) from/.exec(x.l.toString()); if (r) m[r[1]] = (m[r[1]] || 0) + 1; }); setRes("Пользователи в показанных строках:\n" + (Object.entries(m).sort((a, b) => b[1] - a[1]).map(([a, b]) => `${String(b).padStart(3)} × ${a}`).join("\n") || "не найдено")); };
  return <div className="flex h-full flex-col"><div className="mono mb-2 text-xs text-zinc-500">{title}</div>
    <div className="mb-2 flex flex-wrap items-center gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск (или /регулярка/)" className="mono min-w-[160px] flex-1 rounded-lg border border-edge bg-black/40 px-2.5 py-1.5 text-xs outline-none focus:border-neon" /><label className="flex items-center gap-1 text-xs text-zinc-400"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />только совпадения</label><button onClick={topIp} className="rounded-md bg-cy/15 px-2 py-1 text-xs text-cy">Топ IP</button><button onClick={topUser} className="rounded-md bg-cy/15 px-2 py-1 text-xs text-cy">Пользователи</button><span className="text-xs text-zinc-500">{vis.length} из {lines.length}</span></div>
    {res && <pre className="mono mb-2 whitespace-pre-wrap rounded-lg border border-cy/30 bg-cy/5 p-2 text-xs text-cy">{res}</pre>}
    <div className="mono min-h-[160px] flex-1 overflow-auto rounded-lg border border-edge bg-black/40 p-2 text-[12px] leading-relaxed">{vis.map((x) => <div key={x.i} className={`whitespace-pre-wrap break-all ${/Failed|404|400/.test(x.l) ? "text-amber-200/90" : "text-zinc-300"}`}><span className="mr-2 select-none text-zinc-600">{String(x.i + 1).padStart(3)}</span>{re && q ? x.l.split(new RegExp(`(${re.source})`, "ig")).map((p, j) => (re.test(p) && p ? <mark key={j} className="bg-neon/30 text-white">{p}</mark> : p)) : x.l}</div>)}</div></div>;
}
const FilesView = ({ title, files }: { title: string; files: FileRec[] }) => {
  const [s, setS] = useState<FileRec | null>(null);
  return <div><div className="mono mb-2 text-xs text-zinc-500">{title}</div><div className="grid gap-3 md:grid-cols-2"><div className="overflow-hidden rounded-lg border border-edge"><table className="w-full text-xs"><thead className="bg-white/5 text-left text-zinc-500"><tr><th className="p-2">Имя</th><th>Размер</th><th>Изменён</th></tr></thead><tbody>{files.map((f) => <tr key={f.name} onClick={() => setS(f)} className={`cursor-pointer border-t border-edge hover:bg-white/5 ${s?.name === f.name ? "bg-neon/10" : ""}`}><td className="mono p-2">{f.name}</td><td>{f.size} Б</td><td>{f.mtime}</td></tr>)}</tbody></table></div>
    <div className="rounded-lg border border-edge bg-black/30 p-3 text-xs">{s ? <><div className="mono mb-2 text-sm text-white">{s.name}</div>{[["Тип", s.type], ["Владелец", s.owner], ["Права", s.perm], ...Object.entries(s.meta || {})].map(([a, b]) => <div key={a} className="flex justify-between gap-3 border-b border-white/5 py-1"><span className="text-zinc-500">{a}</span><span className="mono break-all text-right text-zinc-200">{b}</span></div>)}{s.content && <pre className="mono mt-2 whitespace-pre-wrap rounded bg-black/40 p-2 text-zinc-300">{s.content}</pre>}</> : <div className="text-zinc-500">Выбери файл, чтобы увидеть свойства и метаданные.</div>}</div></div></div>;
};
const PCOL: Record<string, string> = { DNS: "#38bdf8", TCP: "#a78bfa", HTTP: "#2eea7b", TLS: "#fbbf24", UDP: "#fb923c", ICMP: "#f472b6", ARP: "#94a3b8" };
export function PacketsView({ packets }: { packets: Packet[] }) {
  const [f, setF] = useState(""); const [sel, setSel] = useState<Packet | null>(null);
  const match = (p: Packet, term: string): boolean => {
    const t = term.trim().toLowerCase(); if (!t) return true; let m: RegExpExecArray | null;
    if ((m = /^ip\.src\s*==\s*([\d.]+)$/.exec(t))) return p.src === m[1]; if ((m = /^ip\.dst\s*==\s*([\d.]+)$/.exec(t))) return p.dst === m[1]; if ((m = /^ip\.addr\s*==\s*([\d.]+)$/.exec(t))) return p.src === m[1] || p.dst === m[1];
    if ((m = /^(?:tcp\.|udp\.)?port\s*==\s*(\d+)$/.exec(t))) return p.sp === +m[1] || p.dp === +m[1];
    if (["dns", "tcp", "udp", "http", "tls", "icmp", "arp"].includes(t)) return p.proto.toLowerCase() === t || (t === "tcp" && ["HTTP", "TLS"].includes(p.proto));
    return (p.info + p.src + p.dst + p.proto + (p.payload || "")).toLowerCase().includes(t);
  };
  const vis = packets.filter((p) => f.split("&&").every((x) => match(p, x)));
  return <div><div className="mb-2 flex items-center gap-2"><input value={f} onChange={(e) => setF(e.target.value)} placeholder="Фильтр: dns, tcp, udp, http, tls, ip.src==10.0.0.5, port==80 или текст" className="mono flex-1 rounded-lg border border-edge bg-black/40 px-2.5 py-1.5 text-xs outline-none focus:border-neon" /><span className="text-xs text-zinc-500">{vis.length}/{packets.length}</span></div>
    <div className="max-h-[260px] overflow-auto rounded-lg border border-edge"><table className="mono w-full text-[11px]"><thead className="sticky top-0 bg-[#0e1826] text-left text-zinc-500"><tr><th className="p-1.5">№</th><th>Время</th><th>Источник</th><th>Назначение</th><th>Протокол</th><th>Длина</th><th>Info</th></tr></thead><tbody>{vis.map((p) => <tr key={p.no} onClick={() => setSel(p)} className={`cursor-pointer border-t border-edge hover:bg-white/5 ${sel?.no === p.no ? "bg-neon/10" : ""}`} style={{ borderLeft: `3px solid ${PCOL[p.proto] || "#888"}` }}><td className="p-1.5">{p.no}</td><td>{p.t.toFixed(2)}</td><td>{p.src}</td><td>{p.dst}</td><td style={{ color: PCOL[p.proto] }}>{p.proto}</td><td>{p.len}</td><td className="text-zinc-300">{p.info}</td></tr>)}</tbody></table></div>
    <div className="mono mt-2 rounded-lg border border-edge bg-black/30 p-2 text-[11px] leading-relaxed">{sel ? <><div className="text-zinc-500">▸ Frame {sel.no}: {sel.len} байт</div><div>▸ Ethernet II: {mac(sel.src)} → {mac(sel.dst)}</div>{sel.proto !== "ARP" && <div>▸ Internet Protocol: источник <b className="text-white">{sel.src}</b> → назначение <b className="text-white">{sel.dst}</b>, TTL 64{sel.proto === "ICMP" ? ", протокол ICMP" : ""}</div>}{sel.sp !== undefined && <div>▸ {["UDP", "DNS"].includes(sel.proto) && sel.proto !== "TCP" ? "UDP" : "TCP"}: порт источника <b className="text-white">{sel.sp}</b> → порт назначения <b className="text-white">{sel.dp}</b>{sel.flags ? `, флаги [${sel.flags}]` : ""}</div>}<div>▸ {sel.proto}: {sel.info}</div>{sel.payload && <pre className="mt-1 whitespace-pre-wrap rounded bg-black/40 p-1.5 text-emerald-300">{sel.payload}</pre>}</> : <span className="text-zinc-500">Выбери пакет, чтобы увидеть слои: Ethernet → IP → TCP/UDP → приложение.</span>}</div></div>;
}
const mac = (ip: string) => "02:42:" + ip.split(".").map((x) => (+x || 0).toString(16).padStart(2, "0")).join(":");
const NetView = () => <div className="space-y-3 text-xs">
  <svg viewBox="0 0 520 150" className="w-full rounded-lg border border-edge bg-black/30">{[[40, 75, "ПК ученика", "10.0.0.5"], [200, 75, "Роутер", "10.0.0.1"], [200, 20, "DNS", "10.0.0.53"], [360, 20, "school.lab", "10.0.0.10"], [360, 75, "Интернет", "203.0.113.x"], [360, 130, "Принтер", "10.0.0.60"]].map(([x, y, n, ip]) => <g key={n as string}><rect x={(x as number) - 38} y={(y as number) - 16} width="76" height="32" rx="6" fill="#0e1826" stroke="#2eea7b" strokeOpacity="0.5" /><text x={x as number} y={(y as number) - 2} textAnchor="middle" fontSize="9" fill="#e5e7eb">{n as string}</text><text x={x as number} y={(y as number) + 10} textAnchor="middle" fontSize="8" fill="#38bdf8">{ip as string}</text></g>)}{[[78, 75, 162, 75], [200, 59, 200, 36], [238, 75, 322, 75], [238, 70, 322, 25], [238, 80, 322, 125]].map(([a, b, c, d], i) => <line key={i} x1={a} y1={b} x2={c} y2={d} stroke="#38bdf8" strokeOpacity="0.5" strokeDasharray="3 3" />)}</svg>
  <div className="grid gap-3 md:grid-cols-2"><div className="overflow-hidden rounded-lg border border-edge"><div className="bg-white/5 p-1.5 text-zinc-500">DNS-записи (сервер 10.0.0.53)</div><table className="mono w-full"><tbody>{Object.entries(WORLD.dns).map(([d, ip]) => <tr key={d} className="border-t border-edge"><td className="p-1.5">{d}</td><td className="text-cy">{ip}</td></tr>)}</tbody></table></div>
    <div className="overflow-hidden rounded-lg border border-edge"><div className="bg-white/5 p-1.5 text-zinc-500">Серверы и открытые порты</div><table className="mono w-full"><tbody>{WORLD.servers.map((s) => <tr key={s.name} className="border-t border-edge"><td className="p-1.5">{s.name}</td><td className="text-cy">{s.ip}</td><td>{s.ports.join(", ")}</td><td className="text-zinc-500">{s.role}</td></tr>)}</tbody></table></div></div></div>;

export function MailClient({ emails, classify, verdict, setVerdict, flags, setFlags, flagOptions }: { emails: Email[]; classify?: boolean; verdict?: Record<string, boolean | undefined>; setVerdict?: (id: string, v: boolean) => void; flags?: Record<string, string[]>; setFlags?: (id: string, f: string[]) => void; flagOptions?: string[] }) {
  const [id, setId] = useState(emails[0]?.id); const [det, setDet] = useState(false); const [hov, setHov] = useState(""); const [blocked, setBlocked] = useState(""); const e = emails.find((x) => x.id === id) || emails[0];
  return <div className="grid overflow-hidden rounded-lg border border-edge md:grid-cols-[240px_1fr]">
    <div className="max-h-[420px] overflow-auto border-b border-edge md:border-b-0 md:border-r">{emails.map((m) => <button key={m.id} onClick={() => { setId(m.id); setDet(false); setBlocked(""); }} className={`block w-full border-b border-edge p-2.5 text-left hover:bg-white/5 ${m.id === e.id ? "bg-neon/10" : ""}`}><div className="flex items-center justify-between text-xs"><span className="truncate font-medium text-white">{m.name}</span>{classify && verdict?.[m.id] !== undefined && <Badge color={verdict[m.id] ? "#f87171" : "#2eea7b"}>{verdict[m.id] ? "фишинг" : "ок"}</Badge>}</div><div className="truncate text-xs text-zinc-300">{m.subject}</div><div className="text-[10px] text-zinc-500">{m.date}</div></button>)}</div>
    <div className="p-4 text-sm"><h3 className="text-base font-semibold text-white">{e.subject}</h3>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-400"><span>От: <b className="text-zinc-200">{e.name}</b>{det && <span className="mono ml-1 text-cy">&lt;{e.from}&gt;</span>}</span><button onClick={() => setDet(!det)} className="rounded bg-white/5 px-1.5 py-0.5 text-[11px] text-cy">{det ? "скрыть детали" : "показать адрес отправителя"}</button><span>· {e.date}</span></div>
      <div className="pre-wrap mt-3 text-zinc-200">{e.body}</div>
      {e.attach && <div className="mono mt-3 inline-block rounded border border-edge bg-black/30 px-2 py-1 text-xs">📎 {e.attach}</div>}
      {e.links?.map((l) => <div key={l.href} className="mt-3"><a href="#" onMouseEnter={() => setHov(l.href)} onMouseLeave={() => setHov("")} onClick={(ev) => { ev.preventDefault(); setBlocked(l.href); }} className="inline-block rounded-lg bg-blue-600 px-3 py-1.5 text-white">{l.text}</a></div>)}
      <div className="mono mt-2 min-h-[18px] text-[11px] text-amber-300">{hov && `Ссылка ведёт на: ${hov}`}{!hov && blocked && `🛡 Переход заблокирован песочницей. Адрес: ${blocked}`}</div>
      {classify && setVerdict && <div className="mt-4 border-t border-edge pt-3"><div className="mb-2 text-xs text-zinc-400">Твой вердикт:</div><div className="flex gap-2"><button onClick={() => setVerdict(e.id, false)} className={`rounded-lg px-3 py-1.5 text-xs ${verdict?.[e.id] === false ? "bg-neon text-black" : "bg-white/5 text-zinc-300"}`}>Безопасно</button><button onClick={() => setVerdict(e.id, true)} className={`rounded-lg px-3 py-1.5 text-xs ${verdict?.[e.id] === true ? "bg-red-400 text-black" : "bg-white/5 text-zinc-300"}`}>Фишинг</button></div>
        {verdict?.[e.id] === true && flagOptions && flagOptions.length > 0 && <div className="mt-3"><div className="mb-1 text-xs text-zinc-400">Признаки обмана в этом письме:</div><div className="grid gap-1 sm:grid-cols-2">{flagOptions.map((f) => { const on = (flags?.[e.id] || []).includes(f); return <label key={f} className="flex items-center gap-2 text-xs text-zinc-300"><input type="checkbox" checked={on} onChange={() => setFlags?.(e.id, on ? (flags?.[e.id] || []).filter((x) => x !== f) : [...(flags?.[e.id] || []), f])} />{f}</label>; })}</div></div>}</div>}
    </div></div>;
}

export function ViewPanel({ v }: { v: View }) {
  switch (v.v) {
    case "log": return <LogView title={v.title} lines={v.lines} />;
    case "text": return <div><div className="mono mb-2 text-xs text-zinc-500">{v.title}</div><pre className="mono whitespace-pre-wrap break-words rounded-lg border border-edge bg-black/40 p-3 text-[13px] leading-relaxed text-zinc-200">{v.text}</pre></div>;
    case "files": return <FilesView title={v.title} files={v.files} />;
    case "packets": return <PacketsView packets={v.packets} />;
    case "crypto": return <CryptoTool />;
    case "pass": return <PassTool />;
    case "net": return <NetView />;
    case "mail": return <MailClient emails={v.emails} />;
  }
}
const vname = (v: View) => ({ log: "Журнал", text: "Документ", files: "Файлы", packets: "Пакеты", crypto: "Инструмент Crypto", pass: "Анализатор паролей", net: "Схема сети", mail: "Почта" })[v.v];
export function Views({ views }: { views: View[] }) {
  const [i, setI] = useState("0");
  if (!views.length) return null;
  return <div>{views.length > 1 && <Tabs value={i} onChange={setI} tabs={views.map((v, k) => ({ id: String(k), label: vname(v) }))} className="mb-3" />}<ViewPanel v={views[+i] || views[0]} /></div>;
}
