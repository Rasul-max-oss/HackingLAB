// Virtual File System: единая файловая система для терминала, файлового менеджера, Python и заданий
import { AUTH_LOG, ACCESS_LOG } from "@/data/world";
import type { SeedFile } from "@/types";

export interface FNode { t: "d" | "f"; o: string; g: string; m: number; mt: number; c?: string; ch?: Record<string, FNode> }
export class FsError extends Error {}
export const HOME = "/home/student";
export const USERS: Record<string, { uid: number; groups: string[]; home: string; name: string }> = {
  root: { uid: 0, groups: ["root"], home: "/root", name: "root" },
  student: { uid: 1000, groups: ["student", "cyber"], home: HOME, name: "Student" },
  alice: { uid: 1001, groups: ["alice", "cyber"], home: "/home/alice", name: "Alice" },
  bob: { uid: 1002, groups: ["bob"], home: "/home/bob", name: "Bob" },
  guest: { uid: 1005, groups: ["guest"], home: "/home/guest", name: "Guest" },
};
const BASE_T = Date.UTC(2026, 2, 10, 9, 0, 0);

export class VirtualFS {
  root: FNode; version = 0; private ls = new Set<() => void>();
  constructor(root?: FNode) { this.root = root || buildDefault(); }
  subscribe = (f: () => void) => { this.ls.add(f); return () => { this.ls.delete(f); }; };
  getVersion = () => this.version;
  private touchV() { this.version++; this.ls.forEach((f) => f()); }
  toJSON() { return this.root; }
  reset() { this.root = buildDefault(); this.touchV(); }

  static resolve(p: string, cwd = HOME): string {
    if (p === "~" || p.startsWith("~/")) p = HOME + p.slice(1);
    const parts = (p.startsWith("/") ? p : cwd + "/" + p).split("/");
    const out: string[] = [];
    for (const s of parts) { if (!s || s === ".") continue; if (s === "..") out.pop(); else out.push(s); }
    return "/" + out.join("/");
  }
  static split(abs: string): [string, string] { const i = abs.lastIndexOf("/"); return [i <= 0 ? "/" : abs.slice(0, i), abs.slice(i + 1)]; }
  node(abs: string): FNode | null {
    let n: FNode = this.root;
    for (const s of abs.split("/").filter(Boolean)) { if (n.t !== "d" || !n.ch || !n.ch[s]) return null; n = n.ch[s]; }
    return n;
  }
  can(n: FNode, user: string, k: "r" | "w" | "x"): boolean {
    if (user === "root") return true;
    const bit = k === "r" ? 4 : k === "w" ? 2 : 1;
    const u = USERS[user];
    const sh = n.o === user ? 6 : u && u.groups.includes(n.g) ? 3 : 0;
    return ((n.m >> sh) & bit) !== 0;
  }
  exists(abs: string) { return !!this.node(abs); }
  isDir(abs: string) { return this.node(abs)?.t === "d"; }
  size(n: FNode): number { return n.t === "f" ? (n.c || "").length : 4096; }
  list(abs: string): [string, FNode][] {
    const n = this.node(abs); if (!n) throw new FsError("No such file or directory"); if (n.t !== "d") throw new FsError("Not a directory");
    return Object.entries(n.ch || {}).sort((a, b) => a[0].localeCompare(b[0]));
  }
  read(abs: string, user = "student"): string {
    const n = this.node(abs); if (!n) throw new FsError("No such file or directory");
    if (n.t === "d") throw new FsError("Is a directory"); if (!this.can(n, user, "r")) throw new FsError("Permission denied");
    return n.c || "";
  }
  private parentFor(abs: string, user: string): FNode {
    const [pp] = VirtualFS.split(abs); const p = this.node(pp);
    if (!p) throw new FsError("No such file or directory"); if (p.t !== "d") throw new FsError("Not a directory");
    if (!this.can(p, user, "w")) throw new FsError("Permission denied");
    return p;
  }
  write(abs: string, data: string, append = false, user = "student") {
    const n = this.node(abs);
    if (n) {
      if (n.t === "d") throw new FsError("Is a directory"); if (!this.can(n, user, "w")) throw new FsError("Permission denied");
      n.c = append ? (n.c || "") + data : data; n.mt = Date.now();
    } else {
      const p = this.parentFor(abs, user); const nm = VirtualFS.split(abs)[1];
      p.ch![nm] = { t: "f", o: user, g: USERS[user]?.groups[0] || user, m: 0o644, mt: Date.now(), c: data };
    }
    this.touchV();
  }
  mkdir(abs: string, parents = false, user = "student") {
    if (parents) {
      let cur = "";
      for (const s of abs.split("/").filter(Boolean)) { cur += "/" + s; if (!this.exists(cur)) this.mkdir(cur, false, user); else if (!this.isDir(cur)) throw new FsError("Not a directory"); }
      return;
    }
    if (this.exists(abs)) throw new FsError("File exists");
    const p = this.parentFor(abs, user);
    p.ch![VirtualFS.split(abs)[1]] = { t: "d", o: user, g: USERS[user]?.groups[0] || user, m: 0o755, mt: Date.now(), ch: {} };
    this.touchV();
  }
  touch(abs: string, user = "student") {
    const n = this.node(abs);
    if (n) { if (!this.can(n, user, "w")) throw new FsError("Permission denied"); n.mt = Date.now(); this.touchV(); } else this.write(abs, "", false, user);
  }
  remove(abs: string, recursive = false, user = "student") {
    const n = this.node(abs); if (!n) throw new FsError("No such file or directory");
    if (abs === "/") throw new FsError("Permission denied");
    if (n.t === "d" && !recursive) throw new FsError("Is a directory");
    const [pp, nm] = VirtualFS.split(abs); const p = this.node(pp)!;
    if (!this.can(p, user, "w")) throw new FsError("Permission denied");
    delete p.ch![nm]; this.touchV();
  }
  rmdir(abs: string, user = "student") {
    const n = this.node(abs); if (!n) throw new FsError("No such file or directory"); if (n.t !== "d") throw new FsError("Not a directory");
    if (Object.keys(n.ch || {}).length) throw new FsError("Directory not empty");
    this.remove(abs, true, user);
  }
  private clone(n: FNode, user: string): FNode {
    const c: FNode = { ...n, o: user, mt: Date.now() }; if (n.ch) { c.ch = {}; for (const [k, v] of Object.entries(n.ch)) c.ch[k] = this.clone(v, user); } return c;
  }
  copy(src: string, dst: string, recursive = false, user = "student") {
    const n = this.node(src); if (!n) throw new FsError("No such file or directory");
    if (n.t === "d" && !recursive) throw new FsError("-r not specified; omitting directory");
    if (!this.can(n, user, "r")) throw new FsError("Permission denied");
    if (dst === src || dst.startsWith(src + "/")) throw new FsError("cannot copy a directory into itself");
    const p = this.parentFor(dst, user); p.ch![VirtualFS.split(dst)[1]] = this.clone(n, user); this.touchV();
  }
  move(src: string, dst: string, user = "student") {
    const n = this.node(src); if (!n) throw new FsError("No such file or directory");
    if (dst === src) return; if (dst.startsWith(src + "/")) throw new FsError("cannot move a directory into itself");
    const [sp, sn] = VirtualFS.split(src); const sparent = this.node(sp)!;
    if (!this.can(sparent, user, "w")) throw new FsError("Permission denied");
    const p = this.parentFor(dst, user); p.ch![VirtualFS.split(dst)[1]] = n; delete sparent.ch![sn]; this.touchV();
  }
  chmod(abs: string, mode: number, user = "student") {
    const n = this.node(abs); if (!n) throw new FsError("No such file or directory");
    if (user !== "root" && n.o !== user) throw new FsError("Operation not permitted");
    n.m = mode; this.touchV();
  }
  walk(abs: string, cb: (p: string, n: FNode) => void) {
    const n = this.node(abs); if (!n) return; cb(abs, n);
    if (n.ch) for (const k of Object.keys(n.ch).sort()) this.walk((abs === "/" ? "" : abs) + "/" + k, cb);
  }
  modeStr(n: FNode): string {
    const b = ["r", "w", "x"]; let s = n.t === "d" ? "d" : "-";
    for (let i = 8; i >= 0; i--) s += n.m & (1 << i) ? b[(8 - i) % 3] : "-";
    return s;
  }
  seed(files: SeedFile[], base = "") {
    for (const f of files) {
      const p = base + f.p; const [pp] = VirtualFS.split(p);
      if (!this.exists(pp)) this.mkdir(pp, true, "root");
      if (f.dir) { if (!this.exists(p)) this.mkdir(p, true, "root"); } else { this.write(p, f.c || "", false, "root"); }
      const n = this.node(p)!; n.o = f.owner || "student"; n.g = n.o; n.m = f.mode ?? (f.dir ? 0o755 : 0o644);
      let cur = pp; while (cur.length > 1 && cur !== HOME) { const cn = this.node(cur)!; if (cn.o === "root") { cn.o = "student"; cn.g = "student"; } cur = VirtualFS.split(cur)[0]; }
    }
    this.touchV();
  }
  /** Сбросить папку и заново создать учебные файлы задания */
  reseed(dir: string, files: SeedFile[]) {
    if (this.exists(dir)) this.remove(dir, true, "root");
    this.mkdir(dir, true, "root"); const n = this.node(dir)!; n.o = "student"; n.g = "student";
    this.seed(files, dir);
  }
}

function buildDefault(): FNode {
  const mk = (): FNode => ({ t: "d", o: "root", g: "root", m: 0o755, mt: BASE_T, ch: {} });
  const root = mk();
  const at = (p: string, create = true): FNode => { let n = root; for (const s of p.split("/").filter(Boolean)) { if (!n.ch![s]) { if (!create) throw new Error(p); n.ch![s] = mk(); } n = n.ch![s]; } return n; };
  const d = (p: string, o = "root", m = 0o755) => { const n = at(p); n.o = o; n.g = o === "root" ? "root" : o; n.m = m; };
  const f = (p: string, c: string, o = "root", m = 0o644, g?: string) => { const i = p.lastIndexOf("/"); const par = at(p.slice(0, i) || "/"); par.ch![p.slice(i + 1)] = { t: "f", o, g: g || (o === "root" ? "root" : o), m, mt: BASE_T + p.length * 1000, c }; };
  ["bin", "boot", "dev", "etc", "lib", "media", "mnt", "opt", "proc", "run", "sbin", "srv", "sys", "tmp", "usr", "usr/bin", "usr/share", "var", "var/log", "var/www", "home", "etc/ssh", "opt/cyberlab", "srv/www"].forEach((p) => d("/" + p));
  at("/tmp").m = 0o777;
  d("/root", "root", 0o700);
  for (const u of ["student", "alice", "bob", "guest"]) d("/home/" + u, u, u === "student" ? 0o755 : 0o750);
  ["Desktop", "Documents", "Downloads", "Pictures", "Music", "Videos"].forEach((p) => d(HOME + "/" + p, "student"));
  f(HOME + "/README.txt", "Добро пожаловать в CYBER LAB Linux!\nЭто твоя домашняя папка (home).\nПопробуй команды: ls, cd, cat, help.\n", "student");
  f(HOME + "/.bashrc", "# ~/.bashrc\nalias ll='ls -la'\nexport PATH=$PATH:~/bin\n", "student");
  f(HOME + "/Documents/homework.txt", "Домашнее задание:\n1. Прочитать лекцию про Linux\n2. Выполнить 3 задания в Linux Lab\n", "student");
  f(HOME + "/Documents/ideas.txt", "Идеи для проекта:\n- менеджер паролей\n- анализатор логов\n- шифровальщик сообщений\n", "student");
  f(HOME + "/Downloads/report.csv", "name,score\nanna,90\nbob,72\nmila,85\n", "student");
  f(HOME + "/Downloads/installer.sh", "#!/bin/bash\necho 'Установка...'\n", "student", 0o644);
  f(HOME + "/Pictures/cat.txt", " /\\_/\\\n( o.o )\n > ^ <\n", "student");
  f(HOME + "/Desktop/welcome.txt", "Привет, student! Открой Терминал в доке слева.\n", "student");
  f("/etc/hostname", "cyberlab\n");
  f("/etc/os-release", 'PRETTY_NAME="CyberLab OS 24.04 (Ubuntu-based)"\nNAME="CyberLab OS"\nVERSION="24.04 LTS"\nID=cyberlab\n');
  f("/etc/hosts", "127.0.0.1 localhost\n10.0.0.5 cyberlab\n10.0.0.10 school.lab\n");
  f("/etc/passwd", Object.entries(USERS).map(([n, u]) => `${n}:x:${u.uid}:${u.uid}:${u.name}:${u.home}:/bin/bash`).join("\n") + "\n");
  f("/etc/group", "root:x:0:\nsudo:x:27:alice\ncyber:x:2000:student,alice\nstudent:x:1000:\n");
  f("/etc/shadow", "root:$6$hash1:19800:0:99999:7:::\nstudent:$6$hash2:19800:0:99999:7:::\n", "root", 0o640, "root");
  f("/etc/ssh/sshd_config", "Port 22\nPermitRootLogin yes\nPasswordAuthentication yes\nMaxAuthTries 100\n");
  f("/etc/cyberlab.conf", "# Конфигурация CYBER LAB\nmode=training\nschool=Cyber Lab Academy\nflag_hint=ищи в /opt/cyberlab\n");
  f("/opt/cyberlab/readme.txt", "Служебная папка CYBER LAB.\nЗдесь живут учебные миссии.\n");
  f("/opt/cyberlab/.secret", "CYBER{hidden_files_are_fun}\n", "root", 0o644);
  f("/var/log/auth.log", AUTH_LOG, "root", 0o644);
  f("/var/log/access.log", ACCESS_LOG, "root", 0o644);
  f("/var/log/syslog", "Mar 14 02:00:01 cyberlab CRON[900]: (root) CMD (backup.sh)\nMar 14 02:30:12 cyberlab kernel: eth0: link up\nMar 14 03:00:00 cyberlab systemd[1]: Started Daily apt activities.\n");
  f("/srv/www/index.html", "<html><body><h1>Школьный сайт</h1></body></html>\n");
  f("/usr/bin/cyberlab-agent", "#!/bin/bash\n# учебный агент\n", "root", 0o755);
  f("/tmp/readme.tmp", "временный файл\n", "student", 0o666);
  return root;
}
