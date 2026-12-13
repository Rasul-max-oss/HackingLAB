"use client";
import { useState } from "react";
import Link from "next/link";
import type { Task } from "@/types";
import { LinuxDesktop } from "@/features/linux/Desktop";
import { CryptoTool, PassTool } from "@/features/crypto/CryptoTool";
import { PyPlayground, CfgEnv, WebEnv, JsFixEnv } from "@/features/tasks/envs";
import { Views, PacketsView, MailClient } from "@/features/tasks/views";
import { AUTH_LINES, ACCESS_LINES, PACKETS, EMAILS } from "@/data/world";
import { ALL_TASKS } from "@/data/tasks";
import { netFields } from "@/data/tasks/helpers";
import { WORLD } from "@/data/world";

const noop = () => {};
const fake = (id: string) => ({ id }) as unknown as Task;
function NetSandbox() {
  const [t, setT] = useState("school.lab");
  return <div className="space-y-3"><label className="flex items-center gap-2 text-sm text-zinc-400">Открыть адрес: <select value={t} onChange={(e) => setT(e.target.value)} className="mono rounded-lg border border-edge bg-[#0b1119] px-2 py-1.5 text-white">{[...Object.keys(WORLD.dns), ...WORLD.servers.map((s) => s.ip), "nonexistent.lab"].map((x) => <option key={x}>{x}</option>)}</select></label>
    <CfgEnv key={t} bind={noop} spec={{ kind: "cfg", net: { target: t }, views: [{ v: "net" }], fields: netFields("10.0.0.5", "255.255.255.0", "10.0.0.1", "10.0.0.53", "http"), rules: [] }} /></div>;
}
export function LabTool({ labId }: { labId: string }) {
  switch (labId) {
    case "linux": return <LinuxDesktop height={600} />;
    case "python": case "tools": return <PyPlayground />;
    case "crypto": return <CryptoTool />;
    case "password": return <PassTool />;
    case "internet": return <NetSandbox />;
    case "webdev": return <WebEnv task={fake("pg-web")} bind={noop} spec={{ kind: "web", html: '<h1>Моя страница</h1>\n<button id="b">Нажми</button>\n<p id="o"></p>', css: "h1 { color: #0a7; }", js: "document.getElementById('b').onclick = () => { document.getElementById('o').textContent = 'Привет из JavaScript!'; };", steps: [] }} />;
    case "websec": return <JsFixEnv task={fake("pg-sec")} bind={noop} spec={{ kind: "jsfix", fn: "render", demo: "xss", starter: "function render(name) {\n  return '<h1>Привет, ' + name + '</h1>';\n}\n", tests: [] }} />;
    case "forensics": case "incident": return <Views views={[{ v: "log", title: "/var/log/auth.log", lines: AUTH_LINES }, { v: "log", title: "/var/log/access.log", lines: ACCESS_LINES }]} />;
    case "netanalysis": return <PacketsView packets={PACKETS} />;
    case "phishing": return <MailClient emails={EMAILS} />;
    case "audit": return <Views views={[{ v: "net" }]} />;
    case "defense": { const t = ALL_TASKS.find((x) => x.id === "13-10")!; return <CfgEnv key="def" live bind={noop} spec={t.spec as Extract<Task["spec"], { kind: "cfg" }>} />; }
    default: return <div className="card p-5 text-sm text-zinc-300">Этот модуль работает в <Link className="text-cy" href={labId === "ctf" ? "/ctf" : "/academy/16"}>{labId === "ctf" ? "CTF Arena" : "заданиях финальной миссии"}</Link>.</div>;
  }
}
export const LAB_CAPTION: Record<string, string> = { linux: "Персонаж работает за виртуальным компьютером", internet: "Персонаж изучает схему сети", crypto: "Персонаж работает с криптографическими инструментами", forensics: "Персонаж исследует цифровые следы", incident: "Персонаж разбирает журнал инцидента", websec: "Персонаж анализирует учебный сайт", python: "Персонаж работает с редактором кода", tools: "Персонаж собирает инструмент безопасности", defense: "Персонаж изучает настройки защиты", ctf: "Персонаж участвует в испытании", netanalysis: "Персонаж изучает сетевой трафик", phishing: "Персонаж проверяет почту на обман", password: "Персонаж проверяет надёжность паролей", webdev: "Персонаж верстает учебный сайт", audit: "Персонаж проводит аудит", final: "Персонаж проходит финальную миссию" };
