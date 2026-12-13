// Игровые события + журнал текущей сессии (команды, вывод, события) для проверки заданий
export interface GameEvent {
  type: "taskDone" | "levelUp" | "achievement" | "purchase" | "lecture" | "taskStart" | "linuxBoot" | "welcome" | "coins" | "emotion";
  data?: any;
}
type L = (e: GameEvent) => void;
const ls = new Set<L>();
export const onGameEvent = (f: L) => { ls.add(f); return () => { ls.delete(f); }; };
export const emit = (e: GameEvent) => ls.forEach((f) => f(e));

export const session = { hist: [] as string[], out: [] as string[], ev: [] as string[] };
export const logEv = (name: string) => { session.ev.push(name); };
export const mark = () => ({ h: session.hist.length, o: session.out.length, e: session.ev.length });
export const sinceMark = (m: { h: number; o: number; e: number }) => ({
  hist: session.hist.slice(m.h), out: session.out.slice(m.o).join("\n"), ev: session.ev.slice(m.e),
});
