// Reward Engine / Progress Engine: уровни, ранги, достижения, навыки
import type { GameState } from "@/types";
import { ALL_TASKS, ctfTasks } from "@/data/tasks";
import { TOPICS, SKILLS } from "@/data/topics";
import { LECTURES } from "@/data/lectures";

export const need = (l: number) => 100 + 50 * (l - 1);
export function levelInfo(xp: number) {
  let l = 1; let rem = xp; while (rem >= need(l)) { rem -= need(l); l++; }
  return { level: l, into: rem, need: need(l), pct: rem / need(l) };
}
export const RANKS = [{ min: 1, name: "Cyber Rookie" }, { min: 4, name: "Junior Analyst" }, { min: 7, name: "Junior Cyber Specialist" }, { min: 10, name: "Cyber Investigator" }, { min: 14, name: "Security Specialist" }];
export const rankFor = (level: number) => [...RANKS].reverse().find((r) => level >= r.min)!.name;
export const xpForIndex = (n: number) => (n <= 3 ? 20 : n <= 6 ? 30 : n <= 9 ? 40 : 80);

export const doneIn = (s: GameState, topic: number) => ALL_TASKS.filter((t) => t.topic === topic && s.tasks[t.id]?.done).length;
export const doneCount = (s: GameState) => ALL_TASKS.filter((t) => s.tasks[t.id]?.done).length + ctfTasks().filter((t) => s.tasks[t.id]?.done).length;
export const ctfSolved = (s: GameState) => [...ALL_TASKS.filter((t) => t.topic === 15), ...ctfTasks()].filter((t) => s.tasks[t.id]?.done).length;
export const lecturesRead = (s: GameState) => LECTURES.filter((l) => (s.lectures[l.id] || 0) >= 2).length;

export interface AchDef { id: string; name: string; desc: string; icon: string; coins: number; test: (s: GameState) => boolean }
export const ACHS: AchDef[] = [
  { id: "first_task", name: "Первый шаг", desc: "Выполни первое практическое задание", icon: "Footprints", coins: 10, test: (s) => doneCount(s) >= 1 },
  { id: "first_linux", name: "Первый запуск Linux", desc: "Загрузи виртуальный Linux и войди в систему", icon: "Terminal", coins: 15, test: (s) => !!s.flags.linux_login },
  { id: "terminal_master", name: "Мастер терминала", desc: "5 заданий по Linux и 40 команд в терминале", icon: "SquareTerminal", coins: 40, test: (s) => doneIn(s, 5) >= 5 && s.stats.commands >= 40 },
  { id: "detective", name: "Цифровой детектив", desc: "5 заданий по цифровой криминалистике", icon: "Search", coins: 40, test: (s) => doneIn(s, 6) >= 5 },
  { id: "cryptographer", name: "Криптограф", desc: "5 заданий по криптографии", icon: "Lock", coins: 40, test: (s) => doneIn(s, 8) >= 5 },
  { id: "netexplorer", name: "Сетевой исследователь", desc: "6 заданий по сетям (темы 4 и 11)", icon: "Network", coins: 40, test: (s) => doneIn(s, 4) + doneIn(s, 11) >= 6 },
  { id: "defender", name: "Защитник системы", desc: "5 заданий по защите компьютера и сети", icon: "ShieldCheck", coins: 40, test: (s) => doneIn(s, 13) >= 5 },
  { id: "ctf", name: "CTF Challenger", desc: "Найди 3 флага в CTF Arena", icon: "Flag", coins: 40, test: (s) => ctfSolved(s) >= 3 },
  { id: "python", name: "Python Developer", desc: "5 заданий по Python", icon: "Code2", coins: 40, test: (s) => doneIn(s, 3) >= 5 },
  { id: "websec", name: "Web Security Analyst", desc: "5 заданий по веб-безопасности", icon: "Bug", coins: 40, test: (s) => doneIn(s, 10) >= 5 },
  { id: "specialist", name: "Cyber Specialist", desc: "Выполни все 10 заданий финального проекта", icon: "Trophy", coins: 150, test: (s) => doneIn(s, 16) >= 10 },
  { id: "reader", name: "Любознательный", desc: "Прочитай 5 лекций", icon: "BookOpen", coins: 20, test: (s) => lecturesRead(s) >= 5 },
  { id: "scholar", name: "Отличник", desc: "Пройди проверку понимания в 10 лекциях", icon: "GraduationCap", coins: 30, test: (s) => LECTURES.filter((l) => s.lectures[l.id] === 3).length >= 10 },
  { id: "shopper", name: "Первая покупка", desc: "Купи предмет в Cyber Shop", icon: "ShoppingBag", coins: 10, test: (s) => !!s.flags.purchased },
  { id: "level5", name: "Уровень 5", desc: "Достигни 5 уровня", icon: "TrendingUp", coins: 25, test: (s) => levelInfo(s.xp).level >= 5 },
];
export const ACH_GRANTS: Record<string, string[]> = { terminal_master: ["t6"], detective: ["gl3"], cryptographer: ["m2"], netexplorer: ["t7"], defender: ["n4"], ctf: ["fr5"], python: ["t8"], websec: ["te3"], specialist: ["t9", "fr4"] };

export function skillPcts(s: GameState): { skill: string; pct: number; tasks: number; done: number }[] {
  return SKILLS.map((skill) => {
    const topics = TOPICS.filter((t) => t.skill === skill).map((t) => t.id);
    const ts = [...ALL_TASKS.filter((t) => topics.includes(t.topic)), ...(skill === "Security Analysis" ? ctfTasks() : [])];
    const credit = ts.reduce((a, t) => { const p = s.tasks[t.id]; return a + (p?.done ? (p.hints > 0 ? 0.85 : 1) : 0); }, 0);
    const ls = LECTURES.filter((l) => topics.includes(l.topic)); const lc = ls.reduce((a, l) => a + ([0, 0.2, 0.6, 1][s.lectures[l.id] || 0]), 0);
    const pct = Math.round(((ts.length ? (credit / ts.length) * 85 : 0) + (ls.length ? (lc / ls.length) * 15 : 0)) * 10) / 10;
    return { skill, pct, tasks: ts.length, done: ts.filter((t) => s.tasks[t.id]?.done).length };
  });
}
