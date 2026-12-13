// Единая вымышленная учебная инфраструктура CYBER LAB: сеть, серверы, журналы, пакеты, письма
import type { Packet, Email } from "@/types";

export const WORLD = {
  lan: { net: "10.0.0.0", mask: "255.255.255.0", gw: "10.0.0.1", dns: "10.0.0.53", pc: "10.0.0.5" },
  dns: { "school.lab": "10.0.0.10", "mail.school.lab": "10.0.0.25", "shop.lab": "203.0.113.20", "cyberlab.test": "203.0.113.30", "news.test": "203.0.113.40" } as Record<string, string>,
  servers: [
    { name: "school-web", ip: "10.0.0.10", ports: [80], os: "Ubuntu 22.04", role: "Школьный сайт" },
    { name: "school-mail", ip: "10.0.0.25", ports: [25, 143], os: "Debian 12", role: "Почта" },
    { name: "print-srv", ip: "10.0.0.60", ports: [631, 23], os: "Embedded", role: "Принтер" },
    { name: "shop-web", ip: "203.0.113.20", ports: [80, 443], os: "Ubuntu 22.04", role: "Магазин (учебный)" },
    { name: "cyberlab-web", ip: "203.0.113.30", ports: [80, 443], os: "Ubuntu 24.04", role: "Сайт CYBER LAB" },
    { name: "news-web", ip: "203.0.113.40", ports: [80], os: "Debian 12", role: "Новости (без HTTPS)" },
  ],
  users: [
    { name: "admin", pass: "admin123", role: "Администратор", mfa: false },
    { name: "anna", pass: "Anna2010", role: "Ученик", mfa: false },
    { name: "teacher", pass: "Zx!9qLm#2w", role: "Учитель", mfa: true },
    { name: "guest", pass: "guest", role: "Гость", mfa: false },
  ],
};

const pad = (n: number) => String(n).padStart(2, "0");
const T = (s: number) => { const t = 2 * 3600 + 11 * 60 + 3 + s; return `Mar 14 ${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`; };
const a: string[] = [];
a.push("Mar 13 08:01:12 cyberlab sshd[811]: Accepted password for student from 10.0.0.5 port 40122 ssh2");
a.push("Mar 13 17:45:40 cyberlab sshd[902]: Failed password for alice from 10.0.0.7 port 40990 ssh2");
a.push("Mar 13 17:45:51 cyberlab sshd[902]: Accepted password for alice from 10.0.0.7 port 40991 ssh2");
for (let i = 0; i < 12; i++) a.push(`${T(i * 5)} cyberlab sshd[1021]: Failed password for admin from 10.0.0.99 port ${51122 + i} ssh2`);
for (let i = 0; i < 3; i++) a.push(`${T(70 + i * 4)} cyberlab sshd[1021]: Failed password for root from 10.0.0.99 port ${51140 + i} ssh2`);
a.push(`${T(95)} cyberlab sshd[1021]: Accepted password for admin from 10.0.0.99 port 51150 ssh2`);
a.push(`${T(130)} cyberlab useradd[1044]: new user: name=backup2, UID=1007, GID=1007`);
a.push(`${T(141)} cyberlab sudo: admin : TTY=pts/1 ; COMMAND=/bin/cat /etc/shadow`);
a.push(`${T(190)} cyberlab sshd[1021]: pam_unix(sshd:session): session closed for user admin`);
export const AUTH_LOG = a.join("\n") + "\n";
export const AUTH_LINES = a;
export const FAILED_TOTAL = a.filter((l) => l.includes("Failed password")).length;
export const FAILED_99 = a.filter((l) => l.includes("Failed") && l.includes("10.0.0.99")).length;

export const ACCESS_LINES = [
  `10.0.0.5 - - [14/Mar/2026:09:10:01 +0000] "GET / HTTP/1.1" 200 5120`,
  `10.0.0.5 - - [14/Mar/2026:09:10:02 +0000] "GET /style.css HTTP/1.1" 200 1024`,
  `10.0.0.7 - - [14/Mar/2026:09:12:44 +0000] "GET /news HTTP/1.1" 200 4096`,
  `10.0.0.77 - - [14/Mar/2026:03:02:11 +0000] "GET /admin HTTP/1.1" 404 153`,
  `10.0.0.77 - - [14/Mar/2026:03:02:12 +0000] "GET /wp-login.php HTTP/1.1" 404 153`,
  `10.0.0.77 - - [14/Mar/2026:03:02:12 +0000] "GET /phpmyadmin HTTP/1.1" 404 153`,
  `10.0.0.77 - - [14/Mar/2026:03:02:13 +0000] "GET /backup.zip HTTP/1.1" 404 153`,
  `10.0.0.77 - - [14/Mar/2026:03:02:14 +0000] "GET /.git/config HTTP/1.1" 404 153`,
  `10.0.0.9 - - [14/Mar/2026:09:30:10 +0000] "GET /search?q=<script>alert(1)</script> HTTP/1.1" 200 2048`,
  `10.0.0.9 - - [14/Mar/2026:09:31:02 +0000] "GET /login?user=admin'-- HTTP/1.1" 200 512`,
  `10.0.0.9 - - [14/Mar/2026:09:32:20 +0000] "GET /../../etc/passwd HTTP/1.1" 400 0`,
  `10.0.0.7 - - [14/Mar/2026:09:40:00 +0000] "POST /login HTTP/1.1" 302 0`,
  `10.0.0.5 - - [14/Mar/2026:10:00:00 +0000] "GET /about HTTP/1.1" 200 3000`,
  `10.0.0.77 - - [14/Mar/2026:03:02:15 +0000] "GET /config.php.bak HTTP/1.1" 404 153`,
];
export const ACCESS_LOG = ACCESS_LINES.join("\n") + "\n";

const P = (no: number, t: number, src: string, dst: string, proto: string, sp: number | undefined, dp: number | undefined, len: number, info: string, payload?: string, flags?: string): Packet => ({ no, t, src, dst, proto, sp, dp, len, info, payload, flags });
export const PACKETS: Packet[] = [
  P(1, 0.0, "10.0.0.5", "10.0.0.53", "DNS", 53211, 53, 74, "Standard query A school.lab"),
  P(2, 0.02, "10.0.0.53", "10.0.0.5", "DNS", 53, 53211, 90, "Standard query response A school.lab → 10.0.0.10"),
  P(3, 0.03, "10.0.0.5", "10.0.0.10", "TCP", 50432, 80, 66, "50432 → 80 [SYN]", undefined, "SYN"),
  P(4, 0.04, "10.0.0.10", "10.0.0.5", "TCP", 80, 50432, 66, "80 → 50432 [SYN, ACK]", undefined, "SYN,ACK"),
  P(5, 0.04, "10.0.0.5", "10.0.0.10", "TCP", 50432, 80, 54, "50432 → 80 [ACK]", undefined, "ACK"),
  P(6, 0.05, "10.0.0.5", "10.0.0.10", "HTTP", 50432, 80, 412, "GET /login HTTP/1.1", "GET /login HTTP/1.1\nHost: school.lab\nUser-Agent: Browser/1.0"),
  P(7, 0.07, "10.0.0.10", "10.0.0.5", "HTTP", 80, 50432, 1180, "HTTP/1.1 200 OK (text/html)", "HTTP/1.1 200 OK\nContent-Type: text/html\n\n<form action=/login method=post>…"),
  P(8, 4.1, "10.0.0.5", "10.0.0.10", "HTTP", 50432, 80, 520, "POST /login HTTP/1.1 (form)", "POST /login HTTP/1.1\nHost: school.lab\n\nuser=anna&pass=hunter2"),
  P(9, 4.12, "10.0.0.10", "10.0.0.5", "HTTP", 80, 50432, 340, "HTTP/1.1 302 Found → /cabinet", "HTTP/1.1 302 Found\nLocation: /cabinet\nSet-Cookie: sid=ab12cd"),
  P(10, 4.3, "10.0.0.5", "10.0.0.1", "ICMP", undefined, undefined, 98, "Echo (ping) request id=0x1a2b"),
  P(11, 4.31, "10.0.0.1", "10.0.0.5", "ICMP", undefined, undefined, 98, "Echo (ping) reply id=0x1a2b"),
  P(12, 5.0, "10.0.0.5", "10.0.0.60", "UDP", 50111, 5004, 1200, "UDP 1200 bytes (видеопоток)"),
  P(13, 5.01, "10.0.0.5", "10.0.0.60", "UDP", 50111, 5004, 1200, "UDP 1200 bytes (видеопоток)"),
  P(14, 5.5, "10.0.0.5", "203.0.113.20", "TCP", 50500, 443, 66, "50500 → 443 [SYN]", undefined, "SYN"),
  P(15, 5.52, "10.0.0.5", "203.0.113.20", "TLS", 50500, 443, 517, "Client Hello (SNI: shop.lab)", "[зашифровано] TLS 1.3 Client Hello"),
  P(16, 5.56, "203.0.113.20", "10.0.0.5", "TLS", 443, 50500, 1400, "Server Hello, Certificate", "[зашифровано] TLS 1.3 Server Hello"),
  P(17, 5.7, "10.0.0.5", "203.0.113.20", "TLS", 50500, 443, 600, "Application Data", "[зашифровано] 17 03 03 …"),
  P(18, 9.0, "10.0.0.99", "10.0.0.10", "TCP", 40001, 21, 60, "40001 → 21 [SYN]", undefined, "SYN"),
  P(19, 9.01, "10.0.0.99", "10.0.0.10", "TCP", 40002, 22, 60, "40002 → 22 [SYN]", undefined, "SYN"),
  P(20, 9.02, "10.0.0.99", "10.0.0.10", "TCP", 40003, 23, 60, "40003 → 23 [SYN]", undefined, "SYN"),
  P(21, 9.03, "10.0.0.99", "10.0.0.10", "TCP", 40004, 80, 60, "40004 → 80 [SYN]", undefined, "SYN"),
  P(22, 9.04, "10.0.0.99", "10.0.0.10", "TCP", 40005, 443, 60, "40005 → 443 [SYN]", undefined, "SYN"),
  P(23, 9.05, "10.0.0.10", "10.0.0.99", "TCP", 80, 40004, 60, "80 → 40004 [SYN, ACK]", undefined, "SYN,ACK"),
  P(24, 9.2, "10.0.0.7", "10.0.0.255", "ARP", undefined, undefined, 42, "Who has 10.0.0.1? Tell 10.0.0.7"),
  P(25, 9.3, "10.0.0.5", "10.0.0.53", "DNS", 53300, 53, 70, "Standard query A cyberlab.test"),
];

export const EMAILS: Email[] = [
  { id: "e1", from: "teacher@school.lab", name: "Мария Ивановна", to: "anna@school.lab", subject: "Расписание на завтра", date: "14 мар 08:10", body: "Привет, Анна!\nЗавтра первым уроком информатика в кабинете 12. Возьми тетрадь.\n\nМария Ивановна", phish: false, flags: [] },
  { id: "e2", from: "support@sch00l-secure.com", name: "Служба безопасности школы", to: "anna@school.lab", subject: "СРОЧНО! Ваш аккаунт будет заблокирован", date: "14 мар 03:44", body: "Уважаемый пользователь! Мы заметили подозрительный вход. Если вы не подтвердите пароль в течение 1 часа, аккаунт будет удалён навсегда!!!", links: [{ text: "Подтвердить аккаунт", href: "http://school.lab.login-verify.ru/confirm" }], phish: true, flags: ["Давление срочностью", "Поддельный домен отправителя", "Подозрительная ссылка", "Просьба ввести пароль"] },
  { id: "e3", from: "promo@gift-prize.top", name: "Мега-Розыгрыш", to: "anna@school.lab", subject: "Вы выиграли новый телефон!", date: "13 мар 22:15", body: "Поздравляем! Вы — 1 000 000-й посетитель. Заберите приз, заплатив только 299 ₽ за доставку.", links: [{ text: "ЗАБРАТЬ ПРИЗ", href: "http://gift-prize.top/claim?id=77" }], phish: true, flags: ["Слишком хорошо, чтобы быть правдой", "Подозрительная ссылка", "Просьба заплатить"] },
  { id: "e4", from: "library@school.lab", name: "Библиотека", to: "anna@school.lab", subject: "Книга ждёт вас", date: "13 мар 14:00", body: "Здравствуйте! Книга «Мир компьютеров», которую вы заказывали, ждёт вас на выдаче до пятницы.", phish: false, flags: [] },
  { id: "e5", from: "it-admin@school.lab.co", name: "IT-администратор", to: "anna@school.lab", subject: "Обновление пароля (файл во вложении)", date: "13 мар 11:30", body: "Для обновления пароля запустите программу из вложения. Сообщите пароль в ответном письме.", attach: "password_update.exe", phish: true, flags: ["Поддельный домен отправителя", "Опасное вложение", "Просьба ввести пароль"] },
  { id: "e6", from: "mila@mail.lab", name: "Мила", to: "anna@school.lab", subject: "Фото с экскурсии", date: "12 мар 19:00", body: "Привет! Выложила фотки в общий альбом класса. Посмотри, когда будет время 🙂", phish: false, flags: [] },
  { id: "e7", from: "skins@free-skins.gg", name: "FreeSkins", to: "anna@school.lab", subject: "Бесплатные скины — только сегодня!", date: "12 мар 16:20", body: "Получи редкие скины бесплатно! Просто войди через свой игровой аккаунт.", links: [{ text: "Войти и получить", href: "http://185.15.22.9/skins/login" }], phish: true, flags: ["Давление срочностью", "Подозрительная ссылка", "Просьба ввести пароль"] },
  { id: "e8", from: "orders@shop.lab", name: "Магазин shop.lab", to: "anna@school.lab", subject: "Чек по заказу №55", date: "11 мар 12:00", body: "Спасибо за покупку! Ваш заказ №55 оформлен. Детали доступны в личном кабинете.", links: [{ text: "Мои заказы", href: "https://shop.lab/orders/55" }], phish: false, flags: [] },
];

export const PROCESSES = [
  { pid: 1, user: "root", cpu: 0.1, mem: 0.4, cmd: "systemd" },
  { pid: 312, user: "root", cpu: 0.0, mem: 0.2, cmd: "sshd" },
  { pid: 540, user: "root", cpu: 0.3, mem: 1.1, cmd: "Xorg" },
  { pid: 801, user: "student", cpu: 1.2, mem: 3.4, cmd: "gnome-shell" },
  { pid: 1190, user: "student", cpu: 0.1, mem: 0.6, cmd: "bash" },
  { pid: 1302, user: "student", cpu: 0.0, mem: 0.3, cmd: "cyberlab-agent" },
  { pid: 4444, user: "alice", cpu: 0.0, mem: 0.1, cmd: "sleep 9999" },
  { pid: 6666, user: "guest", cpu: 87.5, mem: 12.3, cmd: "miner.sh" },
];
