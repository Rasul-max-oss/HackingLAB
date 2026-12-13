import type { VirtualFS } from "@/engines/filesystem";

export type Hints = [string, string, string];
export interface SeedFile { p: string; c?: string; dir?: boolean; mode?: number; owner?: string }
export interface CheckCtx { fs: VirtualFS; hist: string[]; out: string; ev: string[] }
export interface FsCheck { label: string; ok: (c: CheckCtx) => boolean }

export interface FileRec { name: string; size: number; mtime: string; owner: string; perm: string; type: string; meta?: Record<string, string>; content?: string }
export interface Packet { no: number; t: number; src: string; dst: string; proto: string; sp?: number; dp?: number; len: number; info: string; payload?: string; flags?: string }
export interface Email { id: string; from: string; name: string; to: string; subject: string; date: string; body: string; links?: { text: string; href: string }[]; attach?: string; phish?: boolean; flags?: string[] }

export type View =
  | { v: "log"; title: string; lines: string[] }
  | { v: "text"; title: string; text: string }
  | { v: "files"; title: string; files: FileRec[] }
  | { v: "packets"; packets: Packet[] }
  | { v: "crypto" }
  | { v: "pass" }
  | { v: "net" }
  | { v: "mail"; emails: Email[] };

export interface Q { q: string; ok: string[]; ph?: string }
export interface Field { id: string; label: string; type: "toggle" | "select" | "text" | "range"; options?: string[]; init: string | boolean | number; help?: string; min?: number; max?: number }
export interface NetStep { from: string; to: string; msg: string; ok: boolean }
export interface NetResult { ok: boolean; steps: NetStep[]; ip?: string; status?: number; err?: string }
export interface Rule { label: string; ok: (s: Record<string, any>, net?: NetResult) => boolean }
export interface WebStep { label: string; do?: "click" | "type"; sel: string; val?: string; exists?: boolean; text?: string; style?: [string, string]; attr?: [string, string]; count?: number }
export interface JsTest { label: string; args: unknown[]; cond: (res: any, args: unknown[]) => boolean }

export type TaskSpec =
  | { kind: "term"; seed?: SeedFile[]; checks: FsCheck[]; desk?: boolean }
  | { kind: "py"; starter: string; files?: SeedFile[]; tests: { pre: string; out: string; label: string }[]; need?: [string, string][]; after?: FsCheck[] }
  | { kind: "answer"; views: View[]; qs: Q[] }
  | { kind: "order"; items: string[] }
  | { kind: "match"; pairs: [string, string][]; decoys?: string[] }
  | { kind: "mail"; emails: Email[]; flags: string[] }
  | { kind: "cfg"; fields: Field[]; rules: Rule[]; net?: { target: string }; views?: View[] }
  | { kind: "web"; html: string; css: string; js: string; steps: WebStep[] }
  | { kind: "jsfix"; starter: string; fn: string; demo: "xss" | "sql" | "plain"; tests: JsTest[] };

export interface Task {
  id: string; topic: number; n: number; title: string; story: string; goal: string; instr: string;
  hints: Hints; expl: string; spec: TaskSpec; xp: number; coins: number; ctf?: boolean; diff?: number;
}
export type Row = [string, string, string, string, Hints, string, TaskSpec];

export interface Topic { id: number; block: number; title: string; short: string; lab: string; labId: string; icon: string; skill: string; desc: string; intro: string }

export interface QuizQ { q: string; opts: string[]; ok: number; why: string }
export interface Diagram { type: "flow" | "compare" | "tree" | "layers" | "special"; title: string; nodes?: { i: string; l: string; d: string }[]; left?: { t: string; l: string[] }; right?: { t: string; l: string[] }; id?: string }
export interface Lecture {
  id: string; topic: number; title: string; intro: string; body: string[]; example: string; tools: string; fact: string; summary: string;
  diagram: Diagram; quiz: QuizQ; terms?: Record<string, string>;
}

export type Slot = "face" | "hair" | "top" | "bottom" | "shoes" | "gloves" | "glasses" | "head" | "mask" | "back" | "neck" | "tech" | "bg" | "frame" | "fx";
export interface Look { skin: string; hairColor: string; eyeColor: string; slots: Record<Slot, string>; anim: "idle" | "float" | "wave" | "none"; body: number }
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export type ShopCat = "Одежда" | "Причёски" | "Лица" | "Аксессуары" | "Обувь" | "Фоны" | "Рамки" | "Эффекты";
export interface Item { id: string; name: string; slot: Slot; cat: ShopCat; rarity: Rarity; price: number; desc: string; req?: { text: string; ach?: string; level?: number; topic?: number }; grant?: boolean; color?: string }

export interface TaskProg { done: boolean; attempts: number; hints: number; firstDone?: number; ms?: number; errors: string[]; runs: number; startedAt?: number }
export interface LogEntry { t: number; amount: number; why: string }
export interface Act { t: number; text: string; kind: string }
export interface GameState {
  version: number; id: string; name: string; created: number; onboarded: boolean;
  xp: number; coins: number; xpLog: LogEntry[]; coinLog: LogEntry[]; activity: Act[];
  tasks: Record<string, TaskProg>; lectures: Record<string, number>; quizXp: Record<string, number>;
  owned: string[]; look: Look; ach: Record<string, number>; flags: Record<string, number>;
  stats: { commands: number; lectureReads: number; playMs: number };
  fs: unknown; settings: { wallpaper: number; linuxLoggedIn: boolean }; ctfPts: number; blockBonus: Record<string, number>;
}
export interface TeacherCfg { locked: number[]; pin: string }
