import type { Topic } from "@/types";

export const BLOCKS = [
  { id: 1, title: "Погружение в мир хакеров", color: "#39ff88" },
  { id: 2, title: "Инструменты цифрового детектива", color: "#38bdf8" },
  { id: 3, title: "Лаборатория этичного хакера", color: "#a78bfa" },
  { id: 4, title: "Стань специалистом", color: "#fbbf24" },
];
const T = (id: number, block: number, title: string, short: string, lab: string, labId: string, icon: string, skill: string, desc: string, intro: string): Topic => ({ id, block, title, short, lab, labId, icon, skill, desc, intro });
export const TOPICS: Topic[] = [
  T(1, 1, "Кто такой этичный хакер", "Этичный хакер", "Cyber Incident Lab", "incident", "ShieldCheck", "Digital Forensics", "Виды хакеров, уязвимости, правила и разбор учебного инцидента.", "Расследуй цифровой инцидент: изучай журналы, строй хронологию и делай выводы."),
  T(2, 1, "Пароли и безопасность аккаунтов", "Пароли", "Password Security Lab", "password", "KeyRound", "Cryptography", "Надёжные пароли, хеширование, двухфакторная защита.", "Проверяй пароли, смотри на хеши и настраивай защиту учебных аккаунтов."),
  T(3, 1, "Python для киберспециалиста", "Python", "Python Lab", "python", "Code2", "Python", "Переменные, циклы, функции, файлы и первые инструменты.", "Пиши настоящий код — он запустится прямо в браузере, в безопасной песочнице."),
  T(4, 1, "Как устроен интернет", "Интернет", "Internet Simulator", "internet", "Globe", "Networking", "IP, DNS, маршруты, клиент-сервер, HTTP/HTTPS.", "Настраивай виртуальные компьютеры и смотри, как данные идут к серверу."),
  T(5, 2, "Linux", "Linux", "Linux Desktop Simulator", "linux", "Terminal", "Linux", "Рабочий стол, файлы, терминал, права доступа.", "Войди в виртуальный Linux и работай с настоящими командами."),
  T(6, 2, "Цифровая криминалистика", "Криминалистика", "Digital Forensics Lab", "forensics", "Search", "Digital Forensics", "Следы, логи, метаданные, хронология, отчёт.", "Найди цифровые следы в файлах, логах и метаданных."),
  T(7, 2, "Социальная инженерия и фишинг", "Фишинг", "Phishing Detection Lab", "phishing", "MailWarning", "Security Analysis", "Манипуляции, поддельные письма и сайты, проверка ссылок.", "Разбирай письма в виртуальной почте и находи обман."),
  T(8, 2, "Криптография", "Криптография", "Crypto Lab", "crypto", "Lock", "Cryptography", "Шифры, ключи, хеши, подпись, шифрование и расшифровка.", "Шифруй и расшифровывай — алгоритмы работают по-настоящему."),
  T(9, 3, "Как устроены сайты", "Сайты", "Web Development Lab", "webdev", "LayoutTemplate", "Web Security", "HTML, CSS, JavaScript, формы и пользовательский ввод.", "Меняй код сайта и сразу видь результат в виртуальном браузере."),
  T(10, 3, "Веб-безопасность", "Веб-безопасность", "Web Security Lab", "websec", "Bug", "Web Security", "Проверка ввода, учебные SQL-инъекции и XSS, исправление.", "Находи и чини уязвимости в учебных сайтах-моделях."),
  T(11, 3, "Сетевой анализ", "Сетевой анализ", "Network Analysis Lab", "netanalysis", "Network", "Networking", "Пакеты, TCP/UDP/DNS/HTTP, основы Wireshark.", "Исследуй подготовленный трафик как настоящий аналитик."),
  T(12, 3, "Аудит безопасности", "Аудит", "Security Audit Lab", "audit", "ClipboardCheck", "Security Analysis", "Активы, угрозы, риски, приоритеты, отчёт.", "Проверь учебную инфраструктуру и составь отчёт."),
  T(13, 4, "Защита компьютера и сети", "Защита", "Defense Lab", "defense", "Shield", "Linux", "Firewall, права, обновления, резервные копии.", "Настрой защиту виртуального компьютера и проверь результат."),
  T(14, 4, "Создание инструмента безопасности", "Свои инструменты", "Security Tools Workshop", "tools", "Wrench", "Python", "Python-инструменты: логи, целостность файлов, отчёты.", "Напиши собственные инструменты безопасности на Python."),
  T(15, 4, "CTF Arena", "CTF", "CTF Arena", "ctf", "Flag", "Security Analysis", "Поиск флагов в данных, шифрах, логах и файлах.", "Находи флаги CYBER{...} в учебных данных."),
  T(16, 4, "Финальный проект", "Финал", "Final Cyber Mission", "final", "Trophy", "Security Analysis", "Комплексная миссия по виртуальной инфраструктуре.", "Применяй всё, что узнал: исследуй, найди проблемы, исправь и сдай отчёт."),
];
export const SKILLS = ["Linux", "Networking", "Python", "Cryptography", "Web Security", "Digital Forensics", "Security Analysis"];
export const topicById = (id: number) => TOPICS[id - 1];
