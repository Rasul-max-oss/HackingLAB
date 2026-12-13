"use client";
import { useMemo, useState } from "react";
import { caesar, atbash, vigenere, xorHex, xorDecrypt, toB64, fromB64, toHex, fromHex, toBin, rot13, sha256Hex, djb2, rsaKeys, modPow, strength, crackTime } from "@/engines/crypto";
import { Tabs } from "@/components/ui";

const fromBin = (s: string) => { try { return new TextDecoder().decode(new Uint8Array(s.trim().split(/\s+/).map((b) => parseInt(b, 2)))); } catch { return ""; } };
const ALGOS = ["Цезарь", "Виженер", "Атбаш", "ROT13", "XOR (hex)", "Base64", "Hex", "Binary"] as const;
type Algo = (typeof ALGOS)[number];
const Inp = ({ v, set, ph, rows = 3 }: { v: string; set: (s: string) => void; ph?: string; rows?: number }) => <textarea value={v} onChange={(e) => set(e.target.value)} rows={rows} placeholder={ph} spellCheck={false} className="mono w-full resize-y rounded-lg border border-edge bg-black/40 p-2 text-sm outline-none focus:border-neon" />;

function Ciphers() {
  const [a, setA] = useState<Algo>("Цезарь"); const [dec, setDec] = useState(false); const [text, setText] = useState("Hello, Cyber Lab!"); const [key, setKey] = useState("3");
  const out = useMemo(() => {
    const k = parseInt(key) || 0;
    switch (a) {
      case "Цезарь": return caesar(text, dec ? -k : k); case "Виженер": return vigenere(text, key, dec); case "Атбаш": return atbash(text); case "ROT13": return rot13(text);
      case "XOR (hex)": return dec ? xorDecrypt(text, key) : xorHex(text, key); case "Base64": return dec ? fromB64(text) : toB64(text); case "Hex": return dec ? fromHex(text) : toHex(text); case "Binary": return dec ? fromBin(text) : toBin(text);
    }
  }, [a, dec, text, key]);
  const keyed = a === "Цезарь" || a === "Виженер" || a === "XOR (hex)"; const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; const k = parseInt(key) || 0;
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-2">{ALGOS.map((x) => <button key={x} onClick={() => { setA(x); setKey(x === "Виженер" ? "key" : x === "XOR (hex)" ? "k" : "3"); }} className={`rounded-md px-2.5 py-1 text-xs ${a === x ? "bg-neon text-black" : "bg-white/5 text-zinc-300 hover:bg-white/10"}`}>{x}</button>)}</div>
    <div className="flex flex-wrap items-center gap-3 text-sm"><div className="flex overflow-hidden rounded-lg border border-edge"><button onClick={() => setDec(false)} className={`px-3 py-1 ${!dec ? "bg-neon/20 text-neon" : "text-zinc-400"}`}>Шифровать</button><button onClick={() => setDec(true)} className={`px-3 py-1 ${dec ? "bg-cy/20 text-cy" : "text-zinc-400"}`}>Расшифровать</button></div>
      {keyed && <label className="flex items-center gap-2 text-xs text-zinc-400">Ключ <input value={key} onChange={(e) => setKey(e.target.value)} className="mono w-28 rounded border border-edge bg-black/40 px-2 py-1 text-sm text-white outline-none focus:border-neon" /></label>}</div>
    <div><div className="mb-1 text-xs text-zinc-500">Вход</div><Inp v={text} set={setText} /></div>
    <div><div className="mb-1 text-xs text-zinc-500">Результат ({dec ? "расшифровка" : "шифрование"})</div><div className="mono min-h-[72px] break-all rounded-lg border border-neon/30 bg-neon/5 p-2 text-sm text-neon">{out}</div></div>
    {a === "Цезарь" && <div className="overflow-x-auto rounded-lg border border-edge bg-black/30 p-2"><div className="mono flex text-[11px] text-zinc-400">{[...ABC].map((c) => <span key={c} className="w-5 text-center">{c}</span>)}</div><div className="mono flex text-[11px] text-neon">{[...ABC].map((c, i) => <span key={c} className="w-5 text-center">{ABC[(((i + (dec ? -k : k)) % 26) + 26) % 26]}</span>)}</div><div className="mt-1 text-[11px] text-zinc-500">Верхняя строка — исходные буквы, нижняя — во что они превращаются.</div></div>}
  </div>;
}
function Hashes() {
  const [t, setT] = useState("cyber"); const [u, setU] = useState("cyber."); 
  return <div className="space-y-3"><div><div className="mb-1 text-xs text-zinc-500">Текст</div><Inp v={t} set={setT} rows={2} /></div>
    <div className="space-y-2 text-xs"><div><span className="text-zinc-500">SHA-256 (64 символа)</span><div className="mono break-all rounded border border-edge bg-black/40 p-2 text-sm text-cy">{sha256Hex(t)}</div></div><div><span className="text-zinc-500">DJB2 (учебный быстрый хеш)</span><div className="mono rounded border border-edge bg-black/40 p-2 text-sm text-amber-300">{djb2(t)}</div></div></div>
    <div className="rounded-lg border border-edge bg-black/20 p-2"><div className="mb-1 text-xs text-zinc-500">Сравнение: измени одну букву и сравни хеши</div><input value={u} onChange={(e) => setU(e.target.value)} className="mono mb-2 w-full rounded border border-edge bg-black/40 px-2 py-1 text-sm outline-none focus:border-neon" />
      <div className="mono break-all text-[11px] leading-relaxed">{[...sha256Hex(t)].map((c, i) => <span key={i} className={c === sha256Hex(u)[i] ? "text-zinc-500" : "text-red-400"}>{c}</span>)}</div><div className="mt-1 text-[11px] text-zinc-500">Красным — отличающиеся символы. Совпадает: {sha256Hex(t) === sha256Hex(u) ? "да, тексты одинаковые" : "нет"}</div></div></div>;
}
const NumField = ({ l, v, s }: { l: string; v: number; s: (n: number) => void }) => <label className="text-xs text-zinc-400">{l}<input type="number" value={v} onChange={(x) => s(Number(x.target.value))} className="mono mt-1 block w-24 rounded border border-edge bg-black/40 px-2 py-1 text-sm text-white outline-none focus:border-neon" /></label>;
function Rsa() {
  const [p, setP] = useState(11); const [q, setQ] = useState(13); const [e, setE] = useState(7); const [m, setM] = useState(9); const k = rsaKeys(p, q, e); const c = k && m < Number(k.n) ? modPow(BigInt(m), k.e, k.n) : null;
  return <div className="space-y-3"><div className="flex flex-wrap gap-3"><NumField l="p (простое)" v={p} s={setP} /><NumField l="q (простое)" v={q} s={setQ} /><NumField l="e (экспонента)" v={e} s={setE} /><NumField l="Сообщение m (число)" v={m} s={setM} /></div>
    {k ? <div className="mono space-y-1 rounded-lg border border-edge bg-black/30 p-3 text-sm"><div>n = p × q = <b className="text-neon">{String(k.n)}</b></div><div>φ = (p−1)(q−1) = <b>{(p - 1) * (q - 1)}</b></div><div>Открытый ключ: (e={String(k.e)}, n={String(k.n)})</div><div>Закрытый ключ: d = <b className="text-cy">{String(k.d)}</b></div>{c !== null ? <><div>Шифртекст c = m^e mod n = <b className="text-amber-300">{String(c)}</b></div><div>Расшифровка c^d mod n = <b className="text-neon">{String(modPow(c, k.d, k.n))}</b></div></> : <div className="text-red-300">m должно быть меньше n</div>}</div> : <div className="rounded-lg border border-red-400/30 bg-red-400/5 p-3 text-sm text-red-200">Эти числа не подходят: нужны простые p, q и e без общих делителей с φ.</div>}
    <p className="text-xs text-zinc-500">Это учебный RSA на очень маленьких числах — настоящие ключи длиннее в сотни раз.</p></div>;
}
export function CryptoTool() {
  const [t, setT] = useState("c");
  return <div><Tabs value={t} onChange={setT} tabs={[{ id: "c", label: "Шифры и кодировки" }, { id: "h", label: "Хеши" }, { id: "r", label: "RSA" }]} className="mb-3" />{t === "c" ? <Ciphers /> : t === "h" ? <Hashes /> : <Rsa />}</div>;
}
export function PassTool() {
  const [pw, setPw] = useState(""); const [show, setShow] = useState(false); const s = strength(pw); const col = s.bits < 28 ? "#f87171" : s.bits < 45 ? "#fb923c" : s.bits < 60 ? "#fbbf24" : s.bits < 80 ? "#a3e635" : "#2eea7b";
  return <div className="space-y-3"><div className="flex gap-2"><input type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Введи тестовый пароль (нигде не сохраняется)" autoComplete="off" className="mono flex-1 rounded-lg border border-edge bg-black/40 px-3 py-2 text-sm outline-none focus:border-neon" /><button onClick={() => setShow(!show)} className="rounded-lg border border-edge px-3 text-xs text-zinc-400">{show ? "Скрыть" : "Показать"}</button></div>
    <div><div className="mb-1 flex justify-between text-xs"><span style={{ color: col }}>{pw ? s.label : "—"}</span><span className="text-zinc-500">≈ {s.bits} бит · подбор: {pw ? crackTime(s.bits) : "—"}</span></div><div className="h-2 rounded bg-white/5"><div className="h-full rounded transition-all" style={{ width: `${Math.min(100, (s.bits / 90) * 100)}%`, background: col }} /></div></div>
    <ul className="grid gap-1 text-xs sm:grid-cols-2">{s.checks.map((c) => <li key={c.l} className={c.ok ? "text-neon" : "text-zinc-500"}>{c.ok ? "✔" : "○"} {c.l}</li>)}</ul>
    <div><div className="text-xs text-zinc-500">Так выглядит хеш SHA-256 (его хранят вместо пароля):</div><div className="mono break-all text-[11px] text-cy">{pw ? sha256Hex(pw) : "—"}</div></div><p className="text-[11px] text-zinc-500">Пароль не сохраняется и никуда не отправляется — расчёт идёт в твоём браузере.</p></div>;
}
