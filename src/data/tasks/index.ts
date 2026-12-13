import type { Task } from "@/types";
import { TASKS_1_4 } from "./t1_4";
import { TASKS_5_8 } from "./t5_8";
import { TASKS_9_12 } from "./t9_12";
import { TASKS_13_16, CTF_EXTRA } from "./t13_16";

export const ALL_TASKS: Task[] = [...TASKS_1_4, ...TASKS_5_8, ...TASKS_9_12, ...TASKS_13_16];
export const ctfTasks = (): Task[] => CTF_EXTRA;
export const taskById = (id: string): Task | undefined => ALL_TASKS.find((t) => t.id === id) || CTF_EXTRA.find((t) => t.id === id);
export const tasksOfTopic = (topic: number): Task[] => ALL_TASKS.filter((t) => t.topic === topic);
export const nextTask = (id: string): Task | undefined => { const i = ALL_TASKS.findIndex((t) => t.id === id); return i >= 0 ? ALL_TASKS[i + 1] : undefined; };
