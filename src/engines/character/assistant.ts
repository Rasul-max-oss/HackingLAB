"use client";
// Помощник: контекстные подсказки (не перекрывают рабочее пространство)
import { useSyncExternalStore } from "react";
export interface AssistMsg { id: number; text: string; emotion: "neutral" | "happy" | "focus" | "surprised"; link?: { href: string; label: string } }
let cur: AssistMsg | null = null; let n = 0; const ls = new Set<() => void>();
export const say = (text: string, emotion: AssistMsg["emotion"] = "neutral", link?: AssistMsg["link"]) => { cur = { id: ++n, text, emotion, link }; ls.forEach((f) => f()); };
export const useAssist = () => useSyncExternalStore((f) => { ls.add(f); return () => { ls.delete(f); }; }, () => cur, () => null);
