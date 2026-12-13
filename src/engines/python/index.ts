// Python Engine: безопасный учебный интерпретатор подмножества Python (работает только в браузере, без eval)
import { sha256Hex } from "@/engines/crypto";

export class F { constructor(public v: number) {} }
export class Tup { constructor(public a: any[]) {} }
export class Dict {
  m = new Map<string, [any, any]>();
  get(k: any) { return this.m.get(hk(k))?.[1]; } has(k: any) { return this.m.has(hk(k)); }
  set(k: any, v: any) { this.m.set(hk(k), [k, v]); } del(k: any) { return this.m.delete(hk(k)); }
  keys() { return [...this.m.values()].map((x) => x[0]); } vals() { return [...this.m.values()].map((x) => x[1]); } items() { return [...this.m.values()]; }
}
export class PSet { m = new Map<string, any>(); add(x: any) { this.m.set(hk(x), x); } has(x: any) { return this.m.has(hk(x)); } vals() { return [...this.m.values()]; } }
class PyExc { constructor(public type: string, public msg: string) {} }
class Mod { constructor(public name: string, public at: Record<string, any>) {} }
class PFile { buf = ""; pos = 0; closed = false; constructor(public path: string, public mode: string, public text: string) {} }
class PyFunc { constructor(public name: string, public params: any[], public body: any, public scope: Scope, public lam = false) {} }
export class PyErr extends Error { constructor(public type: string, public msg: string, public line = 0, public exc?: PyExc) { super(msg); } }
class Ret { constructor(public v: any) {} } class Brk {} class Cont {}
const hk = (k: any): string => k instanceof F ? (Number.isInteger(k.v) ? "n" + k.v : "n" + k.v) : typeof k === "number" ? "n" + k : typeof k === "boolean" ? "n" + (k ? 1 : 0) : typeof k === "string" ? "s" + k : k === null ? "N" : k instanceof Tup ? "t(" + k.a.map(hk).join(",") + ")" : (() => { throw new PyErr("TypeError", `unhashable type: '${tn(k)}'`); })();
const tn = (x: any): string => x === null ? "NoneType" : typeof x === "boolean" ? "bool" : typeof x === "number" ? "int" : x instanceof F ? "float" : typeof x === "string" ? "str" : Array.isArray(x) ? "list" : x instanceof Tup ? "tuple" : x instanceof Dict ? "dict" : x instanceof PSet ? "set" : x instanceof PyFunc || typeof x === "function" ? "function" : x instanceof PFile ? "file" : x instanceof PyExc ? x.type : "object";

// ---------- Лексер ----------
interface Tok { t: string; v: any; line: number; raw?: boolean }
const OPS3 = ["**=", "//=", "..."]; const OPS2 = ["==", "!=", "<=", ">=", "**", "//", "+=", "-=", "*=", "/=", "%=", "->"];
function lex(src: string): Tok[] {
  const toks: Tok[] = []; const n = src.length; const ind = [0]; let i = 0; let line = 1; let depth = 0; let start = true;
  const err = (m: string): never => { throw new PyErr("SyntaxError", m, line); };
  while (i < n) {
    if (start && depth === 0) {
      let col = 0; let j = i; while (src[j] === " " || src[j] === "\t") { col += src[j] === "\t" ? 4 : 1; j++; }
      if (j >= n) break;
      if (src[j] === "\n" || src[j] === "#" || src[j] === "\r") { while (j < n && src[j] !== "\n") j++; i = j + 1; line++; continue; }
      if (col > ind[ind.length - 1]) { ind.push(col); toks.push({ t: "ind", v: 0, line }); }
      else { while (col < ind[ind.length - 1]) { ind.pop(); toks.push({ t: "ded", v: 0, line }); } if (col !== ind[ind.length - 1]) throw new PyErr("IndentationError", "unindent does not match any outer indentation level", line); }
      i = j; start = false;
    }
    const c = src[i];
    if (c === "\n") { i++; if (depth === 0) { toks.push({ t: "nl", v: 0, line }); start = true; } line++; continue; }
    if (c === " " || c === "\t" || c === "\r") { i++; continue; }
    if (c === "#") { while (i < n && src[i] !== "\n") i++; continue; }
    if (c === "\\" && src[i + 1] === "\n") { i += 2; line++; continue; }
    const sm = /^([rRfFbB]{0,2})("""|'''|"|')/.exec(src.slice(i, i + 5));
    if (sm) {
      const pre = sm[1].toLowerCase(); const q = sm[2]; i += sm[0].length; let s = ""; const raw = pre.includes("r");
      for (;;) {
        if (i >= n) err("EOL while scanning string literal");
        if (src.startsWith(q, i)) { i += q.length; break; }
        if (src[i] === "\n") { if (q.length === 1) err("EOL while scanning string literal"); line++; }
        if (src[i] === "\\" && !raw) {
          const e = src[i + 1]; const m: Record<string, string> = { n: "\n", t: "\t", "\\": "\\", "'": "'", '"': '"', r: "\r", "0": "\0" };
          if (pre.includes("f") && (e === "{" || e === "}")) { s += "\\" + e; i += 2; continue; }
          if (e === "\n") { i += 2; line++; continue; } s += m[e] ?? "\\" + e; i += 2; continue;
        }
        s += src[i++];
      }
      toks.push({ t: pre.includes("f") ? "fstr" : "str", v: s, line }); continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] || ""))) {
      const m = /^(\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)/.exec(src.slice(i))!; i += m[0].length;
      const t = m[0].replace(/_/g, ""); toks.push({ t: "num", v: /[.eE]/.test(t) ? new F(parseFloat(t)) : parseInt(t, 10), line }); continue;
    }
    if (/[\p{L}_]/u.test(c)) { const m = /^[\p{L}\p{N}_]+/u.exec(src.slice(i))!; i += m[0].length; toks.push({ t: "name", v: m[0], line }); continue; }
    const o3 = src.slice(i, i + 3); const o2 = src.slice(i, i + 2);
    if (OPS3.includes(o3)) { toks.push({ t: "op", v: o3, line }); i += 3; continue; }
    if (OPS2.includes(o2)) { toks.push({ t: "op", v: o2, line }); i += 2; continue; }
    if ("+-*/%<>=()[]{},:.;@&|^~".includes(c)) { if ("([{".includes(c)) depth++; if (")]}".includes(c)) depth--; toks.push({ t: "op", v: c, line }); i++; continue; }
    err(`invalid character '${c}'`);
  }
  toks.push({ t: "nl", v: 0, line }); while (ind.length > 1) { ind.pop(); toks.push({ t: "ded", v: 0, line }); } toks.push({ t: "end", v: 0, line });
  return toks;
}

// ---------- Парсер ----------
const KW = new Set(["if", "elif", "else", "while", "for", "in", "def", "return", "break", "continue", "pass", "import", "from", "as", "try", "except", "finally", "with", "assert", "raise", "global", "del", "and", "or", "not", "is", "lambda", "True", "False", "None"]);
class Parser {
  p = 0; constructor(public t: Tok[]) {}
  cur(): Tok { return this.t[this.p]; }
  err(m = "invalid syntax"): never { throw new PyErr("SyntaxError", m, this.cur().line); }
  op(v: string) { return this.cur().t === "op" && this.cur().v === v; }
  kw(v: string) { return this.cur().t === "name" && this.cur().v === v; }
  eatOp(v: string) { if (this.op(v)) { this.p++; return true; } return false; }
  eatKw(v: string) { if (this.kw(v)) { this.p++; return true; } return false; }
  need(v: string) { if (!this.eatOp(v)) this.err(`expected '${v}'`); }
  needKw(v: string) { if (!this.eatKw(v)) this.err(`expected '${v}'`); }
  program() { const b: any[] = []; while (this.cur().t !== "end") { if (this.cur().t === "nl") { this.p++; continue; } b.push(...this.stmt()); } return b; }
  block(): any[] {
    this.need(":");
    if (this.cur().t === "nl") {
      this.p++; if (this.cur().t !== "ind") this.err("expected an indented block"); this.p++;
      const b: any[] = []; while (this.cur().t !== "ded" && this.cur().t !== "end") { if (this.cur().t === "nl") { this.p++; continue; } b.push(...this.stmt()); }
      if (this.cur().t === "ded") this.p++; return b;
    }
    return this.simple();
  }
  stmt(): any[] {
    const t = this.cur(); const line = t.line;
    if (t.t === "ind") this.err("unexpected indent");
    if (t.t === "name") {
      const v = t.v;
      if (v === "if") { this.p++; const tests: any[] = []; let c = this.test(); tests.push([c, this.block()]); let els: any[] | null = null;
        for (;;) { if (this.kw("elif")) { this.p++; c = this.test(); tests.push([c, this.block()]); } else if (this.kw("else")) { this.p++; els = this.block(); break; } else break; }
        return [{ k: "if", tests, els, line }]; }
      if (v === "while") { this.p++; const c = this.test(); return [{ k: "while", c, body: this.block(), line }]; }
      if (v === "for") { this.p++; const tg = this.targets(); this.needKw("in"); const it = this.testlist(); return [{ k: "for", tg, it, body: this.block(), line }]; }
      if (v === "def") {
        this.p++; const name = this.cur().v; this.p++; this.need("("); const params = this.params(")"); this.need(")"); if (this.eatOp("->")) this.test();
        return [{ k: "def", name, params, body: this.block(), line }];
      }
      if (v === "try") {
        this.p++; const body = this.block(); const hs: any[] = []; let fin: any[] | null = null; let els: any[] | null = null;
        while (this.kw("except")) { this.p++; let ty: any = null; let nm: string | null = null; if (!this.op(":")) { ty = this.test(); if (this.eatKw("as")) { nm = this.cur().v; this.p++; } } hs.push({ ty, nm, body: this.block() }); }
        if (this.kw("else")) { this.p++; els = this.block(); } if (this.kw("finally")) { this.p++; fin = this.block(); }
        if (!hs.length && !fin) this.err("expected 'except' or 'finally' block");
        return [{ k: "try", body, hs, fin, els, line }];
      }
      if (v === "with") { this.p++; const e = this.test(); let as: string | null = null; if (this.eatKw("as")) { as = this.cur().v; this.p++; } return [{ k: "with", e, as, body: this.block(), line }]; }
      if (v === "class") this.err("классы пока не поддерживаются в учебном интерпретаторе");
    }
    return this.simple();
  }
  params(end: string) {
    const ps: any[] = [];
    while (!this.op(end)) {
      if (this.eatOp("**")) { ps.push({ n: this.cur().v, kw: true }); this.p++; }
      else if (this.eatOp("*")) { ps.push({ n: this.cur().v, star: true }); this.p++; }
      else { const n = this.cur().v; this.p++; let d: any; if (end === ")" && this.eatOp(":")) this.test(); if (this.eatOp("=")) d = this.test(); ps.push({ n, d }); }
      if (!this.eatOp(",")) break;
    }
    return ps;
  }
  simple(): any[] {
    const out: any[] = [];
    for (;;) {
      out.push(this.small());
      if (this.eatOp(";")) { if (this.cur().t === "nl") break; continue; } break;
    }
    if (this.cur().t === "nl") this.p++; else if (this.cur().t !== "end" && this.cur().t !== "ded") this.err();
    return out;
  }
  small(): any {
    const line = this.cur().line;
    if (this.cur().t === "name") {
      const v = this.cur().v;
      if (v === "pass") { this.p++; return { k: "pass", line }; } if (v === "break") { this.p++; return { k: "brk", line }; } if (v === "continue") { this.p++; return { k: "cont", line }; }
      if (v === "return") { this.p++; const e = this.cur().t === "nl" || this.op(";") ? null : this.testlist(); return { k: "ret", e, line }; }
      if (v === "global") { this.p++; const ns = [this.cur().v]; this.p++; while (this.eatOp(",")) { ns.push(this.cur().v); this.p++; } return { k: "global", ns, line }; }
      if (v === "del") { this.p++; return { k: "del", e: this.test(), line }; }
      if (v === "assert") { this.p++; const c = this.test(); const m = this.eatOp(",") ? this.test() : null; return { k: "assert", c, m, line }; }
      if (v === "raise") { this.p++; const e = this.cur().t === "nl" ? null : this.test(); return { k: "raise", e, line }; }
      if (v === "import") { this.p++; const mods: any[] = []; do { let nm = this.cur().v; this.p++; while (this.eatOp(".")) { nm += "." + this.cur().v; this.p++; } let as = nm; if (this.eatKw("as")) { as = this.cur().v; this.p++; } mods.push([nm, as]); } while (this.eatOp(",")); return { k: "imp", mods, line }; }
      if (v === "from") { this.p++; const nm = this.cur().v; this.p++; this.needKw("import"); const names: any[] = []; do { const n = this.cur().v; this.p++; let as = n; if (this.eatKw("as")) { as = this.cur().v; this.p++; } names.push([n, as]); } while (this.eatOp(",")); return { k: "from", nm, names, line }; }
    }
    const e = this.testlist();
    if (this.eatOp("=")) {
      const tg = [e]; let val = this.testlist(); while (this.eatOp("=")) { tg.push(val); val = this.testlist(); }
      for (const t of tg) if (!["name", "idx", "attr", "tuple", "list"].includes(t.k)) this.err("cannot assign to expression");
      return { k: "assign", tg, v: val, line };
    }
    for (const o of ["+=", "-=", "*=", "/=", "//=", "%=", "**="]) if (this.eatOp(o)) return { k: "aug", op: o.slice(0, -1), tg: e, v: this.testlist(), line };
    return { k: "expr", e, line };
  }
  targets() { const e = this.postfix(); if (this.op(",")) { const items = [e]; while (this.eatOp(",")) { if (this.kw("in")) break; items.push(this.postfix()); } return { k: "tuple", items }; } return e; }
  testlist(): any { const e = this.test(); if (this.op(",")) { const items = [e]; while (this.eatOp(",")) { if (this.endExpr()) break; items.push(this.test()); } return { k: "tuple", items }; } return e; }
  endExpr() { return this.cur().t === "nl" || this.cur().t === "end" || this.op("=") || this.op(")") || this.op(":") || this.op("]"); }
  test(): any {
    if (this.kw("lambda")) { this.p++; const params = this.params(":"); this.need(":"); return { k: "lam", params, body: this.test() }; }
    const a = this.orExpr();
    if (this.kw("if")) { this.p++; const c = this.orExpr(); this.needKw("else"); const b = this.test(); return { k: "cond", c, a, b }; }
    return a;
  }
  orExpr(): any { let l = this.andExpr(); while (this.eatKw("or")) l = { k: "or", l, r: this.andExpr() }; return l; }
  andExpr(): any { let l = this.notExpr(); while (this.eatKw("and")) l = { k: "and", l, r: this.notExpr() }; return l; }
  notExpr(): any { if (this.eatKw("not")) return { k: "not", e: this.notExpr() }; return this.cmp(); }
  cmp(): any {
    const first = this.arith(); const ops: any[] = [];
    for (;;) {
      let o: string | null = null; const c = this.cur();
      if (c.t === "op" && ["==", "!=", "<", ">", "<=", ">="].includes(c.v)) { o = c.v; this.p++; }
      else if (this.kw("in")) { o = "in"; this.p++; }
      else if (this.kw("not") && this.t[this.p + 1].v === "in") { o = "not in"; this.p += 2; }
      else if (this.kw("is")) { this.p++; o = this.eatKw("not") ? "is not" : "is"; }
      if (!o) break; ops.push([o, this.arith()]);
    }
    return ops.length ? { k: "cmp", first, ops } : first;
  }
  arith(): any { let l = this.term(); while (this.op("+") || this.op("-")) { const o = this.cur().v; this.p++; l = { k: "bin", op: o, l, r: this.term(), line: this.cur().line }; } return l; }
  term(): any { let l = this.unary(); while (this.op("*") || this.op("/") || this.op("//") || this.op("%")) { const o = this.cur().v; this.p++; l = { k: "bin", op: o, l, r: this.unary(), line: this.cur().line }; } return l; }
  unary(): any { if (this.eatOp("-")) return { k: "neg", e: this.unary() }; if (this.eatOp("+")) return this.unary(); return this.power(); }
  power(): any { const b = this.postfix(); if (this.eatOp("**")) return { k: "bin", op: "**", l: b, r: this.unary(), line: this.cur().line }; return b; }
  postfix(): any {
    let e = this.atom();
    for (;;) {
      const line = this.cur().line;
      if (this.eatOp("(")) {
        const args: any[] = [];
        while (!this.op(")")) {
          if (this.eatOp("**")) args.push({ e: this.test(), dstar: true });
          else if (this.eatOp("*")) args.push({ e: this.test(), star: true });
          else if (this.cur().t === "name" && this.t[this.p + 1].t === "op" && this.t[this.p + 1].v === "=" ) { const kw = this.cur().v; this.p += 2; args.push({ e: this.test(), kw }); }
          else { const a = this.test(); if (this.kw("for")) args.push({ e: this.compr("gen", a) }); else args.push({ e: a }); }
          if (!this.eatOp(",")) break;
        }
        this.need(")"); e = { k: "call", f: e, args, line };
      } else if (this.eatOp("[")) {
        let lo: any = null; let sl = false; let hi: any = null; let st: any = null;
        if (!this.op(":")) lo = this.test();
        if (this.eatOp(":")) { sl = true; if (!this.op("]") && !this.op(":")) hi = this.test(); if (this.eatOp(":") && !this.op("]")) st = this.test(); }
        this.need("]"); e = { k: "idx", o: e, i: sl ? { k: "slice", lo, hi, st } : lo, line };
      } else if (this.eatOp(".")) { e = { k: "attr", o: e, n: this.cur().v, line }; this.p++; } else break;
    }
    return e;
  }
  compr(kind: string, e: any, e2?: any): any {
    const cl: any[] = [];
    while (this.eatKw("for")) { const tg = this.targets(); this.needKw("in"); const it = this.orExpr(); const conds: any[] = []; while (this.eatKw("if")) conds.push(this.orExpr()); cl.push({ tg, it, conds }); }
    return { k: "lc", kind, e, e2, cl };
  }
  atom(): any {
    const t = this.cur(); const line = t.line;
    if (t.t === "num") { this.p++; return { k: "num", v: t.v }; }
    if (t.t === "str") { this.p++; let s = t.v; while (this.cur().t === "str") { s += this.cur().v; this.p++; } return { k: "str", v: s }; }
    if (t.t === "fstr") { this.p++; return { k: "fstr", parts: this.fparts(t.v, line) }; }
    if (t.t === "name") {
      if (t.v === "True") { this.p++; return { k: "num", v: true }; } if (t.v === "False") { this.p++; return { k: "num", v: false }; } if (t.v === "None") { this.p++; return { k: "num", v: null }; }
      if (KW.has(t.v)) this.err(); this.p++; return { k: "name", v: t.v, line };
    }
    if (this.eatOp("(")) {
      if (this.eatOp(")")) return { k: "tuple", items: [] };
      const e = this.test(); if (this.kw("for")) { const r = this.compr("gen", e); this.need(")"); return r; }
      if (this.op(",")) { const items = [e]; while (this.eatOp(",")) { if (this.op(")")) break; items.push(this.test()); } this.need(")"); return { k: "tuple", items }; }
      this.need(")"); return e;
    }
    if (this.eatOp("[")) {
      if (this.eatOp("]")) return { k: "list", items: [] };
      const e = this.test(); if (this.kw("for")) { const r = this.compr("list", e); this.need("]"); return r; }
      const items = [e]; while (this.eatOp(",")) { if (this.op("]")) break; items.push(this.test()); } this.need("]"); return { k: "list", items };
    }
    if (this.eatOp("{")) {
      if (this.eatOp("}")) return { k: "dict", items: [] };
      const e = this.test();
      if (this.eatOp(":")) {
        const v = this.test(); if (this.kw("for")) { const r = this.compr("dict", e, v); this.need("}"); return r; }
        const items = [[e, v]]; while (this.eatOp(",")) { if (this.op("}")) break; const k = this.test(); this.need(":"); items.push([k, this.test()]); } this.need("}"); return { k: "dict", items };
      }
      if (this.kw("for")) { const r = this.compr("set", e); this.need("}"); return r; }
      const items = [e]; while (this.eatOp(",")) { if (this.op("}")) break; items.push(this.test()); } this.need("}"); return { k: "set", items };
    }
    return this.err();
  }
  fparts(s: string, line: number): any[] {
    const parts: any[] = []; let lit = ""; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === "\\" && (s[i + 1] === "{" || s[i + 1] === "}")) { lit += s[i + 1]; i += 2; continue; }
      if (c === "{" && s[i + 1] === "{") { lit += "{"; i += 2; continue; } if (c === "}" && s[i + 1] === "}") { lit += "}"; i += 2; continue; }
      if (c === "{") {
        let d = 1; let j = i + 1; while (j < s.length && d) { if (s[j] === "{") d++; else if (s[j] === "}") d--; j++; }
        if (d) throw new PyErr("SyntaxError", "f-string: expecting '}'", line);
        let inner = s.slice(i + 1, j - 1); let spec = ""; let conv = "";
        let depth = 0; let q = ""; for (let k = 0; k < inner.length; k++) { const ch = inner[k]; if (q) { if (ch === q) q = ""; } else if (ch === "'" || ch === '"') q = ch; else if ("([{".includes(ch)) depth++; else if (")]}".includes(ch)) depth--; else if (ch === ":" && !depth) { spec = inner.slice(k + 1); inner = inner.slice(0, k); break; } }
        const m = /^(.*)!([rs])$/.exec(inner); if (m) { inner = m[1]; conv = m[2]; }
        if (lit) parts.push(lit); lit = "";
        const toks = lex(inner.trim()); const pp = new Parser(toks); parts.push({ e: pp.test(), spec, conv }); i = j; continue;
      }
      lit += c; i++;
    }
    if (lit) parts.push(lit); return parts;
  }
}

// ---------- Формат ----------
const isNum = (x: any) => typeof x === "number" || x instanceof F || typeof x === "boolean";
const nv = (x: any): number => (x instanceof F ? x.v : typeof x === "boolean" ? (x ? 1 : 0) : x);
const fl = (v: number) => (Number.isInteger(v) && Math.abs(v) < 1e16 ? v.toFixed(1) : String(v));
export const pystr = (x: any): string => (typeof x === "string" ? x : pyrepr(x));
export function pyrepr(x: any): string {
  if (x === null) return "None"; if (typeof x === "boolean") return x ? "True" : "False"; if (typeof x === "number") return String(x); if (x instanceof F) return fl(x.v);
  if (typeof x === "string") return x.includes("'") && !x.includes('"') ? `"${x}"` : `'${x.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n")}'`;
  if (Array.isArray(x)) return "[" + x.map(pyrepr).join(", ") + "]"; if (x instanceof Tup) return "(" + x.a.map(pyrepr).join(", ") + (x.a.length === 1 ? ",)" : ")");
  if (x instanceof Dict) return "{" + x.items().map(([k, v]) => pyrepr(k) + ": " + pyrepr(v)).join(", ") + "}";
  if (x instanceof PSet) return x.m.size ? "{" + x.vals().map(pyrepr).join(", ") + "}" : "set()";
  if (x instanceof PyExc) return x.msg; if (x instanceof PyFunc) return `<function ${x.name}>`; if (x instanceof Mod) return `<module '${x.name}'>`;
  if (typeof x === "function") return `<built-in function ${(x as any).pyname || "f"}>`; if (x && x.cls) return `<class '${x.cls}'>`; return String(x);
}
function fmtSpec(v: any, spec: string): string {
  if (!spec) return pystr(v);
  const m = /^(?:(.)?([<>^=]))?([+\- ])?(0)?(\d+)?(,)?(?:\.(\d+))?([dfsxXbeo%]?)$/.exec(spec); if (!m) throw new PyErr("ValueError", `Invalid format specifier '${spec}'`);
  const [, fill, align, sign, zero, width, comma, prec, ty] = m; let s: string;
  if (ty === "f" || ty === "%" || ty === "e") { if (!isNum(v)) throw new PyErr("ValueError", `Unknown format code '${ty}' for object of type 'str'`); const x = nv(v) * (ty === "%" ? 100 : 1); s = ty === "e" ? x.toExponential(prec ? +prec : 6) : x.toFixed(prec ? +prec : 6); if (ty === "%") s += "%"; }
  else if (ty === "d") { if (!isNum(v) || v instanceof F) throw new PyErr("ValueError", "Unknown format code 'd' for object of type 'float'"); s = String(nv(v)); }
  else if (ty === "x") s = nv(v).toString(16); else if (ty === "X") s = nv(v).toString(16).toUpperCase(); else if (ty === "b") s = nv(v).toString(2); else if (ty === "o") s = nv(v).toString(8);
  else { s = pystr(v); if (prec !== undefined && typeof v === "string") s = s.slice(0, +prec); else if (prec !== undefined && isNum(v)) s = String(+nv(v).toPrecision(+prec)); }
  if (comma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (sign === "+" && isNum(v) && nv(v) >= 0) s = "+" + s;
  const w = width ? +width : 0;
  if (s.length < w) { const al = align || (zero ? "=" : isNum(v) ? ">" : "<"); const f = fill || (zero ? "0" : " "); const pad = f.repeat(w - s.length);
    if (al === "<") s += pad; else if (al === ">") s = pad + s; else if (al === "^") { const l = Math.floor(pad.length / 2); s = f.repeat(l) + s + f.repeat(pad.length - l); } else { const sg = /^[+-]/.test(s) ? s[0] : ""; s = sg + pad + s.slice(sg.length); } }
  return s;
}

// ---------- Интерпретатор ----------
class Scope { v = new Map<string, any>(); g = new Set<string>(); constructor(public parent: Scope | null = null) {} 
  find(n: string): Scope | null { let s: Scope | null = this; while (s) { if (s.v.has(n)) return s; s = s.parent; } return null; }
  root(): Scope { let s: Scope = this; while (s.parent) s = s.parent; return s; } }
export interface PyIO { read(p: string): string | null; write(p: string, d: string): void; list(p: string): string[] | null; exists(p: string): boolean }
export interface PyResult { ok: boolean; out: string; err: string | null }

class Interp {
  out = ""; steps = 0; line = 0; inputs: string[]; files: PFile[] = []; glob = new Scope();
  constructor(public io: PyIO | null, inputs: string[] = [], public max = 400000) { this.inputs = [...inputs]; this.setup(); }
  tick() { if (++this.steps > this.max) throw new PyErr("TimeoutError", "программа работает слишком долго — возможно, бесконечный цикл", this.line); }
  err(type: string, msg: string): never { throw new PyErr(type, msg, this.line); }
  truthy(x: any): boolean { return x === null ? false : typeof x === "boolean" ? x : typeof x === "number" ? x !== 0 : x instanceof F ? x.v !== 0 : typeof x === "string" || Array.isArray(x) ? x.length > 0 : x instanceof Tup ? x.a.length > 0 : x instanceof Dict || x instanceof PSet ? x.m.size > 0 : true; }
  eq(a: any, b: any): boolean {
    if (isNum(a) && isNum(b)) return nv(a) === nv(b); if (typeof a === "string" || typeof b === "string") return a === b; if (a === null || b === null) return a === b;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => this.eq(x, b[i]));
    if (a instanceof Tup && b instanceof Tup) return a.a.length === b.a.length && a.a.every((x, i) => this.eq(x, b.a[i]));
    if (a instanceof Dict && b instanceof Dict) return a.m.size === b.m.size && a.items().every(([k, v]) => b.has(k) && this.eq(v, b.get(k)));
    if (a instanceof PSet && b instanceof PSet) return a.m.size === b.m.size && a.vals().every((x) => b.has(x)); return a === b;
  }
  cmp(a: any, b: any): number {
    if (isNum(a) && isNum(b)) return nv(a) - nv(b); if (typeof a === "string" && typeof b === "string") return a < b ? -1 : a > b ? 1 : 0;
    const la = Array.isArray(a) ? a : a instanceof Tup ? a.a : null; const lb = Array.isArray(b) ? b : b instanceof Tup ? b.a : null;
    if (la && lb) { for (let i = 0; i < Math.min(la.length, lb.length); i++) { const c = this.cmp(la[i], lb[i]); if (c) return c; } return la.length - lb.length; }
    return this.err("TypeError", `'<' not supported between instances of '${tn(a)}' and '${tn(b)}'`);
  }
  iter(x: any): any[] {
    if (Array.isArray(x)) return x; if (typeof x === "string") return [...x]; if (x instanceof Tup) return x.a; if (x instanceof Dict) return x.keys(); if (x instanceof PSet) return x.vals();
    if (x instanceof PFile) return this.readLines(x); return this.err("TypeError", `'${tn(x)}' object is not iterable`);
  }
  readLines(f: PFile) { const t = f.text.slice(f.pos); f.pos = f.text.length; return t.match(/[^\n]*\n|[^\n]+$/g) || []; }
  binop(op: string, a: any, b: any): any {
    if (op === "+") { if (typeof a === "string" && typeof b === "string") return a + b; if (isNum(a) && isNum(b)) return a instanceof F || b instanceof F ? new F(nv(a) + nv(b)) : nv(a) + nv(b);
      if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b]; if (a instanceof Tup && b instanceof Tup) return new Tup([...a.a, ...b.a]); return this.err("TypeError", `unsupported operand type(s) for +: '${tn(a)}' and '${tn(b)}'`); }
    if (op === "*") { if (isNum(a) && isNum(b)) return a instanceof F || b instanceof F ? new F(nv(a) * nv(b)) : nv(a) * nv(b);
      if (typeof a === "string" && isNum(b)) return a.repeat(Math.max(0, nv(b))); if (typeof b === "string" && isNum(a)) return b.repeat(Math.max(0, nv(a)));
      if (Array.isArray(a) && isNum(b)) return Array.from({ length: Math.max(0, nv(b)) }, () => a).flat(); return this.err("TypeError", `unsupported operand type(s) for *: '${tn(a)}' and '${tn(b)}'`); }
    if (op === "%" && typeof a === "string") return this.pctFmt(a, b);
    if (!isNum(a) || !isNum(b)) return this.err("TypeError", `unsupported operand type(s) for ${op}: '${tn(a)}' and '${tn(b)}'`);
    const x = nv(a); const y = nv(b); const f = a instanceof F || b instanceof F;
    if (op === "-") return f ? new F(x - y) : x - y; if (op === "**") return f || y < 0 ? new F(Math.pow(x, y)) : Math.pow(x, y);
    if (y === 0) return this.err("ZeroDivisionError", op === "/" ? "division by zero" : op === "//" ? "integer division or modulo by zero" : "integer modulo by zero");
    if (op === "/") return new F(x / y); if (op === "//") { const r = Math.floor(x / y); return f ? new F(r) : r; }
    if (op === "%") { const r = ((x % y) + y) % y; return f ? new F(r) : r; } return this.err("SyntaxError", "bad operator");
  }
  pctFmt(s: string, v: any) { const args = v instanceof Tup ? [...v.a] : [v]; return s.replace(/%(\.\d+)?([sdfr%])/g, (_, p, t) => { if (t === "%") return "%"; const a = args.shift(); return t === "s" ? pystr(a) : t === "r" ? pyrepr(a) : t === "d" ? String(Math.trunc(nv(a))) : nv(a).toFixed(p ? +p.slice(1) : 6); }); }
  getItem(o: any, i: any): any {
    if (i && i.sl) {
      const arr = typeof o === "string" ? o : Array.isArray(o) ? o : o instanceof Tup ? o.a : this.err("TypeError", `'${tn(o)}' object is not subscriptable`); const n = arr.length; const st = i.st ?? 1;
      if (st === 0) this.err("ValueError", "slice step cannot be zero");
      const nm = (v: number | null, d: number) => (v === null ? d : v < 0 ? Math.max(st < 0 ? -1 : 0, n + v) : Math.min(v, st < 0 ? n - 1 : n));
      const lo = nm(i.lo, st > 0 ? 0 : n - 1); const hi = nm(i.hi, st > 0 ? n : -1); const r: any[] = [];
      for (let k = lo; st > 0 ? k < hi : k > hi; k += st) r.push((arr as any)[k]);
      return typeof o === "string" ? r.join("") : o instanceof Tup ? new Tup(r) : r;
    }
    if (o instanceof Dict) { if (!o.has(i)) this.err("KeyError", pyrepr(i)); return o.get(i); }
    const arr = typeof o === "string" ? o : Array.isArray(o) ? o : o instanceof Tup ? o.a : this.err("TypeError", `'${tn(o)}' object is not subscriptable`);
    if (!isNum(i)) this.err("TypeError", `${tn(o)} indices must be integers`);
    let k = nv(i); if (k < 0) k += arr.length; if (k < 0 || k >= arr.length) this.err("IndexError", `${tn(o)} index out of range`); return (arr as any)[k];
  }
  setItem(o: any, i: any, v: any) {
    if (o instanceof Dict) { o.set(i, v); return; }
    if (Array.isArray(o)) { let k = nv(i); if (k < 0) k += o.length; if (k < 0 || k >= o.length) this.err("IndexError", "list assignment index out of range"); o[k] = v; return; }
    this.err("TypeError", `'${tn(o)}' object does not support item assignment`);
  }
  call(f: any, args: any[], kw: Record<string, any> = {}): any {
    this.tick();
    if (typeof f === "function") return f(args, kw);
    if (f instanceof PyFunc) {
      const sc = new Scope(f.scope); const ps = f.params; let ai = 0;
      for (const p of ps) {
        if (p.star) { sc.v.set(p.n, new Tup(args.slice(ai))); ai = args.length; }
        else if (p.kw) { const d = new Dict(); for (const [k, v] of Object.entries(kw)) d.set(k, v); sc.v.set(p.n, d); }
        else if (ai < args.length) sc.v.set(p.n, args[ai++]); else if (p.n in kw) sc.v.set(p.n, kw[p.n]);
        else if (p.d) sc.v.set(p.n, this.ev(p.d, f.scope)); else this.err("TypeError", `${f.name}() missing 1 required positional argument: '${p.n}'`);
      }
      if (ai < args.length) this.err("TypeError", `${f.name}() takes ${ps.length} positional arguments but ${args.length} were given`);
      if (f.lam) return this.ev(f.body, sc);
      if (++this.depth > 200) { this.depth = 0; this.err("RecursionError", "maximum recursion depth exceeded"); }
      try { this.exec(f.body, sc); } catch (e) { if (e instanceof Ret) return e.v; throw e; } finally { this.depth--; }
      return null;
    }
    return this.err("TypeError", `'${tn(f)}' object is not callable`);
  }
  depth = 0;
  assign(t: any, v: any, sc: Scope) {
    if (t.k === "name") { const g = sc.g.has(t.v) ? sc.root() : sc; g.v.set(t.v, v); }
    else if (t.k === "idx") { const o = this.ev(t.o, sc); this.setItem(o, this.ev(t.i, sc), v); }
    else if (t.k === "attr") this.err("AttributeError", `нельзя присвоить атрибут '${t.n}'`);
    else { const items = this.iter(v); const ts = t.items; if (items.length !== ts.length) this.err("ValueError", items.length > ts.length ? `too many values to unpack (expected ${ts.length})` : `not enough values to unpack (expected ${ts.length}, got ${items.length})`); ts.forEach((x: any, i: number) => this.assign(x, items[i], sc)); }
  }
  exec(body: any[], sc: Scope) {
    for (const s of body) {
      this.line = s.line; this.tick();
      switch (s.k) {
        case "expr": this.ev(s.e, sc); break;
        case "assign": { const v = this.ev(s.v, sc); for (const t of s.tg) this.assign(t, v, sc); break; }
        case "aug": { const cur = this.ev(s.tg, sc); const r = this.ev(s.v, sc); this.assign(s.tg, Array.isArray(cur) && s.op === "+" ? (cur.push(...this.iter(r)), cur) : this.binop(s.op, cur, r), sc); break; }
        case "if": { let done = false; for (const [c, b] of s.tests) if (this.truthy(this.ev(c, sc))) { this.exec(b, sc); done = true; break; } if (!done && s.els) this.exec(s.els, sc); break; }
        case "while": { while (this.truthy(this.ev(s.c, sc))) { try { this.exec(s.body, sc); } catch (e) { if (e instanceof Brk) break; if (e instanceof Cont) continue; throw e; } this.tick(); } break; }
        case "for": { for (const x of [...this.iter(this.ev(s.it, sc))]) { this.assign(s.tg, x, sc); try { this.exec(s.body, sc); } catch (e) { if (e instanceof Brk) break; if (e instanceof Cont) continue; throw e; } } break; }
        case "def": sc.v.set(s.name, new PyFunc(s.name, s.params, s.body, sc)); break;
        case "ret": throw new Ret(s.e ? this.ev(s.e, sc) : null);
        case "brk": throw new Brk(); case "cont": throw new Cont(); case "pass": break;
        case "global": s.ns.forEach((n: string) => sc.g.add(n)); break;
        case "del": if (s.e.k === "idx") { const o = this.ev(s.e.o, sc); const i = this.ev(s.e.i, sc); if (o instanceof Dict) { if (!o.del(i)) this.err("KeyError", pyrepr(i)); } else if (Array.isArray(o)) o.splice(nv(i) < 0 ? o.length + nv(i) : nv(i), 1); } else if (s.e.k === "name") sc.v.delete(s.e.v); break;
        case "assert": if (!this.truthy(this.ev(s.c, sc))) this.err("AssertionError", s.m ? pystr(this.ev(s.m, sc)) : ""); break;
        case "raise": { if (!s.e) this.err("RuntimeError", "No active exception to reraise"); let v = this.ev(s.e, sc); if (typeof v === "function" && (v as any).exc) v = new PyExc((v as any).pyname, ""); if (!(v instanceof PyExc)) this.err("TypeError", "exceptions must derive from BaseException"); throw new PyErr(v.type, v.msg, s.line, v); }
        case "imp": for (const [nm, as] of s.mods) sc.v.set(as, this.module(nm)); break;
        case "from": { const m = this.module(s.nm); for (const [n, as] of s.names) { if (!(n in m.at)) this.err("ImportError", `cannot import name '${n}' from '${s.nm}'`); sc.v.set(as, m.at[n]); } break; }
        case "try": this.tryStmt(s, sc); break;
        case "with": { const f = this.ev(s.e, sc); if (s.as) sc.v.set(s.as, f); try { this.exec(s.body, sc); } finally { if (f instanceof PFile) this.closeFile(f); } break; }
      }
    }
  }
  tryStmt(s: any, sc: Scope) {
    try {
      try { this.exec(s.body, sc); if (s.els) this.exec(s.els, sc); }
      catch (e) {
        if (!(e instanceof PyErr) || e.type === "TimeoutError" || e.type === "SyntaxError") throw e;
        let handled = false;
        for (const h of s.hs) {
          let ok = !h.ty;
          if (h.ty) { const tys = h.ty.k === "tuple" ? h.ty.items : [h.ty]; ok = tys.some((t: any) => { const tv = this.ev(t, sc); const nm = (tv as any)?.pyname; return nm === e.type || nm === "Exception" || nm === "BaseException" || (nm === "LookupError" && (e.type === "KeyError" || e.type === "IndexError")) || (nm === "OSError" && e.type === "FileNotFoundError"); }); }
          if (ok) { if (h.nm) sc.v.set(h.nm, e.exc || new PyExc(e.type, e.msg)); this.exec(h.body, sc); handled = true; break; }
        }
        if (!handled) throw e;
      }
    } finally { if (s.fin) this.exec(s.fin, sc); }
  }
  lc(n: any, sc: Scope): any {
    const res: any[] = []; const d = new Dict(); const st = new PSet();
    const rec = (i: number, s: Scope) => {
      if (i === n.cl.length) { if (n.kind === "dict") d.set(this.ev(n.e, s), this.ev(n.e2, s)); else if (n.kind === "set") st.add(this.ev(n.e, s)); else res.push(this.ev(n.e, s)); return; }
      const c = n.cl[i];
      for (const x of this.iter(this.ev(c.it, s))) { const ns = new Scope(s); this.assign(c.tg, x, ns); if (c.conds.every((q: any) => this.truthy(this.ev(q, ns)))) rec(i + 1, ns); this.tick(); }
    };
    rec(0, new Scope(sc)); return n.kind === "dict" ? d : n.kind === "set" ? st : res;
  }
  ev(n: any, sc: Scope): any {
    switch (n.k) {
      case "num": return n.v; case "str": return n.v;
      case "fstr": return n.parts.map((p: any) => { if (typeof p === "string") return p; let v = this.ev(p.e, sc); if (p.conv === "r") v = pyrepr(v); return fmtSpec(v, p.spec.includes("{") ? p.spec.replace(/\{(\w+)\}/g, (_: string, k: string) => pystr(this.ev({ k: "name", v: k }, sc))) : p.spec); }).join("");
      case "name": { if (n.line) this.line = n.line; const s = sc.find(n.v); if (!s) this.err("NameError", `name '${n.v}' is not defined`); return s!.v.get(n.v); }
      case "list": return n.items.map((x: any) => this.ev(x, sc)); case "tuple": return new Tup(n.items.map((x: any) => this.ev(x, sc)));
      case "set": { const s = new PSet(); n.items.forEach((x: any) => s.add(this.ev(x, sc))); return s; }
      case "dict": { const d = new Dict(); for (const [k, v] of n.items) d.set(this.ev(k, sc), this.ev(v, sc)); return d; }
      case "lc": return n.kind === "gen" ? this.lc(n, sc) : this.lc(n, sc);
      case "and": { const l = this.ev(n.l, sc); return this.truthy(l) ? this.ev(n.r, sc) : l; } case "or": { const l = this.ev(n.l, sc); return this.truthy(l) ? l : this.ev(n.r, sc); }
      case "not": return !this.truthy(this.ev(n.e, sc));
      case "neg": { const v = this.ev(n.e, sc); if (!isNum(v)) this.err("TypeError", `bad operand type for unary -: '${tn(v)}'`); return v instanceof F ? new F(-v.v) : -nv(v); }
      case "cond": return this.truthy(this.ev(n.c, sc)) ? this.ev(n.a, sc) : this.ev(n.b, sc);
      case "lam": return new PyFunc("<lambda>", n.params, n.body, sc, true);
      case "bin": { const l = this.ev(n.l, sc); const r = this.ev(n.r, sc); if (n.line) this.line = n.line; return this.binop(n.op, l, r); }
      case "cmp": {
        let l = this.ev(n.first, sc);
        for (const [op, rn] of n.ops) {
          const r = this.ev(rn, sc); let ok: boolean;
          if (op === "==") ok = this.eq(l, r); else if (op === "!=") ok = !this.eq(l, r); else if (op === "is") ok = l === r || (isNum(l) && isNum(r) && nv(l) === nv(r) && typeof l === typeof r); else if (op === "is not") ok = !(l === r);
          else if (op === "in" || op === "not in") { const has = typeof r === "string" ? (typeof l === "string" ? r.includes(l) : this.err("TypeError", "'in <string>' requires string as left operand")) : r instanceof Dict || r instanceof PSet ? r.has(l) : this.iter(r).some((x) => this.eq(x, l)); ok = op === "in" ? has : !has; }
          else { const c = this.cmp(l, r); ok = op === "<" ? c < 0 : op === ">" ? c > 0 : op === "<=" ? c <= 0 : c >= 0; }
          if (!ok) return false; l = r;
        }
        return true;
      }
      case "attr": { if (n.line) this.line = n.line; return this.attr(this.ev(n.o, sc), n.n); }
      case "idx": { if (n.line) this.line = n.line; const o = this.ev(n.o, sc); if (n.i && n.i.k === "slice") { const g = (x: any) => (x ? nv(this.ev(x, sc)) : null); return this.getItem(o, { sl: true, lo: g(n.i.lo), hi: g(n.i.hi), st: g(n.i.st) }); } return this.getItem(o, this.ev(n.i, sc)); }
      case "call": {
        if (n.line) this.line = n.line; const f = this.ev(n.f, sc); const args: any[] = []; const kw: Record<string, any> = {};
        for (const a of n.args) { const v = this.ev(a.e, sc); if (a.star) args.push(...this.iter(v)); else if (a.dstar) (v as Dict).items().forEach(([k, x]) => (kw[k] = x)); else if (a.kw) kw[a.kw] = v; else args.push(v); }
        if (n.line) this.line = n.line; return this.call(f, args, kw);
      }
    }
    return this.err("SyntaxError", "unsupported: " + n.k);
  }
  module(nm: string): Mod {
    const num = (x: any) => nv(x);
    const mods: Record<string, Record<string, any>> = {
      math: { pi: new F(Math.PI), e: new F(Math.E), sqrt: (a: any[]) => { if (num(a[0]) < 0) this.err("ValueError", "math domain error"); return new F(Math.sqrt(num(a[0]))); }, floor: (a: any[]) => Math.floor(num(a[0])), ceil: (a: any[]) => Math.ceil(num(a[0])), pow: (a: any[]) => new F(Math.pow(num(a[0]), num(a[1]))), log: (a: any[]) => new F(a[1] ? Math.log(num(a[0])) / Math.log(num(a[1])) : Math.log(num(a[0]))), log2: (a: any[]) => new F(Math.log2(num(a[0]))), fabs: (a: any[]) => new F(Math.abs(num(a[0]))) },
      string: { ascii_lowercase: "abcdefghijklmnopqrstuvwxyz", ascii_uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", digits: "0123456789", punctuation: "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~" },
      hashlib: { sha256: (a: any[]) => new Mod("hash", { hexdigest: () => sha256Hex(String(a[0] ?? "")) }) },
      os: { listdir: (a: any[]) => { const l = this.io?.list(a[0] ?? "."); if (!l) this.err("FileNotFoundError", `[Errno 2] No such file or directory: '${a[0] ?? "."}'`); return l; }, getcwd: () => "/home/student", path: new Mod("os.path", { exists: (a: any[]) => !!this.io?.exists(a[0]), join: (a: any[]) => a.join("/").replace(/\/+/g, "/"), basename: (a: any[]) => String(a[0]).split("/").pop(), splitext: (a: any[]) => { const s = String(a[0]); const i = s.lastIndexOf("."); return i > 0 ? new Tup([s.slice(0, i), s.slice(i)]) : new Tup([s, ""]); } }) },
      re: {
        findall: (a: any[]) => { const m = String(a[1]).match(new RegExp(a[0], "g")); return m || []; },
        search: (a: any[]) => { const m = new RegExp(a[0]).exec(String(a[1])); return m ? new Mod("match", { group: (g: any[]) => m[g[0] ?? 0] ?? null, start: () => m.index }) : null; },
        match: (a: any[]) => { const m = new RegExp("^(?:" + a[0] + ")").exec(String(a[1])); return m ? new Mod("match", { group: (g: any[]) => m[g[0] ?? 0] ?? null, start: () => 0 }) : null; },
        sub: (a: any[]) => String(a[2]).replace(new RegExp(a[0], "g"), String(a[1])), split: (a: any[]) => String(a[1]).split(new RegExp(a[0])),
      },
    };
    const m = mods[nm]; if (!m) this.err("ModuleNotFoundError", `No module named '${nm}'`); return new Mod(nm, m);
  }
  closeFile(f: PFile) { if (f.closed) return; f.closed = true; if (f.mode !== "r" && this.io) this.io.write(f.path, f.buf); }
  attr(o: any, n: string): any {
    if (o instanceof Mod) { if (!(n in o.at)) this.err("AttributeError", `module '${o.name}' has no attribute '${n}'`); return o.at[n]; }
    const bound = (fn: (a: any[], kw: Record<string, any>) => any) => fn;
    const miss = (): never => this.err("AttributeError", `'${tn(o)}' object has no attribute '${n}'`);
    if (typeof o === "string") {
      const s = o;
      const m: Record<string, any> = {
        upper: () => s.toUpperCase(), lower: () => s.toLowerCase(), strip: (a: any[]) => (a[0] ? s.replace(new RegExp(`^[${esc(a[0])}]+|[${esc(a[0])}]+$`, "g"), "") : s.trim()), lstrip: (a: any[]) => (a[0] ? s.replace(new RegExp(`^[${esc(a[0])}]+`), "") : s.trimStart()), rstrip: (a: any[]) => (a[0] ? s.replace(new RegExp(`[${esc(a[0])}]+$`), "") : s.trimEnd()),
        split: (a: any[]) => { if (a[0] === undefined || a[0] === null) return s.split(/\s+/).filter(Boolean); const r = s.split(a[0]); if (a[1] !== undefined && a[1] >= 0 && r.length > a[1] + 1) return [...r.slice(0, a[1]), r.slice(a[1]).join(a[0])]; return r; },
        join: (a: any[]) => this.iter(a[0]).map((x) => (typeof x === "string" ? x : this.err("TypeError", `sequence item: expected str instance, ${tn(x)} found`))).join(s), replace: (a: any[]) => s.split(a[0]).join(a[1]),
        startswith: (a: any[]) => (a[0] instanceof Tup ? a[0].a : [a[0]]).some((p: string) => s.startsWith(p)), endswith: (a: any[]) => (a[0] instanceof Tup ? a[0].a : [a[0]]).some((p: string) => s.endsWith(p)),
        find: (a: any[]) => s.indexOf(a[0]), index: (a: any[]) => { const i = s.indexOf(a[0]); if (i < 0) this.err("ValueError", "substring not found"); return i; }, count: (a: any[]) => (a[0] ? s.split(a[0]).length - 1 : s.length + 1),
        isdigit: () => /^\d+$/.test(s), isalpha: () => /^[\p{L}]+$/u.test(s), isalnum: () => /^[\p{L}\d]+$/u.test(s), isspace: () => /^\s+$/.test(s), isupper: () => s !== s.toLowerCase() && s === s.toUpperCase(), islower: () => s !== s.toUpperCase() && s === s.toLowerCase(),
        title: () => s.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, p, c) => p + c.toUpperCase()), capitalize: () => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(), swapcase: () => [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join(""),
        zfill: (a: any[]) => s.padStart(a[0], "0"), ljust: (a: any[]) => s.padEnd(a[0], a[1] ?? " "), rjust: (a: any[]) => s.padStart(a[0], a[1] ?? " "), center: (a: any[]) => { const t = Math.max(0, a[0] - s.length); const l = Math.floor(t / 2); return (a[1] ?? " ").repeat(l) + s + (a[1] ?? " ").repeat(t - l); },
        splitlines: () => s.split("\n").filter((x, i, arr) => !(i === arr.length - 1 && x === "")), encode: () => s,
        format: (a: any[], kw: Record<string, any>) => { let i = 0; return s.replace(/\{([^{}:]*)(?::([^{}]*))?\}/g, (_, k, sp) => fmtSpec(k === "" ? a[i++] : /^\d+$/.test(k) ? a[+k] : kw[k], sp || "")); },
      };
      return m[n] ?? miss();
    }
    if (Array.isArray(o)) {
      const m: Record<string, any> = {
        append: (a: any[]) => { o.push(a[0]); return null; }, extend: (a: any[]) => { o.push(...this.iter(a[0])); return null; }, insert: (a: any[]) => { o.splice(a[0] < 0 ? Math.max(0, o.length + a[0]) : a[0], 0, a[1]); return null; },
        pop: (a: any[]) => { if (!o.length) this.err("IndexError", "pop from empty list"); const i = a[0] === undefined ? o.length - 1 : a[0] < 0 ? o.length + a[0] : a[0]; if (i < 0 || i >= o.length) this.err("IndexError", "pop index out of range"); return o.splice(i, 1)[0]; },
        remove: (a: any[]) => { const i = o.findIndex((x) => this.eq(x, a[0])); if (i < 0) this.err("ValueError", "list.remove(x): x not in list"); o.splice(i, 1); return null; },
        index: (a: any[]) => { const i = o.findIndex((x) => this.eq(x, a[0])); if (i < 0) this.err("ValueError", `${pyrepr(a[0])} is not in list`); return i; }, count: (a: any[]) => o.filter((x) => this.eq(x, a[0])).length,
        sort: (_: any[], kw: Record<string, any>) => { this.sortIn(o, kw); return null; }, reverse: () => { o.reverse(); return null; }, copy: () => [...o], clear: () => { o.length = 0; return null; },
      };
      return m[n] ?? miss();
    }
    if (o instanceof Dict) {
      const m: Record<string, any> = {
        get: (a: any[]) => (o.has(a[0]) ? o.get(a[0]) : a[1] ?? null), keys: () => o.keys(), values: () => o.vals(), items: () => o.items().map(([k, v]) => new Tup([k, v])),
        update: (a: any[]) => { (a[0] as Dict).items().forEach(([k, v]) => o.set(k, v)); return null; }, pop: (a: any[]) => { if (o.has(a[0])) { const v = o.get(a[0]); o.del(a[0]); return v; } if (a.length > 1) return a[1]; return this.err("KeyError", pyrepr(a[0])); },
        setdefault: (a: any[]) => { if (!o.has(a[0])) o.set(a[0], a[1] ?? null); return o.get(a[0]); }, copy: () => { const d = new Dict(); o.items().forEach(([k, v]) => d.set(k, v)); return d; }, clear: () => { o.m.clear(); return null; },
      };
      return m[n] ?? miss();
    }
    if (o instanceof PSet) {
      const m: Record<string, any> = { add: (a: any[]) => { o.add(a[0]); return null; }, remove: (a: any[]) => { if (!o.m.delete(hk(a[0]))) this.err("KeyError", pyrepr(a[0])); return null; }, discard: (a: any[]) => { o.m.delete(hk(a[0])); return null; },
        union: (a: any[]) => { const s = new PSet(); o.vals().concat(this.iter(a[0])).forEach((x) => s.add(x)); return s; }, intersection: (a: any[]) => { const s = new PSet(); const b = new PSet(); this.iter(a[0]).forEach((x) => b.add(x)); o.vals().filter((x) => b.has(x)).forEach((x) => s.add(x)); return s; }, difference: (a: any[]) => { const s = new PSet(); const b = new PSet(); this.iter(a[0]).forEach((x) => b.add(x)); o.vals().filter((x) => !b.has(x)).forEach((x) => s.add(x)); return s; } };
      return m[n] ?? miss();
    }
    if (o instanceof PFile) {
      const m: Record<string, any> = {
        read: () => { const t = o.text.slice(o.pos); o.pos = o.text.length; return t; }, readline: () => { const i = o.text.indexOf("\n", o.pos); const e = i < 0 ? o.text.length : i + 1; const t = o.text.slice(o.pos, e); o.pos = e; return t; }, readlines: () => this.readLines(o),
        write: (a: any[]) => { if (o.mode === "r") this.err("UnsupportedOperation", "not writable"); o.buf += pystr(a[0]); return String(a[0]).length; }, close: () => { this.closeFile(o); return null; },
      };
      return m[n] ?? miss();
    }
    if (o instanceof PyExc) { if (n === "args") return new Tup([o.msg]); return miss(); }
    if (typeof o === "function" && (o as any).pyname && n === "__name__") return (o as any).pyname;
    void bound; return miss();
  }
  sortIn(arr: any[], kw: Record<string, any>) {
    const key = kw.key; const keys = arr.map((x) => (key ? this.call(key, [x]) : x)); const idx = arr.map((_, i) => i);
    idx.sort((a, b) => this.cmp(keys[a], keys[b])); const sorted = idx.map((i) => arr[i]); if (kw.reverse && this.truthy(kw.reverse)) sorted.reverse(); sorted.forEach((x, i) => (arr[i] = x));
  }
  setup() {
    const G = this.glob.v; const def = (name: string, f: (a: any[], kw: Record<string, any>) => any) => { (f as any).pyname = name; G.set(name, f); };
    def("print", (a, kw) => { this.out += a.map(pystr).join(kw.sep ?? " ") + (kw.end ?? "\n"); return null; });
    def("len", (a) => { const x = a[0]; if (typeof x === "string" || Array.isArray(x)) return x.length; if (x instanceof Tup) return x.a.length; if (x instanceof Dict || x instanceof PSet) return x.m.size; return this.err("TypeError", `object of type '${tn(x)}' has no len()`); });
    def("range", (a) => { const [s, e, st] = a.length === 1 ? [0, nv(a[0]), 1] : [nv(a[0]), nv(a[1]), a[2] !== undefined ? nv(a[2]) : 1]; if (st === 0) this.err("ValueError", "range() arg 3 must not be zero"); const r: number[] = []; for (let i = s; st > 0 ? i < e : i > e; i += st) { r.push(i); if (r.length > 2e6) this.err("MemoryError", "range слишком большой"); } return r; });
    def("int", (a) => { const x = a[0]; if (x === undefined) return 0; if (typeof x === "string") { const t = x.trim(); const b = a[1] ?? 10; if (b === 10 ? !/^[+-]?\d+$/.test(t) : Number.isNaN(parseInt(t, b))) this.err("ValueError", `invalid literal for int() with base ${b}: ${pyrepr(x)}`); return parseInt(t, b); } if (isNum(x)) return Math.trunc(nv(x)); return this.err("TypeError", `int() argument must be a string or a number, not '${tn(x)}'`); });
    def("float", (a) => { const x = a[0]; if (x === undefined) return new F(0); if (typeof x === "string") { const t = x.trim(); if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) this.err("ValueError", `could not convert string to float: ${pyrepr(x)}`); return new F(parseFloat(t)); } return new F(nv(x)); });
    def("str", (a) => (a.length ? pystr(a[0]) : "")); def("bool", (a) => this.truthy(a[0])); def("repr", (a) => pyrepr(a[0]));
    def("list", (a) => (a.length ? [...this.iter(a[0])] : [])); def("tuple", (a) => new Tup(a.length ? [...this.iter(a[0])] : []));
    def("set", (a) => { const s = new PSet(); if (a.length) this.iter(a[0]).forEach((x) => s.add(x)); return s; });
    def("dict", (a, kw) => { const d = new Dict(); if (a.length) for (const x of this.iter(a[0])) { const p = this.iter(x); d.set(p[0], p[1]); } for (const [k, v] of Object.entries(kw)) d.set(k, v); return d; });
    def("abs", (a) => (a[0] instanceof F ? new F(Math.abs(a[0].v)) : Math.abs(nv(a[0]))));
    def("sum", (a) => this.iter(a[0]).reduce((s, x) => this.binop("+", s, x), a[1] ?? 0));
    const mm = (name: string, sign: number) => def(name, (a, kw) => { const xs = a.length === 1 ? this.iter(a[0]) : a; if (!xs.length) this.err("ValueError", `${name}() arg is an empty sequence`); const k = (x: any) => (kw.key ? this.call(kw.key, [x]) : x); return xs.reduce((b, x) => (this.cmp(k(x), k(b)) * sign > 0 ? x : b)); });
    mm("max", 1); mm("min", -1);
    def("sorted", (a, kw) => { const r = [...this.iter(a[0])]; this.sortIn(r, kw); return r; }); def("reversed", (a) => [...this.iter(a[0])].reverse());
    def("enumerate", (a) => this.iter(a[0]).map((x, i) => new Tup([i + (a[1] ?? 0), x]))); def("zip", (a) => { const ls = a.map((x) => this.iter(x)); const n = Math.min(...ls.map((l) => l.length)); return Array.from({ length: n }, (_, i) => new Tup(ls.map((l) => l[i]))); });
    def("map", (a) => this.iter(a[1]).map((x) => this.call(a[0], [x]))); def("filter", (a) => this.iter(a[1]).filter((x) => this.truthy(a[0] === null ? x : this.call(a[0], [x]))));
    def("any", (a) => this.iter(a[0]).some((x) => this.truthy(x))); def("all", (a) => this.iter(a[0]).every((x) => this.truthy(x)));
    def("round", (a) => { const x = nv(a[0]); if (a[1] === undefined) { const r = Math.round(x); return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r; } const p = Math.pow(10, a[1]); return new F(Math.round((x + Number.EPSILON) * p) / p); });
    def("ord", (a) => String(a[0]).codePointAt(0)); def("chr", (a) => String.fromCodePoint(nv(a[0]))); def("hex", (a) => "0x" + nv(a[0]).toString(16)); def("bin", (a) => "0b" + nv(a[0]).toString(2));
    def("divmod", (a) => new Tup([this.binop("//", a[0], a[1]), this.binop("%", a[0], a[1])])); def("pow", (a) => this.binop("**", a[0], a[1]));
    def("type", (a) => ({ cls: tn(a[0]), toString: () => `<class '${tn(a[0])}'>` })); 
    def("isinstance", (a) => { const t = a[1] instanceof Tup ? a[1].a : [a[1]]; return t.some((x: any) => { const nm = x?.pyname; const k = tn(a[0]); return nm === k || (nm === "int" && k === "bool") || (nm === "object"); }); });
    def("input", (a) => { if (a[0] !== undefined) this.out += pystr(a[0]); if (!this.inputs.length) this.err("EOFError", "EOF when reading a line"); const v = this.inputs.shift()!; this.out += v + "\n"; return v; });
    def("open", (a) => {
      const p = String(a[0]); const mode = String(a[1] ?? "r"); if (!this.io) this.err("OSError", "файлы недоступны");
      if (mode.startsWith("r")) { const t = this.io!.read(p); if (t === null) this.err("FileNotFoundError", `[Errno 2] No such file or directory: '${p}'`); return new PFile(p, "r", t!); }
      const f = new PFile(p, mode[0], ""); if (mode.startsWith("a")) f.buf = this.io!.read(p) ?? ""; this.files.push(f); return f;
    });
    for (const e of ["Exception", "BaseException", "ValueError", "TypeError", "KeyError", "IndexError", "NameError", "ZeroDivisionError", "FileNotFoundError", "AttributeError", "AssertionError", "RuntimeError", "OSError", "LookupError", "NotImplementedError"]) {
      const f = (a: any[]) => new PyExc(e, a.length ? pystr(a[0]) : ""); (f as any).pyname = e; (f as any).exc = true; G.set(e, f);
    }
    for (const t of ["object"]) { const f = () => null; (f as any).pyname = t; G.set(t, f); }
  }
  runCode(src: string): PyResult {
    let err: string | null = null;
    try { const ast = new Parser(lex(src)).program(); this.exec(ast, this.glob); }
    catch (e) {
      if (e instanceof PyErr) err = `Traceback (most recent call last):\n  File "main.py", line ${e.line || this.line}\n${e.type}${e.msg ? ": " + e.msg : ""}`;
      else if (e instanceof Ret || e instanceof Brk || e instanceof Cont) err = `SyntaxError: '${e instanceof Ret ? "return" : e instanceof Brk ? "break" : "continue"}' вне функции или цикла`;
      else if (e instanceof RangeError) err = "RecursionError: maximum recursion depth exceeded"; else err = "InternalError: " + (e as Error).message;
    }
    for (const f of this.files) this.closeFile(f);
    return { ok: err === null, out: this.out, err };
  }
}
const esc = (s: string) => s.replace(/[\]\\^-]/g, "\\$&");
export function runPython(src: string, io: PyIO | null = null, inputs: string[] = []): PyResult { return new Interp(io, inputs).runCode(src); }
