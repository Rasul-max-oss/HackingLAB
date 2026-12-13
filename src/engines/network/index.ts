// Network Simulator: виртуальная сеть, DNS, маршрутизация, клиент-сервер (внутри браузера, без реальной сети)
import { WORLD } from "@/data/world";
import type { NetResult, NetStep } from "@/types";

export interface NetCfg { ip: string; mask: string; gw: string; dns: string; scheme: string; target: string }
export const isIp = (s: string) => { const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec((s || "").trim()); return !!m && m.slice(1).every((x) => +x <= 255); };
export const ip2n = (s: string) => s.trim().split(".").reduce((a, x) => a * 256 + +x, 0);
export const maskOk = (m: string) => { if (!isIp(m)) return false; const b = ip2n(m).toString(2).padStart(32, "0"); return /^1*0*$/.test(b); };
const sameNet = (a: string, b: string, m: string) => { const mm = ip2n(m); return (ip2n(a) & mm) >>> 0 === (ip2n(b) & mm) >>> 0; };
const TAKEN = ["10.0.0.1", "10.0.0.7", "10.0.0.9", "10.0.0.10", "10.0.0.25", "10.0.0.53", "10.0.0.60", "10.0.0.99"];

export function runNet(c: NetCfg): NetResult {
  const steps: NetStep[] = []; const S = (from: string, to: string, msg: string, ok = true) => { steps.push({ from, to, msg, ok }); return ok; };
  const fail = (err: string): NetResult => ({ ok: false, steps, err });
  if (!isIp(c.ip)) { S("PC", "PC", `IP-адрес «${c.ip}» записан неверно (нужно 4 числа от 0 до 255)`, false); return fail("Неверный IP-адрес"); }
  if (!maskOk(c.mask)) { S("PC", "PC", `Маска «${c.mask}» некорректна`, false); return fail("Неверная маска"); }
  if (TAKEN.includes(c.ip.trim())) { S("PC", "LAN", `IP ${c.ip} уже занят другим устройством — конфликт адресов!`, false); return fail("Конфликт IP-адресов"); }
  S("PC", "PC", `Сетевая карта настроена: ${c.ip} / ${c.mask}`);
  const route = (dst: string, label: string): boolean => {
    if (sameNet(c.ip, dst, c.mask)) return S("PC", label, `${dst} в моей сети → отправляю напрямую`);
    if (!isIp(c.gw)) { S("PC", "Router", `${dst} вне моей сети, а шлюз не задан или записан неверно`, false); return false; }
    if (!sameNet(c.ip, c.gw, c.mask)) { S("PC", "Router", `Шлюз ${c.gw} находится вне моей сети — до него не дотянуться`, false); return false; }
    if (c.gw.trim() !== WORLD.lan.gw) { S("PC", "Router", `По адресу ${c.gw} роутера нет — пакет потерян`, false); return false; }
    return S("PC", "Router", `${dst} вне моей сети → отправляю на шлюз ${c.gw}`);
  };
  let ip = c.target.trim();
  if (!isIp(ip)) {
    if (!isIp(c.dns)) { S("PC", "DNS", "DNS-сервер не задан или записан неверно — домен не превратить в IP", false); return fail("DNS не настроен"); }
    if (!route(c.dns.trim(), "DNS")) return fail("Нет маршрута до DNS");
    if (c.dns.trim() !== WORLD.lan.dns) { S("PC", "DNS", `Сервер ${c.dns} не отвечает на DNS-запросы (timeout)`, false); return fail("DNS-сервер не отвечает"); }
    const rec = WORLD.dns[ip];
    if (!rec) { S("DNS", "PC", `${ip} — NXDOMAIN: такого домена не существует`, false); return fail("Домен не найден (NXDOMAIN)"); }
    S("PC", "DNS", `Вопрос: какой IP у ${ip}?`); S("DNS", "PC", `Ответ: ${ip} → ${rec}`); ip = rec;
  } else S("PC", "PC", "Цель задана IP-адресом — DNS не нужен");
  if (!route(ip, "Server")) return fail("Нет маршрута до сервера");
  const srv = WORLD.servers.find((s) => s.ip === ip);
  if (!srv) { S("PC", "Server", `Хост ${ip} не отвечает (timeout)`, false); return fail("Сервер не найден"); }
  const port = c.scheme === "https" ? 443 : 80;
  S("PC", "Server", `TCP SYN → ${ip}:${port}`);
  if (!srv.ports.includes(port)) { S("Server", "PC", `Порт ${port} закрыт — Connection refused`, false); return fail(`Порт ${port} закрыт на сервере`); }
  S("Server", "PC", "SYN-ACK → соединение установлено");
  if (port === 443) S("PC", "Server", "TLS: проверка сертификата и обмен ключами (канал зашифрован)");
  S("PC", "Server", `${c.scheme.toUpperCase()} GET / (Host: ${c.target})`); S("Server", "PC", "200 OK — страница получена");
  return { ok: true, steps, ip, status: 200 };
}
