// Terminal Engine: собственный интерпретатор команд поверх Virtual File System (реальная ОС не затрагивается)
import { VirtualFS, FsError, HOME, USERS, type FNode } from "@/engines/filesystem";
import { WORLD, PROCESSES } from "@/data/world";
import { session } from "@/engines/events";

type Tok = { v: string; q: boolean } | { op: string };
interface Res { out?: string; err?: string; code?: number; clear?: boolean; exit?: boolean }
interface Ctx { a: string[]; stdin: string | null; sh: Shell; tty: boolean }
export interface ExecResult { out: string; clear?: boolean; exit?: boolean }

const E = "\x1b[";
export const col = (c: string, t: string) => `${E}${c}m${t}${E}0m`;
const DOCS: Record<string, [string, string, string]> = {
  pwd: ["pwd", "Показать текущую папку (где ты находишься).", "pwd"],
  ls: ["ls [-l] [-a] [-h] [путь]", "Список файлов. -l подробно, -a показать скрытые (начинаются с точки).", "ls -la Documents"],
  cd: ["cd [папка]", "Перейти в папку. cd .. — наверх, cd ~ — домой.", "cd Documents"],
  tree: ["tree [-a] [-L n] [путь]", "Показать дерево папок.", "tree -L 2"],
  touch: ["touch файл...", "Создать пустой файл или обновить время изменения.", "touch notes.txt"],
  mkdir: ["mkdir [-p] папка...", "Создать папку. -p создаёт вложенные.", "mkdir -p a/b/c"],
  cat: ["cat [-n] файл...", "Показать содержимое файла.", "cat README.txt"],
  less: ["less файл", "Постраничный просмотр файла (здесь показывается целиком).", "less /var/log/syslog"],
  head: ["head [-n N] файл", "Первые N строк (по умолчанию 10).", "head -n 3 file"],
  tail: ["tail [-n N] файл", "Последние N строк.", "tail -n 5 /var/log/auth.log"],
  cp: ["cp [-r] что куда", "Копировать файл или папку (-r).", "cp a.txt backup/"],
  mv: ["mv что куда", "Переместить или переименовать.", "mv old.txt new.txt"],
  rm: ["rm [-r] [-f] файл...", "Удалить. Корзины нет — удаление насовсем!", "rm -r old_folder"],
  rmdir: ["rmdir папка", "Удалить пустую папку.", "rmdir empty"],
  whoami: ["whoami", "Показать имя текущего пользователя.", "whoami"],
  hostname: ["hostname", "Имя компьютера.", "hostname"],
  uname: ["uname [-a] [-r] [-s]", "Информация о системе и ядре.", "uname -a"],
  date: ["date", "Текущие дата и время.", "date"],
  clear: ["clear", "Очистить экран терминала (Ctrl+L).", "clear"],
  history: ["history", "Список введённых команд.", "history"],
  echo: ["echo [-n] текст", "Вывести текст. С > записывает в файл, с >> дописывает.", "echo привет > hi.txt"],
  help: ["help", "Список всех команд.", "help"],
  man: ["man команда", "Справка по команде.", "man ls"],
  grep: ["grep [-i] [-n] [-v] [-c] [-r] шаблон [файл...]", "Искать строки с шаблоном.", "grep Failed /var/log/auth.log"],
  wc: ["wc [-l] [-w] [-c] [файл]", "Посчитать строки, слова, символы.", "wc -l file.txt"],
  sort: ["sort [-r] [-n] [-u] [файл]", "Отсортировать строки.", "sort names.txt"],
  uniq: ["uniq [-c] [файл]", "Убрать подряд идущие повторы (-c — посчитать). Обычно после sort.", "sort ips.txt | uniq -c"],
  cut: ["cut -d РАЗД -f N [файл]", "Вырезать колонку из строки.", "cut -d, -f1 report.csv"],
  find: ["find [путь] [-name шаблон] [-type f|d]", "Искать файлы и папки.", "find / -name '*.log'"],
  chmod: ["chmod РЕЖИМ файл...", "Изменить права. Режим: 755, 644 или u+x, go-w.", "chmod 600 secret.txt"],
  stat: ["stat файл", "Подробные свойства файла: размер, права, владелец, время.", "stat notes.txt"],
  id: ["id", "Кто ты: uid, gid, группы.", "id"], groups: ["groups", "Группы текущего пользователя.", "groups"],
  ps: ["ps [aux]", "Запущенные процессы.", "ps aux"], uptime: ["uptime", "Сколько работает система.", "uptime"],
  ip: ["ip a", "Сетевые интерфейсы и IP-адрес.", "ip a"], ping: ["ping [-c N] хост", "Проверить связь с учебным хостом.", "ping -c 2 school.lab"],
  nslookup: ["nslookup домен", "Узнать IP-адрес домена через учебный DNS.", "nslookup school.lab"],
  df: ["df -h", "Свободное место на дисках.", "df -h"], free: ["free -h", "Память.", "free -h"],
  env: ["env", "Переменные окружения.", "env"], which: ["which команда", "Где находится команда.", "which ls"],
};
export const CMDS = [...Object.keys(DOCS), "more", "sudo", "exit", "nano", "ifconfig", "printenv", "vi"].sort();

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fdate = (t: number) => { const d = new Date(t); return `${MON[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2)} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
const glob2re = (g: string) => new RegExp("^" + g.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");

function parseFlags(args: string[], valued: string[] = []) {
  const f = new Set<string>(); const v: Record<string, string> = {}; const rest: string[] = []; let end = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (end || a === "-" || !a.startsWith("-")) { rest.push(a); continue; }
    if (a === "--") { end = true; continue; }
    if (/^-\d+$/.test(a)) { v.n = a.slice(1); continue; }
    if (a.startsWith("--")) { f.add(a.slice(2)); continue; }
    const cs = a.slice(1);
    for (let j = 0; j < cs.length; j++) { const c = cs[j]; if (valued.includes(c)) { v[c] = cs.slice(j + 1) || args[++i] || ""; break; } f.add(c); }
  }
  return { f, v, rest };
}

function tokenize(line: string, env: Record<string, string>): Tok[] | string {
  const toks: Tok[] = []; let cur = ""; let q = false; let has = false; let i = 0;
  const push = () => { if (has) { toks.push({ v: cur, q }); } cur = ""; q = false; has = false; };
  const expand = (s: string) => s.replace(/\$(\w+|\?)/g, (_, n) => env[n] ?? "");
  while (i < line.length) {
    const c = line[i];
    if (c === " " || c === "\t") { push(); i++; continue; }
    if (c === "'") { const j = line.indexOf("'", i + 1); if (j < 0) return "unexpected EOF while looking for matching `''"; cur += line.slice(i + 1, j); q = true; has = true; i = j + 1; continue; }
    if (c === '"') {
      let j = i + 1; let s = "";
      while (j < line.length && line[j] !== '"') { if (line[j] === "\\" && j + 1 < line.length) { s += line[j + 1]; j += 2; } else s += line[j++]; }
      if (j >= line.length) return "unexpected EOF while looking for matching `\"'";
      cur += expand(s); q = true; has = true; i = j + 1; continue;
    }
    if (c === "\\" && i + 1 < line.length) { cur += line[i + 1]; q = true; has = true; i += 2; continue; }
    if (c === "|" || c === ";" || c === "&" || c === ">" || c === "<") {
      if (c === ">" && /^\d$/.test(cur) && !q) { cur = ""; has = false; push(); toks.push({ op: "2>" }); i++; if (line[i] === ">") i++; continue; }
      push();
      let op = c;
      if ((c === "|" || c === "&" || c === ">") && line[i + 1] === c) { op = c + c; i++; }
      if (op === "&") return "syntax error near unexpected token `&'";
      toks.push({ op }); i++; continue;
    }
    if (c === "$") { const m = /^\$(\w+|\?)/.exec(line.slice(i)); if (m) { cur += env[m[1]] ?? ""; has = true; i += m[0].length; continue; } }
    if (c === "~" && !has && (i + 1 >= line.length || line[i + 1] === "/" || line[i + 1] === " ")) { cur += HOME; has = true; i++; continue; }
    cur += c; has = true; i++;
  }
  push();
  return toks;
}
function braces(w: string): string[] {
  const m = /^(.*?)\{([^{}]*,[^{}]*)\}(.*)$/.exec(w); if (!m) return [w];
  return m[2].split(",").flatMap((p) => braces(m[1] + p + m[3]));
}

export class Shell {
  cwd = HOME; user = "student"; history: string[] = []; env: Record<string, string>; oldpwd = HOME; onCmd?: () => void;
  constructor(public fs: VirtualFS) { this.env = { HOME, USER: "student", PWD: HOME, SHELL: "/bin/bash", HOSTNAME: "cyberlab", PATH: "/usr/local/bin:/usr/bin:/bin", LANG: "ru_RU.UTF-8", "?": "0" }; }
  prompt() { const p = this.cwd === HOME ? "~" : this.cwd.startsWith(HOME + "/") ? "~" + this.cwd.slice(HOME.length) : this.cwd; return { user: `${this.user}@cyberlab`, path: p, sign: this.user === "root" ? "#" : "$" }; }
  abs(p: string) { return VirtualFS.resolve(p, this.cwd); }

  private expandWord(w: { v: string; q: boolean }): string[] {
    if (w.q) return [w.v];
    return braces(w.v).flatMap((b) => {
      if (!/[*?]/.test(b)) return [b];
      const i = b.lastIndexOf("/"); const dir = i >= 0 ? b.slice(0, i + 1) : ""; const pat = b.slice(i + 1);
      try {
        const re = glob2re(pat);
        const names = this.fs.list(this.abs(dir || ".")).map(([n]) => n).filter((n) => re.test(n) && (!n.startsWith(".") || pat.startsWith(".")));
        return names.length ? names.map((n) => dir + n) : [b];
      } catch { return [b]; }
    });
  }

  exec(line: string): ExecResult {
    const trimmed = line.trim();
    if (!trimmed) return { out: "" };
    this.history.push(trimmed); session.hist.push(trimmed); this.onCmd?.();
    const toks = tokenize(trimmed, this.env);
    if (typeof toks === "string") return this.fin(`bash: ${toks}`, trimmed);
    // разбиваем по ; && ||
    const seqs: { toks: Tok[]; sep: string }[] = []; let cur: Tok[] = []; let sep = ";";
    for (const t of toks) { if ("op" in t && (t.op === ";" || t.op === "&&" || t.op === "||")) { seqs.push({ toks: cur, sep }); cur = []; sep = t.op; } else cur.push(t); }
    seqs.push({ toks: cur, sep });
    let out = ""; let clear = false; let exit = false; let code = 0;
    for (const s of seqs) {
      if (s.sep === "&&" && code !== 0) continue; if (s.sep === "||" && code === 0) continue;
      if (!s.toks.length) { if (seqs.length > 1 && s.sep !== ";") return this.fin("bash: syntax error near unexpected token", trimmed); continue; }
      const r = this.pipeline(s.toks);
      if (r.out) out += (out && !out.endsWith("\n") ? "\n" : "") + r.out;
      code = r.code ?? 0; this.env["?"] = String(code); if (r.clear) clear = true; if (r.exit) exit = true;
    }
    return this.fin(out, trimmed, clear, exit);
  }
  private fin(out: string, line: string, clear = false, exit = false): ExecResult {
    session.out.push(out.replace(/\x1b\[[0-9;]*m/g, "")); return { out, clear, exit };
  }

  private pipeline(toks: Tok[]): Res {
    const stages: Tok[][] = [[]];
    for (const t of toks) { if ("op" in t && t.op === "|") stages.push([]); else stages[stages.length - 1].push(t); }
    let stdin: string | null = null; let errs = ""; let last: Res = {};
    for (let si = 0; si < stages.length; si++) {
      const st = stages[si]; const words: string[] = []; let redir: { path: string; append: boolean } | null = null; let discardErr = false;
      for (let i = 0; i < st.length; i++) {
        const t = st[i];
        if ("op" in t) {
          const nx = st[i + 1];
          if (!nx || "op" in nx) return { out: "bash: syntax error near unexpected token `newline'", code: 2 };
          if (t.op === ">" || t.op === ">>") redir = { path: nx.v, append: t.op === ">>" };
          else if (t.op === "2>") discardErr = true;
          else if (t.op === "<") { try { stdin = this.fs.read(this.abs(nx.v), this.user); } catch (e) { return { out: `bash: ${nx.v}: ${(e as Error).message}`, code: 1 }; } }
          i++; continue;
        }
        words.push(...this.expandWord(t));
      }
      if (!words.length) { if (redir) { try { this.fs.write(this.abs(redir.path), "", redir.append, this.user); } catch (e) { return { out: `bash: ${redir.path}: ${(e as Error).message}`, code: 1 }; } } continue; }
      const isLast = si === stages.length - 1;
      const r = this.run(words[0], words.slice(1), stdin, isLast && !redir);
      if (r.err && !discardErr) errs += (errs ? "\n" : "") + r.err.replace(/\n$/, "");
      let o = r.out ?? ""; if (o && !o.endsWith("\n")) o += "\n";
      if (redir) {
        try { this.fs.write(this.abs(redir.path), o, redir.append, this.user); } catch (e) { errs += (errs ? "\n" : "") + `bash: ${redir.path}: ${(e as Error).message}`; }
        o = "";
      }
      stdin = o; last = { ...r, out: o };
    }
    const body = (last.out ?? "").replace(/\n$/, "");
    return { out: [errs, body].filter((x) => x !== "").join("\n"), code: last.code ?? (errs ? 1 : 0), clear: last.clear, exit: last.exit };
  }

  private fe(cmd: string, p: string, e: unknown, verb = "access"): string {
    const m = (e as Error).message;
    if (!(e instanceof FsError)) return `${cmd}: ${m}`;
    return `${cmd}: ${m === "No such file or directory" || m === "Permission denied" ? `cannot ${verb} '${p}'` : `'${p}'`}: ${m}`.replace(/cannot access '(.*)': (Permission denied)/, `cannot access '$1': $2`);
  }
  private readIn(cmd: string, files: string[], stdin: string | null): { text: string; err: string } {
    if (!files.length) return { text: stdin ?? "", err: "" };
    let text = ""; let err = "";
    for (const f of files) { try { text += this.fs.read(this.abs(f), this.user); } catch (e) { err += (err ? "\n" : "") + `${cmd}: ${f}: ${(e as Error).message}`; } }
    return { text, err };
  }

  private run(name: string, args: string[], stdin: string | null, tty: boolean): Res {
    const c: Ctx = { a: args, stdin, sh: this, tty };
    const fs = this.fs; const u = this.user;
    const lines = (t: string) => { const l = t.split("\n"); if (l[l.length - 1] === "") l.pop(); return l; };
    switch (name) {
      case "pwd": return { out: this.cwd };
      case "whoami": return { out: u };
      case "hostname": return { out: "cyberlab" };
      case "clear": return { clear: true };
      case "exit": case "logout": return { out: "logout", exit: true };
      case "date": return { out: new Date().toUTCString().replace(/^(\w+), (\d+) (\w+) (\d+) ([\d:]+) GMT/, "$1 $3 $2 $5 UTC $4") };
      case "echo": { const { f, rest } = parseFlags(args.filter((x) => x !== "-e")); return { out: rest.join(" ") + (f.has("n") ? "" : "\n") }; }
      case "history": return { out: this.history.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`).join("\n") };
      case "help": return { out: "Доступные команды (man <команда> — подробности):\n" + Object.entries(DOCS).map(([k, v]) => `  ${col("1;32", k.padEnd(9))} ${v[1]}`).join("\n") };
      case "man": {
        if (!args[0]) return { err: "What manual page do you want?", code: 1 };
        const d = DOCS[args[0]]; if (!d) return { err: `No manual entry for ${args[0]}`, code: 1 };
        return { out: `${col("1", "NAME")}\n    ${args[0]} — ${d[1]}\n\n${col("1", "ИСПОЛЬЗОВАНИЕ")}\n    ${d[0]}\n\n${col("1", "ПРИМЕР")}\n    ${d[2]}` };
      }
      case "uname": { const { f } = parseFlags(args); if (f.has("a")) return { out: "Linux cyberlab 6.8.0-lab #1 SMP x86_64 GNU/Linux" }; if (f.has("r")) return { out: "6.8.0-lab" }; if (f.has("n")) return { out: "cyberlab" }; if (f.has("m")) return { out: "x86_64" }; return { out: "Linux" }; }
      case "id": return { out: `uid=${USERS[u].uid}(${u}) gid=${USERS[u].uid}(${u}) groups=${USERS[u].groups.map((g, i) => `${i ? 2000 : USERS[u].uid}(${g})`).join(",")}` };
      case "groups": return { out: USERS[u].groups.join(" ") };
      case "uptime": return { out: " 10:42:07 up 3 days, 4:12,  1 user,  load average: 0.08, 0.04, 0.01" };
      case "df": return { out: "Filesystem      Size  Used Avail Use% Mounted on\n/dev/vda1        40G   12G   26G  32% /\ntmpfs           2.0G     0  2.0G   0% /tmp" };
      case "free": return { out: "               total        used        free\nMem:           4.0Gi       1.1Gi       2.6Gi\nSwap:          1.0Gi          0B       1.0Gi" };
      case "env": case "printenv": return { out: Object.entries(this.env).filter(([k]) => k !== "?").map(([k, v]) => `${k}=${v}`).join("\n") };
      case "which": return args[0] && CMDS.includes(args[0]) ? { out: "/usr/bin/" + args[0] } : { code: 1 };
      case "ip": case "ifconfig": return { out: `1: lo: <LOOPBACK,UP> mtu 65536\n    inet 127.0.0.1/8\n2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500\n    inet ${WORLD.lan.pc}/24 brd 10.0.0.255\n    gateway ${WORLD.lan.gw}  dns ${WORLD.lan.dns}\n    link/ether 02:42:0a:00:00:05` };
      case "ps": return { out: "USER       PID %CPU %MEM COMMAND\n" + PROCESSES.map((p) => `${p.user.padEnd(8)} ${String(p.pid).padStart(5)} ${String(p.cpu).padStart(4)} ${String(p.mem).padStart(4)} ${p.cmd}`).join("\n") };
      case "sudo": return { err: `${u} is not in the sudoers file.  This incident will be reported.`, code: 1 };
      case "nano": case "vi": case "vim": return { err: `${name}: редактор не установлен в учебной системе. Используй «Текстовый редактор» в доке или echo "текст" > файл`, code: 1 };
      case "nslookup": { const d = args[0]; if (!d) return { err: "Usage: nslookup домен", code: 1 }; const ip = WORLD.dns[d]; return ip ? { out: `Server:  ${WORLD.lan.dns}\n\nName:    ${d}\nAddress: ${ip}` } : { out: `Server:  ${WORLD.lan.dns}\n** server can't find ${d}: NXDOMAIN`, code: 1 }; }
      case "ping": {
        const { v, rest } = parseFlags(args, ["c"]); const h = rest[0]; if (!h) return { err: "ping: usage error: Destination address required", code: 2 };
        const ip = /^\d+\.\d+\.\d+\.\d+$/.test(h) ? h : WORLD.dns[h]; if (!ip) return { err: `ping: ${h}: Name or service not known`, code: 2 };
        const known = WORLD.servers.map((s) => s.ip).concat(["10.0.0.1", "10.0.0.5", "10.0.0.53", "10.0.0.7", "10.0.0.9", "10.0.0.99", "127.0.0.1"]);
        const n = Math.min(10, Number(v.c) || 4); const ok = known.includes(ip);
        let o = `PING ${h} (${ip}) 56(84) bytes of data.\n`;
        for (let i = 0; i < n; i++) o += ok ? `64 bytes from ${ip}: icmp_seq=${i + 1} ttl=63 time=${(0.4 + i * 0.07 + (ip.startsWith("203") ? 18 : 0)).toFixed(2)} ms\n` : "";
        o += `\n--- ${h} ping statistics ---\n${n} packets transmitted, ${ok ? n : 0} received, ${ok ? 0 : 100}% packet loss`;
        return { out: o, code: ok ? 0 : 1 };
      }
      case "cd": {
        const t = args[0] === "-" ? this.oldpwd : args[0] || HOME; const p = this.abs(t); const n = fs.node(p);
        if (!n) return { err: `bash: cd: ${args[0]}: No such file or directory`, code: 1 };
        if (n.t !== "d") return { err: `bash: cd: ${args[0]}: Not a directory`, code: 1 };
        if (!fs.can(n, u, "x")) return { err: `bash: cd: ${args[0]}: Permission denied`, code: 1 };
        this.oldpwd = this.cwd; this.cwd = p; this.env.PWD = p; return {};
      }
      case "ls": return this.ls(c);
      case "tree": return this.tree(c);
      case "touch": { if (!args.length) return { err: "touch: missing file operand", code: 1 }; let err = ""; for (const a of args) { try { fs.touch(this.abs(a), u); } catch (e) { err += (err ? "\n" : "") + this.fe("touch", a, e, "touch"); } } return { err, code: err ? 1 : 0 }; }
      case "mkdir": { const { f, rest } = parseFlags(args); if (!rest.length) return { err: "mkdir: missing operand", code: 1 }; let err = ""; for (const a of rest) { try { fs.mkdir(this.abs(a), f.has("p"), u); } catch (e) { err += (err ? "\n" : "") + this.fe("mkdir", a, e, "create directory"); } } return { err, code: err ? 1 : 0 }; }
      case "rmdir": { if (!args.length) return { err: "rmdir: missing operand", code: 1 }; let err = ""; for (const a of args) { try { fs.rmdir(this.abs(a), u); } catch (e) { err += (err ? "\n" : "") + `rmdir: failed to remove '${a}': ${(e as Error).message}`; } } return { err, code: err ? 1 : 0 }; }
      case "rm": {
        const { f, rest } = parseFlags(args); if (!rest.length) return { err: "rm: missing operand", code: 1 }; let err = "";
        for (const a of rest) { try { if (!fs.exists(this.abs(a)) && f.has("f")) continue; fs.remove(this.abs(a), f.has("r") || f.has("R"), u); } catch (e) { err += (err ? "\n" : "") + this.fe("rm", a, e, "remove"); } }
        return { err, code: err ? 1 : 0 };
      }
      case "cp": case "mv": {
        const { f, rest } = parseFlags(args); if (rest.length < 2) return { err: `${name}: missing ${rest.length ? "destination file" : "file"} operand${rest.length ? ` after '${rest[0]}'` : ""}`, code: 1 };
        const dst = rest[rest.length - 1]; const srcs = rest.slice(0, -1); const dabs = this.abs(dst); const dIsDir = fs.isDir(dabs); let err = "";
        if (srcs.length > 1 && !dIsDir) return { err: `${name}: target '${dst}' is not a directory`, code: 1 };
        for (const s of srcs) {
          const sa = this.abs(s); const target = dIsDir ? (dabs === "/" ? "" : dabs) + "/" + VirtualFS.split(sa)[1] : dabs;
          try { if (name === "cp") fs.copy(sa, target, f.has("r") || f.has("R"), u); else fs.move(sa, target, u); } catch (e) {
            const m = (e as Error).message; err += (err ? "\n" : "") + (m === "No such file or directory" ? `${name}: cannot stat '${s}': ${m}` : `${name}: ${m.startsWith("-r") ? `${m} '${s}'` : `cannot ${name === "cp" ? "create regular file" : "move"} '${dst}': ${m}`}`);
          }
        }
        return { err, code: err ? 1 : 0 };
      }
      case "cat": case "less": case "more": {
        const { f, rest } = parseFlags(args); const r = this.readIn(name, rest, stdin); let t = r.text;
        if (f.has("n")) t = lines(t).map((l, i) => `${String(i + 1).padStart(6)}  ${l}`).join("\n") + "\n";
        if (name !== "cat" && tty) t += col("2", "(END)") + "\n";
        return { out: t, err: r.err, code: r.err ? 1 : 0 };
      }
      case "head": case "tail": {
        const { v, rest } = parseFlags(args, ["n"]); const n = v.n !== undefined ? parseInt(v.n) : 10;
        if (Number.isNaN(n)) return { err: `${name}: invalid number of lines: '${v.n}'`, code: 1 };
        const r = this.readIn(name, rest, stdin); const l = lines(r.text);
        return { out: (name === "head" ? l.slice(0, n) : n === 0 ? [] : l.slice(-n)).join("\n") + "\n", err: r.err, code: r.err ? 1 : 0 };
      }
      case "wc": {
        const { f, rest } = parseFlags(args); const r = this.readIn("wc", rest, stdin); const t = r.text;
        const L = lines(t).length === 0 ? 0 : (t.match(/\n/g) || []).length; const W = t.split(/\s+/).filter(Boolean).length; const C = t.length;
        const parts: number[] = []; if (f.has("l")) parts.push(L); if (f.has("w")) parts.push(W); if (f.has("c")) parts.push(C);
        const nums = parts.length ? parts : [L, W, C];
        return { out: nums.map((x) => (nums.length > 1 ? String(x).padStart(7) : String(x))).join(" ") + (rest.length === 1 ? " " + rest[0] : "") + "\n", err: r.err };
      }
      case "sort": {
        const { f, rest } = parseFlags(args); const r = this.readIn("sort", rest, stdin); let l = lines(r.text);
        l.sort(f.has("n") ? (a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) : (a, b) => (a < b ? -1 : a > b ? 1 : 0));
        if (f.has("u")) l = l.filter((x, i) => l.indexOf(x) === i); if (f.has("r")) l.reverse();
        return { out: l.join("\n") + (l.length ? "\n" : ""), err: r.err };
      }
      case "uniq": {
        const { f, rest } = parseFlags(args); const r = this.readIn("uniq", rest, stdin); const out: [string, number][] = [];
        for (const l of lines(r.text)) { const p = out[out.length - 1]; if (p && p[0] === l) p[1]++; else out.push([l, 1]); }
        return { out: out.map(([l, n]) => (f.has("c") ? `${String(n).padStart(7)} ${l}` : l)).join("\n") + "\n", err: r.err };
      }
      case "cut": {
        const { v, rest } = parseFlags(args, ["d", "f"]); const r = this.readIn("cut", rest, stdin); const d = v.d ?? "\t"; const fi = parseInt(v.f) - 1;
        if (Number.isNaN(fi)) return { err: "cut: you must specify a list of fields", code: 1 };
        return { out: lines(r.text).map((l) => l.split(d)[fi] ?? "").join("\n") + "\n", err: r.err };
      }
      case "grep": {
        const { f, rest } = parseFlags(args); const pat = rest[0]; if (pat === undefined) return { err: "Usage: grep [OPTION]... PATTERNS [FILE]...", code: 2 };
        let re: RegExp; try { re = new RegExp(pat, f.has("i") ? "i" : ""); } catch { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), f.has("i") ? "i" : ""); }
        const files = rest.slice(1); let out: string[] = []; let err = ""; const multi = files.length > 1 || f.has("r");
        const scan = (text: string, label: string | null) => {
          let cnt = 0; const o: string[] = [];
          lines(text).forEach((l, i) => { if (re.test(l) !== f.has("v")) { cnt++; o.push((label && multi ? label + ":" : "") + (f.has("n") ? i + 1 + ":" : "") + l); } });
          if (f.has("c")) out.push((label && multi ? label + ":" : "") + cnt); else if (f.has("l")) { if (cnt) out.push(label || "(standard input)"); } else out.push(...o);
        };
        if (!files.length) { if (f.has("r")) files.push("."); else scan(stdin ?? "", null); }
        for (const fl of files) {
          const a = this.abs(fl); const n = fs.node(a);
          if (!n) { err += (err ? "\n" : "") + `grep: ${fl}: No such file or directory`; continue; }
          if (n.t === "d") { if (!f.has("r")) { err += (err ? "\n" : "") + `grep: ${fl}: Is a directory`; continue; } fs.walk(a, (p, nn) => { if (nn.t === "f" && fs.can(nn, u, "r")) scan(nn.c || "", fl === "." ? "." + p.slice(this.cwd === "/" ? 0 : this.cwd.length) : p); }); continue; }
          try { scan(fs.read(a, u), fl); } catch (e) { err += (err ? "\n" : "") + `grep: ${fl}: ${(e as Error).message}`; }
        }
        out = out.filter((x) => x !== undefined);
        return { out: out.join("\n") + (out.length ? "\n" : ""), err, code: out.length && !f.has("c") || f.has("c") ? 0 : 1 };
      }
      case "find": {
        let start = "."; let i = 0; if (args[0] && !args[0].startsWith("-")) { start = args[0]; i = 1; }
        let nameRe: RegExp | null = null; let type = ""; let empty = false;
        for (; i < args.length; i++) { if (args[i] === "-name" || args[i] === "-iname") { nameRe = glob2re(args[++i] ?? ""); if (args[i - 1] === "-iname") nameRe = new RegExp(nameRe.source, "i"); } else if (args[i] === "-type") type = args[++i]; else if (args[i] === "-empty") empty = true; else return { err: `find: unknown predicate '${args[i]}'`, code: 1 }; }
        const sa = this.abs(start); if (!fs.exists(sa)) return { err: `find: '${start}': No such file or directory`, code: 1 };
        const o: string[] = [];
        fs.walk(sa, (p, n) => {
          const nm = p === "/" ? "/" : VirtualFS.split(p)[1];
          if (nameRe && !nameRe.test(nm)) return; if (type === "f" && n.t !== "f") return; if (type === "d" && n.t !== "d") return;
          if (empty && !(n.t === "f" ? !n.c : !Object.keys(n.ch || {}).length)) return;
          o.push(start.startsWith("/") ? p : p === sa ? start : start.replace(/\/$/, "") + p.slice(sa.length));
        });
        return { out: o.join("\n") + (o.length ? "\n" : "") };
      }
      case "chmod": {
        const { rest } = parseFlags(args.filter((x) => x !== "-R")); const rec = args.includes("-R");
        if (rest.length < 2) return { err: rest.length ? `chmod: missing operand after '${rest[0]}'` : "chmod: missing operand", code: 1 };
        const mode = rest[0]; let err = "";
        for (const t of rest.slice(1)) {
          const a = this.abs(t); const n = fs.node(a); if (!n) { err += (err ? "\n" : "") + `chmod: cannot access '${t}': No such file or directory`; continue; }
          let nm: number | null = null;
          if (/^[0-7]{3,4}$/.test(mode)) nm = parseInt(mode.slice(-3), 8);
          else {
            const m = /^([ugoa]*)([+\-=])([rwx]+)$/.exec(mode); if (!m) return { err: `chmod: invalid mode: '${mode}'`, code: 1 };
            const who = m[1] || "a"; let bits = 0; for (const ch of m[3]) bits |= ch === "r" ? 4 : ch === "w" ? 2 : 1;
            let mask = 0; for (const w of who === "a" ? "ugo" : who) mask |= bits << (w === "u" ? 6 : w === "g" ? 3 : 0);
            nm = m[2] === "+" ? n.m | mask : m[2] === "-" ? n.m & ~mask : (n.m & ~(who === "a" ? 0o777 : ["u", "g", "o"].filter((w) => who.includes(w)).reduce((s, w) => s | (7 << (w === "u" ? 6 : w === "g" ? 3 : 0)), 0))) | mask;
          }
          try { if (rec) fs.walk(a, (p) => fs.chmod(p, nm!, u)); else fs.chmod(a, nm, u); } catch (e) { err += (err ? "\n" : "") + `chmod: changing permissions of '${t}': ${(e as Error).message}`; }
        }
        return { err, code: err ? 1 : 0 };
      }
      case "stat": {
        if (!args.length) return { err: "stat: missing operand", code: 1 }; let o = ""; let err = "";
        for (const a of args) {
          const n = fs.node(this.abs(a)); if (!n) { err += (err ? "\n" : "") + `stat: cannot statx '${a}': No such file or directory`; continue; }
          const dt = new Date(n.mt).toISOString().replace("T", " ").replace("Z", " +0000");
          o += `  File: ${a}\n  Size: ${fs.size(n)}\t${n.t === "d" ? "directory" : "regular file"}\nAccess: (${n.m.toString(8).padStart(4, "0")}/${fs.modeStr(n)})  Uid: (${USERS[n.o]?.uid ?? 0}/ ${n.o})   Gid: (${n.g})\nModify: ${dt}\n`;
        }
        return { out: o, err, code: err ? 1 : 0 };
      }
      default:
        return { err: name.startsWith("./") ? `bash: ${name}: ${fs.exists(this.abs(name)) ? "Permission denied" : "No such file or directory"}` : `bash: ${name}: command not found`, code: 127 };
    }
  }

  private ls(c: Ctx): Res {
    const { f, rest } = parseFlags(c.a); const fs = this.fs; const targets = rest.length ? rest : ["."]; let out = ""; let err = "";
    const fmt = (name: string, n: FNode) => c.tty ? (n.t === "d" ? col("1;34", name) : n.m & 0o111 ? col("1;32", name) : name) : name;
    const line = (name: string, n: FNode) => {
      const sz = f.has("h") ? (fs.size(n) >= 1024 ? (fs.size(n) / 1024).toFixed(1) + "K" : String(fs.size(n))) : String(fs.size(n));
      return `${fs.modeStr(n)} ${n.t === "d" ? 2 : 1} ${n.o.padEnd(7)} ${n.g.padEnd(7)} ${sz.padStart(5)} ${fdate(n.mt)} ${fmt(name, n)}`;
    };
    targets.forEach((t, ti) => {
      const a = this.abs(t); const n = fs.node(a);
      if (!n) { err += (err ? "\n" : "") + `ls: cannot access '${t}': No such file or directory`; return; }
      if (targets.length > 1) out += (ti ? "\n" : "") + t + ":\n";
      if (n.t === "f" || f.has("d")) { out += f.has("l") ? line(t, n) + "\n" : fmt(t, n) + "\n"; return; }
      if (!fs.can(n, this.user, "r")) { err += (err ? "\n" : "") + `ls: cannot open directory '${t}': Permission denied`; return; }
      let ents = fs.list(a); if (!f.has("a")) ents = ents.filter(([k]) => !k.startsWith("."));
      if (f.has("a")) ents = [[".", n] as [string, FNode], ["..", n] as [string, FNode], ...ents];
      if (f.has("l")) out += `total ${ents.length * 4}\n` + ents.map(([k, v]) => line(k, v)).join("\n") + (ents.length ? "\n" : "");
      else out += c.tty ? ents.map(([k, v]) => fmt(k, v)).join("  ") + (ents.length ? "\n" : "") : ents.map(([k]) => k).join("\n") + (ents.length ? "\n" : "");
    });
    return { out, err, code: err ? 2 : 0 };
  }
  private tree(c: Ctx): Res {
    const { f, v, rest } = parseFlags(c.a, ["L"]); const root = this.abs(rest[0] || "."); const fs = this.fs; const max = v.L ? parseInt(v.L) : 99;
    if (!fs.exists(root)) return { err: `${rest[0]} [error opening dir]`, code: 2 };
    let dirs = 0; let files = 0; const o: string[] = [rest[0] || "."];
    const rec = (p: string, pre: string, depth: number) => {
      if (depth > max) return; let ents: [string, FNode][]; try { ents = fs.list(p); } catch { return; }
      if (!f.has("a")) ents = ents.filter(([k]) => !k.startsWith("."));
      ents.forEach(([k, n], i) => {
        const last = i === ents.length - 1; o.push(pre + (last ? "└── " : "├── ") + (n.t === "d" && c.tty ? col("1;34", k) : k));
        if (n.t === "d") { dirs++; rec((p === "/" ? "" : p) + "/" + k, pre + (last ? "    " : "│   "), depth + 1); } else files++;
      });
    };
    rec(root, "", 1); o.push(`\n${dirs} directories, ${files} files`); return { out: o.join("\n") };
  }

  complete(line: string): { line: string; options: string[] } {
    const m = /^(.*?)([^\s|;&<>]*)$/.exec(line)!; const head = m[1]; const word = m[2];
    const isCmd = !/\S/.test(head.replace(/.*[|;&]/, "")) ;
    let cands: string[] = [];
    if (isCmd && !word.includes("/")) cands = CMDS.filter((x) => x.startsWith(word));
    else {
      const i = word.lastIndexOf("/"); const dir = i >= 0 ? word.slice(0, i + 1) : ""; const pre = word.slice(i + 1);
      try { cands = this.fs.list(this.abs(dir || ".")).filter(([k]) => k.startsWith(pre) && (pre.startsWith(".") || !k.startsWith("."))).map(([k, n]) => dir + k + (n.t === "d" ? "/" : "")); } catch { cands = []; }
    }
    if (!cands.length) return { line, options: [] };
    if (cands.length === 1) return { line: head + cands[0] + (cands[0].endsWith("/") ? "" : " "), options: [] };
    let p = cands[0]; for (const x of cands) { while (!x.startsWith(p)) p = p.slice(0, -1); }
    return { line: head + p, options: cands.map((x) => x.split("/").filter(Boolean).pop() || x) };
  }
}
export const ansiToSegs = (s: string): { t: string; c: string }[] => {
  const segs: { t: string; c: string }[] = []; const re = /\x1b\[([0-9;]*)m/g; let last = 0; let cls = ""; let m: RegExpExecArray | null;
  const map: Record<string, string> = { "1;34": "text-sky-400 font-semibold", "1;32": "text-emerald-400 font-semibold", "1": "font-bold", "2": "text-zinc-500", "31": "text-red-400", "33": "text-amber-300", "36": "text-cyan-300", "32": "text-emerald-400" };
  while ((m = re.exec(s))) { if (m.index > last) segs.push({ t: s.slice(last, m.index), c: cls }); cls = m[1] === "0" || m[1] === "" ? "" : map[m[1]] || ""; last = re.lastIndex; }
  if (last < s.length) segs.push({ t: s.slice(last), c: cls }); return segs;
};
