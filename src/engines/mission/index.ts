// Mission Engine: проверка выполнения заданий по реальному состоянию симуляций
import type { CheckCtx, FsCheck, JsTest, Q, Email, Rule, NetResult, TaskSpec } from "@/types";
import { runPython, type PyIO } from "@/engines/python";
import { VirtualFS, HOME } from "@/engines/filesystem";

export interface CheckResult { ok: boolean; items: { label: string; ok: boolean; note?: string }[]; msg: string }
export const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
const res = (items: CheckResult["items"], okMsg = "Всё верно!", badMsg = "Пока не всё выполнено — смотри чек-лист."): CheckResult => { const ok = items.every((i) => i.ok); return { ok, items, msg: ok ? okMsg : badMsg }; };

export function checkFs(checks: FsCheck[], ctx: CheckCtx): CheckResult {
  return res(checks.map((c) => { let ok = false; try { ok = c.ok(ctx); } catch { ok = false; } return { label: c.label, ok }; }));
}
export function checkAnswers(qs: Q[], ans: string[]): CheckResult {
  const items = qs.map((q, i) => ({ label: q.q, ok: !!ans[i]?.trim() && q.ok.some((p) => new RegExp("^(?:" + p + ")$", "i").test(norm(ans[i]))) }));
  const bad = items.filter((i) => !i.ok).length;
  return res(items, "Ответ верный!", bad === items.length && items.length > 1 ? "Пока ни один ответ не подошёл. Внимательно изучи данные." : "Не все ответы верны. Проверь данные ещё раз.");
}
export function checkOrder(correct: string[], cur: string[]): CheckResult {
  const items = correct.map((c, i) => ({ label: `Шаг ${i + 1}`, ok: cur[i] === c }));
  const n = items.filter((i) => i.ok).length;
  return { ok: n === correct.length, items, msg: n === correct.length ? "Порядок верный!" : `На своих местах ${n} из ${correct.length}. Подумай, что должно идти раньше.` };
}
export function checkMatch(pairs: [string, string][], ans: Record<string, string>): CheckResult {
  return res(pairs.map(([l, r]) => ({ label: l, ok: ans[l] === r })), "Все пары совпали!", "Есть неверные пары.");
}
export function checkMail(emails: Email[], verdict: Record<string, boolean | undefined>, flags: Record<string, string[]>): CheckResult {
  const items: CheckResult["items"] = [];
  for (const e of emails) {
    const v = verdict[e.id]; const want = !!e.phish;
    if (v === undefined) { items.push({ label: `«${e.subject}»`, ok: false, note: "не классифицировано" }); continue; }
    if (v !== want) { items.push({ label: `«${e.subject}»`, ok: false, note: want ? "это фишинг — ты пропустил обман" : "это безопасное письмо" }); continue; }
    if (want) { const f = flags[e.id] || []; const miss = (e.flags || []).filter((x) => !f.includes(x)); const extra = f.filter((x) => !(e.flags || []).includes(x));
      items.push({ label: `«${e.subject}»`, ok: !miss.length && !extra.length, note: miss.length ? "найдены не все признаки обмана" : extra.length ? "отмечен признак, которого нет в письме" : undefined }); }
    else items.push({ label: `«${e.subject}»`, ok: true });
  }
  return res(items, "Все письма классифицированы верно!", "Есть ошибки в классификации или признаках.");
}
export function checkRules(rules: Rule[], s: Record<string, any>, net?: NetResult): CheckResult {
  return res(rules.map((r) => { let ok = false; try { ok = r.ok(s, net); } catch { ok = false; } return { label: r.label, ok }; }), "Настройки верны — проверка пройдена!", "Настройки пока не подходят. Посмотри, какие условия не выполнены.");
}
export function fsIO(fs: VirtualFS, cwd = HOME): PyIO {
  return {
    read: (p) => { try { return fs.read(VirtualFS.resolve(p, cwd)); } catch { return null; } },
    write: (p, d) => { fs.write(VirtualFS.resolve(p, cwd), d); },
    list: (p) => { try { return fs.list(VirtualFS.resolve(p, cwd)).map(([n]) => n); } catch { return null; } },
    exists: (p) => fs.exists(VirtualFS.resolve(p, cwd)),
  };
}
export function checkPython(spec: Extract<TaskSpec, { kind: "py" }>, code: string, fs: VirtualFS, ctx: Omit<CheckCtx, "fs">): CheckResult {
  const items: CheckResult["items"] = [];
  const syn = runPython(code, null);
  if (syn.err && /SyntaxError|IndentationError/.test(syn.err)) return { ok: false, items: [{ label: "Код запускается без синтаксических ошибок", ok: false, note: syn.err.split("\n").slice(-2).join(" ") }], msg: "В коде синтаксическая ошибка." };
  for (const [label, re] of spec.need || []) items.push({ label, ok: new RegExp(re).test(code) });
  for (const t of spec.tests) {
    if (spec.files) fs.seed(spec.files, "");
    const r = runPython(code + "\n" + t.pre, fsIO(fs)); const out = r.out.trim().replace(/\r/g, "");
    const ok = !r.err && (t.out.startsWith("/") ? new RegExp(t.out.slice(1, -1)).test(out) : out === t.out.trim());
    items.push({ label: t.label, ok, note: ok ? undefined : r.err ? r.err.split("\n").pop() : `получено: ${out.slice(0, 60) || "(пусто)"}` });
  }
  if (spec.after) items.push(...checkFs(spec.after, { ...ctx, fs }).items);
  return res(items, "Код работает правильно на всех проверках!", "Код пока не проходит все проверки.");
}

// ---------- Безопасность веб-моделей ----------
/** Анализирует SQL-строку: есть ли «лишний» код вне строковых литералов */
export function sqlInjectable(sql: string): boolean {
  let outside = ""; let inStr = false;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i];
    if (inStr) { if (c === "'") { if (sql[i + 1] === "'") { i++; continue; } inStr = false; } continue; }
    if (c === "'") { inStr = true; continue; } outside += c;
  }
  return inStr || /\b(or|union|drop)\b|--|;|\/\*/i.test(outside);
}
export const xssDetected = (html: string) => (html.match(/<[^>]*>?/g) || []).some((t) => /^<\s*\/?\s*(script|img|iframe|svg|body|object|embed|link|style)\b/i.test(t) || /\son\w+\s*=/i.test(t) || /javascript:/i.test(t));

/** Запуск пользовательского JS в воркере с таймаутом (защита от бесконечных циклов) */
export function runJsFn(code: string, fn: string, argsList: unknown[][]): Promise<{ res: any[]; err?: string }> {
  return new Promise((resolve) => {
    const src = `onmessage=function(e){try{${code.replace(/<\/script>/gi, "")}\n;var f=typeof ${fn}==='function'?${fn}:null;if(!f){postMessage({err:'Функция ${fn} не найдена'});return}var out=e.data.map(function(a){try{return {v:f.apply(null,a)}}catch(x){return {e:String(x)}}});postMessage({res:out})}catch(x){postMessage({err:String(x)})}}`;
    let w: Worker; let url = "";
    try { url = URL.createObjectURL(new Blob([src], { type: "application/javascript" })); w = new Worker(url); } catch (e) { resolve({ res: [], err: "Не удалось запустить песочницу: " + (e as Error).message }); return; }
    const t = setTimeout(() => { w.terminate(); URL.revokeObjectURL(url); resolve({ res: [], err: "Код выполняется слишком долго (бесконечный цикл?)" }); }, 1500);
    w.onmessage = (m) => { clearTimeout(t); w.terminate(); URL.revokeObjectURL(url); const d = m.data; if (d.err) resolve({ res: [], err: d.err }); else resolve({ res: d.res.map((x: any) => (x.e ? { __err: x.e } : x.v)) }); };
    w.onerror = (e) => { clearTimeout(t); w.terminate(); URL.revokeObjectURL(url); resolve({ res: [], err: e.message || "Ошибка в коде" }); };
    w.postMessage(argsList);
  });
}
export async function checkJs(tests: JsTest[], code: string, fn: string): Promise<CheckResult> {
  const r = await runJsFn(code, fn, tests.map((t) => t.args));
  if (r.err) return { ok: false, items: [{ label: "Код запускается", ok: false, note: r.err }], msg: "Код не запустился: " + r.err };
  return res(tests.map((t, i) => { const v = r.res[i]; let ok = false; try { ok = !(v && v.__err) && t.cond(v, t.args); } catch { ok = false; } return { label: t.label, ok, note: v && v.__err ? v.__err : undefined }; }), "Защита работает — все проверки пройдены!", "Уязвимость ещё не устранена или функция работает неверно.");
}
