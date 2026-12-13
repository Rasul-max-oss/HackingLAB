"use client";
// Единое хранилище игры: прогресс, награды, персонаж, магазин. Бизнес-логика отделена от UI.
import { useSyncExternalStore } from "react";
import type { GameState, Item, Slot, Task, TeacherCfg } from "@/types";
import * as save from "@/engines/save";
import { VirtualFS, type FNode } from "@/engines/filesystem";
import { emit } from "@/engines/events";
import { ACHS, ACH_GRANTS, levelInfo, doneIn } from "@/engines/rewards";
import { ALL_TASKS } from "@/data/tasks";
import { TOPICS } from "@/data/topics";
import { LECTURES } from "@/data/lectures";
import { ITEMS, itemById } from "@/data/shop";

let state: GameState | null = null; let ready = false; const ls = new Set<() => void>(); let fsi: VirtualFS | null = null; let timer: ReturnType<typeof setTimeout> | null = null; let unsubFs: (() => void) | null = null;
const notify = () => ls.forEach((f) => f());
const subscribe = (f: () => void) => { ls.add(f); return () => { ls.delete(f); }; };

export function getFS(): VirtualFS {
  if (!fsi) { fsi = new VirtualFS(state?.fs ? (state.fs as FNode) : undefined); hookFs(); }
  return fsi;
}
function hookFs() { unsubFs?.(); unsubFs = fsi!.subscribe(() => { if (timer) clearTimeout(timer); timer = setTimeout(flush, 500); }); }
export function flush() { if (timer) { clearTimeout(timer); timer = null; } if (state) { if (fsi) state.fs = fsi.root; save.saveProfile(state); } }
function commit(next: GameState) { state = next; flush(); notify(); }
const mut = (f: (s: GameState) => void) => { if (!state) return; const s: GameState = { ...state, tasks: { ...state.tasks }, lectures: { ...state.lectures }, flags: { ...state.flags }, ach: { ...state.ach }, owned: [...state.owned], quizXp: { ...state.quizXp }, blockBonus: { ...state.blockBonus }, stats: { ...state.stats }, settings: { ...state.settings }, look: { ...state.look, slots: { ...state.look.slots } }, xpLog: state.xpLog, coinLog: state.coinLog, activity: state.activity }; f(s); commit(s); };
const act = (s: GameState, text: string, kind: string) => { s.activity = [{ t: Date.now(), text, kind }, ...s.activity].slice(0, 80); };

export function initStore() {
  if (ready) return; ready = true;
  const idx = save.readIndex(); let s = idx.active ? save.loadProfile(idx.active) : null;
  if (!s && idx.ids.length) { s = save.loadProfile(idx.ids[0]); }
  state = s; fsi = null; if (typeof window !== "undefined") window.addEventListener("beforeunload", flush); notify();
}
export const isReady = () => ready;
export function useGame(): GameState | null { return useSyncExternalStore(subscribe, () => state, () => null); }
export function useFsVersion(): number { const fs = getFS(); return useSyncExternalStore(fs.subscribe, fs.getVersion, () => 0); }

// ---------- Профили ----------
export function createProfile(name: string) {
  flush(); const s = save.newState(name.trim() || "Игрок"); const idx = save.readIndex(); idx.ids.push(s.id); idx.active = s.id; save.writeIndex(idx); save.saveProfile(s);
  fsi = null; state = s; notify(); emit({ type: "welcome" });
}
export function switchProfile(id: string) { flush(); const s = save.loadProfile(id); if (!s) return; const idx = save.readIndex(); idx.active = id; save.writeIndex(idx); fsi = null; state = s; notify(); }
export function logout() { flush(); const idx = save.readIndex(); idx.active = null; save.writeIndex(idx); fsi = null; state = null; notify(); }
export function deleteProfile(id: string) { const idx = save.readIndex(); idx.ids = idx.ids.filter((x) => x !== id); if (idx.active === id) idx.active = null; save.writeIndex(idx); save.removeProfile(id); if (state?.id === id) { state = null; fsi = null; } notify(); }
export function importProfile(text: string): GameState { const s = save.parseImport(text); const idx = save.readIndex(); if (!idx.ids.includes(s.id)) idx.ids.push(s.id); idx.active = s.id; save.writeIndex(idx); save.saveProfile(s); fsi = null; state = s; notify(); return s; }
export const exportCurrent = () => { flush(); return state ? save.exportJSON(state) : ""; };
export function resetProfileProgress(id: string) {
  const old = save.loadProfile(id); if (!old) return; const n = save.newState(old.name); n.id = id; n.created = old.created; n.look = old.look; save.saveProfile(n);
  if (state?.id === id) { fsi = null; state = n; notify(); }
}
export function setName(name: string) { mut((s) => { s.name = name.trim() || s.name; }); }
export function setOnboarded() { mut((s) => { s.onboarded = true; }); }

// ---------- Награды ----------
function award(s: GameState, xp: number, coins: number, why: string, extra: { lv?: boolean } = {}) {
  const before = levelInfo(s.xp).level;
  if (xp) { s.xp += xp; s.xpLog = [{ t: Date.now(), amount: xp, why }, ...s.xpLog].slice(0, 300); }
  if (coins) { s.coins += coins; s.coinLog = [{ t: Date.now(), amount: coins, why }, ...s.coinLog].slice(0, 300); }
  const after = levelInfo(s.xp).level; if (after > before) { act(s, `Новый уровень: ${after}`, "level"); emit({ type: "levelUp", data: { level: after } }); }
  void extra;
}
function evalAch(s: GameState): string[] {
  const got: string[] = [];
  for (let round = 0; round < 3; round++) {
    let any = false;
    for (const a of ACHS) if (!s.ach[a.id] && a.test(s)) {
      s.ach[a.id] = Date.now(); any = true; got.push(a.id); award(s, 0, a.coins, `Достижение: ${a.name}`); act(s, `Достижение: ${a.name}`, "ach");
      for (const g of ACH_GRANTS[a.id] || []) if (!s.owned.includes(g)) s.owned.push(g);
      emit({ type: "achievement", data: { id: a.id } });
    }
    if (!any) break;
  }
  return got;
}
export function startTask(id: string) { if (!state) return; const p = state.tasks[id]; if (p?.startedAt) return; mut((s) => { s.tasks[id] = { ...(s.tasks[id] || { done: false, attempts: 0, hints: 0, errors: [], runs: 0 }), startedAt: Date.now() }; }); }
export function recordAttempt(id: string, ok: boolean, msg: string) {
  mut((s) => { const p = { ...(s.tasks[id] || { done: false, attempts: 0, hints: 0, errors: [], runs: 0 }) }; p.attempts++; if (!ok) p.errors = [...p.errors, msg].slice(-15); s.tasks[id] = p; });
}
export function useHintLevel(id: string, level: number) { mut((s) => { const p = { ...(s.tasks[id] || { done: false, attempts: 0, hints: 0, errors: [], runs: 0 }) }; p.hints = Math.max(p.hints, level); s.tasks[id] = p; }); }
export function completeTask(task: Task) {
  if (!state) return { first: false, xp: 0, coins: 0 }; const was = state.tasks[task.id]?.done; let res = { first: !was, xp: 0, coins: 0, ach: [] as string[], bonus: 0 };
  mut((s) => {
    const p = { ...(s.tasks[task.id] || { done: false, attempts: 0, hints: 0, errors: [], runs: 0 }) };
    if (!p.done) {
      p.done = true; p.firstDone = Date.now(); p.ms = p.startedAt ? Date.now() - p.startedAt : 0; s.tasks[task.id] = p;
      award(s, task.xp, task.coins, `Задание: ${task.title}`); res.xp = task.xp; res.coins = task.coins; act(s, `Выполнено: ${task.title}`, "task");
      if (task.ctf) { s.ctfPts += task.xp; }
      if (task.topic <= 16 && !task.ctf || task.topic === 15) {
        if (doneIn(s, task.topic) >= 10 && !s.blockBonus["t" + task.topic]) { s.blockBonus["t" + task.topic] = 1; award(s, 50, 25, `Тема завершена: ${TOPICS[task.topic - 1].short}`); res.bonus += 50; act(s, `Тема завершена: ${TOPICS[task.topic - 1].title}`, "topic"); }
        const blk = TOPICS[task.topic - 1].block; const bt = TOPICS.filter((t) => t.block === blk);
        if (bt.every((t) => doneIn(s, t.id) >= 10) && !s.blockBonus["b" + blk]) { s.blockBonus["b" + blk] = 1; award(s, 150, 75, `Блок ${blk} завершён`); res.bonus += 150; act(s, `Блок ${blk} завершён!`, "topic"); }
      }
    } else { p.runs++; s.tasks[task.id] = p; }
    res.ach = evalAch(s);
  });
  if (res.first) emit({ type: "taskDone", data: { task, ...res } }); else emit({ type: "taskDone", data: { task, ...res, replay: true } });
  return res;
}
export function setFlag(name: string) { if (state?.flags[name]) return; mut((s) => { s.flags[name] = Date.now(); evalAch(s); }); }
export function countCommand() { if (!state) return; state.stats = { ...state.stats, commands: state.stats.commands + 1 }; if (state.stats.commands % 10 === 0) { mut((s) => { evalAch(s); }); } }
export function setLinuxSession(v: boolean) { mut((s) => { s.settings.linuxLoggedIn = v; }); }
export function setWallpaper(n: number) { mut((s) => { s.settings.wallpaper = n; }); }

// ---------- Лекции ----------
export function lectureOpen(id: string) { if (!state || (state.lectures[id] || 0) >= 1) return; mut((s) => { s.lectures[id] = 1; }); }
export function lectureRead(id: string) {
  if (!state || (state.lectures[id] || 0) >= 2) return; const l = LECTURES.find((x) => x.id === id)!;
  mut((s) => { s.lectures[id] = 2; s.stats.lectureReads++; award(s, 8, 4, `Лекция: ${l.title}`); act(s, `Прочитана лекция: ${l.title}`, "lecture"); evalAch(s); }); emit({ type: "lecture", data: { id, xp: 8, coins: 4 } });
}
export function lectureQuiz(id: string, ok: boolean) {
  if (!state || !ok || (state.lectures[id] || 0) === 3) return; const l = LECTURES.find((x) => x.id === id)!;
  mut((s) => { if (s.lectures[id] < 2) { s.lectures[id] = 2; s.stats.lectureReads++; award(s, 8, 4, `Лекция: ${l.title}`); } s.lectures[id] = 3; s.quizXp[id] = 1; award(s, 7, 3, `Проверка понимания: ${l.title}`); act(s, `Проверка пройдена: ${l.title}`, "lecture"); evalAch(s); });
  emit({ type: "lecture", data: { id, xp: 7, coins: 3, quiz: true } });
}

// ---------- Магазин и персонаж ----------
export function canBuy(it: Item): string | null {
  if (!state) return "Нет профиля"; if (state.owned.includes(it.id)) return "Уже куплено"; if (it.grant) return it.req?.text || "Награда";
  if (it.req?.ach && !state.ach[it.req.ach]) return `Нужно: ${it.req.text}`; if (state.coins < it.price) return "Недостаточно Cyber Coins"; return null;
}
export function buyItem(id: string): { ok: boolean; msg: string } {
  const it = itemById(id); if (!it || !state) return { ok: false, msg: "Предмет не найден" }; const e = canBuy(it); if (e) return { ok: false, msg: e };
  mut((s) => { s.coins -= it.price; s.coinLog = [{ t: Date.now(), amount: -it.price, why: `Покупка: ${it.name}` }, ...s.coinLog].slice(0, 300); s.owned.push(it.id); s.look.slots[it.slot] = it.id; s.flags.purchased = s.flags.purchased || Date.now(); act(s, `Куплено: ${it.name}`, "shop"); evalAch(s); });
  emit({ type: "purchase", data: { item: it } }); return { ok: true, msg: "Куплено и надето!" };
}
export function equip(slot: Slot, id: string) { if (!state || !state.owned.includes(id)) return; mut((s) => { s.look.slots[slot] = id; }); }
export function unequip(slot: Slot) { const none: Record<Slot, string> = { face: "f1", hair: "h8", top: "t1", bottom: "b1", shoes: "s1", gloves: "g0", glasses: "gl0", head: "hd0", mask: "m0", back: "bk0", neck: "n0", tech: "te0", bg: "bg1", frame: "fr0", fx: "fx0" }; equip(slot, none[slot]); }
export function setLook(p: Partial<Pick<GameState["look"], "skin" | "hairColor" | "eyeColor" | "anim" | "body">>) { mut((s) => { s.look = { ...s.look, ...p }; }); }
export const allItems = ITEMS;

// ---------- Преподаватель ----------
export const teacherCfg = (): TeacherCfg => save.getTeacher();
export function setTopicLocked(topic: number, locked: boolean) { const t = save.getTeacher(); t.locked = locked ? Array.from(new Set([...t.locked, topic])) : t.locked.filter((x) => x !== topic); save.setTeacher(t); notify(); }
export const useTeacher = () => { useSyncExternalStore(subscribe, () => state, () => null); return save.getTeacher(); };
export const taskTotal = ALL_TASKS.length;
