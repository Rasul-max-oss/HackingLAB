import type { FsCheck, Field, Q, Row, SeedFile, Task, TaskSpec, View, Rule, Hints } from "@/types";

export const xpFor = (n: number) => (n <= 3 ? 20 : n <= 6 ? 30 : n <= 9 ? 40 : 80);
export const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const LAB = "/home/student/lab/";
export const L = (p: string) => LAB + p;
export const ck = (label: string, ok: FsCheck["ok"]): FsCheck => ({ label, ok });
export const ex = (p: string, label?: string) => ck(label || `Существует ${p.replace("/home/student", "~")}`, (c) => c.fs.exists(p));
export const nex = (p: string, label?: string) => ck(label || `Не существует ${p.replace("/home/student", "~")}`, (c) => !c.fs.exists(p));
export const isd = (p: string, label?: string) => ck(label || `Папка ${p.replace("/home/student", "~")} создана`, (c) => !!c.fs.isDir(p));
export const has = (p: string, re: RegExp, label?: string) => ck(label || `Файл ${p.replace("/home/student", "~")} содержит нужный текст`, (c) => { try { return re.test(c.fs.read(p, "root")); } catch { return false; } });
export const mode = (p: string, m: number, label?: string) => ck(label || `Права ${p.replace("/home/student", "~")} = ${m.toString(8)}`, (c) => c.fs.node(p)?.m === m);
export const hist = (re: RegExp, label: string) => ck(label, (c) => c.hist.some((h) => re.test(h)));
export const outc = (re: RegExp, label: string) => ck(label, (c) => re.test(c.out));
export const evc = (name: string, label: string) => ck(label, (c) => c.ev.includes(name));
export const S = (p: string, c = "", m?: number): SeedFile => ({ p, c, mode: m });
export const D = (p: string): SeedFile => ({ p, dir: true });
export const Qs = (q: string, ...ok: string[]): Q => ({ q, ok });
export const ans = (views: View[], ...qs: Q[]): TaskSpec => ({ kind: "answer", views, qs });
export const term = (checks: FsCheck[], seed?: SeedFile[], desk = false): TaskSpec => ({ kind: "term", seed, checks, desk });
export const tg = (id: string, label: string, init: boolean, help?: string): Field => ({ id, label, type: "toggle", init, help });
export const sel = (id: string, label: string, options: string[], init: string, help?: string): Field => ({ id, label, type: "select", options, init, help });
export const txt = (id: string, label: string, init = "", help?: string): Field => ({ id, label, type: "text", init, help });
export const rng = (id: string, label: string, min: number, max: number, init: number, help?: string): Field => ({ id, label, type: "range", min, max, init, help });
export const R = (label: string, ok: Rule["ok"]): Rule => ({ label, ok });
export const netFields = (ip: string, mask: string, gw: string, dns: string, scheme = "http"): Field[] => [
  txt("ip", "IP-адрес компьютера", ip), txt("mask", "Маска сети", mask), txt("gw", "Шлюз (роутер)", gw), txt("dns", "DNS-сервер", dns), sel("scheme", "Протокол", ["http", "https"], scheme),
];
export const h = (a: string, b: string, c: string): Hints => [a, b, c];

export function mk(topic: number, rows: Row[], extra: Partial<Task> = {}): Task[] {
  return rows.map((r, i) => ({ id: `${topic}-${i + 1}`, topic, n: i + 1, title: r[0], story: r[1], goal: r[2], instr: r[3], hints: r[4], expl: r[5], spec: r[6], xp: xpFor(i + 1), coins: Math.round(xpFor(i + 1) / 2), diff: i < 3 ? 1 : i < 6 ? 2 : i < 9 ? 3 : 4, ...extra }));
}
