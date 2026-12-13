// Save Engine: версионированное локальное хранилище (localStorage), миграции, экспорт/импорт JSON
import type { GameState, TeacherCfg } from "@/types";
import { DEFAULT_LOOK, FREE_IDS } from "@/data/shop";

export const SAVE_VERSION = 3;
const IDX = "cyberlab.index"; const PKEY = (id: string) => `cyberlab.profile.${id}`; const TKEY = "cyberlab.teacher";
export interface Index { active: string | null; ids: string[] }

export function newState(name: string): GameState {
  const id = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  return {
    version: SAVE_VERSION, id, name, created: Date.now(), onboarded: false, xp: 0, coins: 50, xpLog: [], coinLog: [{ t: Date.now(), amount: 50, why: "Стартовый бонус" }], activity: [{ t: Date.now(), text: "Создан профиль", kind: "start" }],
    tasks: {}, lectures: {}, quizXp: {}, owned: [...FREE_IDS], look: JSON.parse(JSON.stringify(DEFAULT_LOOK)), ach: {}, flags: {},
    stats: { commands: 0, lectureReads: 0, playMs: 0 }, fs: null, settings: { wallpaper: 0, linuxLoggedIn: false }, ctfPts: 0, blockBonus: {},
  };
}
/** Миграции старых версий сохранений */
export function migrate(raw: any): GameState {
  if (!raw || typeof raw !== "object") throw new Error("Неверный формат сохранения");
  const base = newState(raw.name || "Игрок"); const s: any = { ...base, ...raw };
  if ((raw.version ?? 1) < 2) { s.owned = raw.inventory || raw.owned || base.owned; s.blockBonus = {}; }
  if ((raw.version ?? 1) < 3) { s.settings = { ...base.settings, ...(raw.settings || {}) }; s.ctfPts = raw.ctfPts ?? 0; }
  s.look = { ...base.look, ...(raw.look || {}), slots: { ...base.look.slots, ...(raw.look?.slots || {}) } };
  s.owned = Array.from(new Set([...(s.owned || []), ...FREE_IDS])); s.version = SAVE_VERSION;
  s.stats = { ...base.stats, ...(raw.stats || {}) }; s.settings = { ...base.settings, ...(raw.settings || {}) };
  return s as GameState;
}
const ls = () => (typeof window === "undefined" ? null : window.localStorage);
export function readIndex(): Index { try { return JSON.parse(ls()?.getItem(IDX) || "") as Index; } catch { return { active: null, ids: [] }; } }
export function writeIndex(i: Index) { ls()?.setItem(IDX, JSON.stringify(i)); }
export function loadProfile(id: string): GameState | null { try { const r = ls()?.getItem(PKEY(id)); return r ? migrate(JSON.parse(r)) : null; } catch { return null; } }
export function saveProfile(s: GameState) { try { ls()?.setItem(PKEY(s.id), JSON.stringify(s)); } catch { /* квота */ } }
export function removeProfile(id: string) { ls()?.removeItem(PKEY(id)); }
export function allProfiles(): GameState[] { return readIndex().ids.map(loadProfile).filter(Boolean) as GameState[]; }
export function exportJSON(s: GameState): string { return JSON.stringify({ app: "cyberlab", version: SAVE_VERSION, exported: new Date().toISOString(), profile: s }, null, 2); }
export function parseImport(text: string): GameState {
  const j = JSON.parse(text); if (j.app !== "cyberlab" || !j.profile) throw new Error("Это не файл сохранения CYBER LAB");
  if (j.version > SAVE_VERSION) throw new Error("Файл создан в более новой версии платформы"); return migrate(j.profile);
}
export function getTeacher(): TeacherCfg { try { return { locked: [], pin: "1234", ...JSON.parse(ls()?.getItem(TKEY) || "{}") }; } catch { return { locked: [], pin: "1234" }; } }
export function setTeacher(t: TeacherCfg) { ls()?.setItem(TKEY, JSON.stringify(t)); }
