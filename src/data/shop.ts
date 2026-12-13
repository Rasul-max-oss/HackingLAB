import type { Item, Look, Rarity, ShopCat, Slot } from "@/types";

const cat: Record<Slot, ShopCat> = { face: "Лица", hair: "Причёски", top: "Одежда", bottom: "Одежда", gloves: "Одежда", shoes: "Обувь", glasses: "Аксессуары", head: "Аксессуары", mask: "Аксессуары", back: "Аксессуары", neck: "Аксессуары", tech: "Аксессуары", bg: "Фоны", frame: "Рамки", fx: "Эффекты" };
const PR: Record<Rarity, number> = { common: 50, uncommon: 120, rare: 260, epic: 480, legendary: 1000 };
const I = (id: string, slot: Slot, name: string, rarity: Rarity | "free", desc: string, price?: number, extra: Partial<Item> = {}): Item =>
  ({ id, slot, name, cat: cat[slot], rarity: rarity === "free" ? "common" : rarity, price: rarity === "free" ? 0 : price ?? PR[rarity], desc, ...extra });
const G = (text: string, ach: string): Partial<Item> => ({ grant: true, req: { text, ach } });

export const ITEMS: Item[] = [
  I("f1", "face", "Классика", "free", "Базовое лицо"), I("f2", "face", "Спокойный взгляд", "free", "Чуть более строгие черты"),
  I("f3", "face", "Веснушки", "uncommon", "Лёгкие веснушки на щеках"), I("f4", "face", "Киберглаз", "rare", "Сканер вместо левого глаза"),
  I("f5", "face", "Шрам", "rare", "След от старого бага"), I("f6", "face", "Неон-узор", "epic", "Светящиеся линии на лице"),
  I("h1", "hair", "Короткие", "free", "Аккуратная стрижка"), I("h2", "hair", "Ёжик", "free", "Короткий ёжик"), I("h8", "hair", "Без волос", "free", "Гладкая голова"),
  I("h3", "hair", "Длинные", "common", "Волосы до плеч"), I("h4", "hair", "Кудри", "uncommon", "Пышные кудри"), I("h5", "hair", "Хвост", "uncommon", "Высокий хвост"),
  I("h6", "hair", "Ирокез", "rare", "Яркий гребень"), I("h7", "hair", "Афро", "rare", "Объёмная причёска"),
  I("t1", "top", "Футболка", "free", "Простая футболка"), I("t2", "top", "Худи", "free", "Тёмное худи"),
  I("t3", "top", "Бомбер", "uncommon", "Лёгкая куртка-бомбер"), I("t4", "top", "Кожаная куртка", "rare", "Куртка с неоновой строчкой"), I("t5", "top", "Костюм", "rare", "Строгий костюм аналитика"),
  I("t6", "top", "Худи Linux Specialist", "epic", "Худи с пингвином. Знак мастера терминала", 0, G("Достижение «Мастер терминала»", "terminal_master")),
  I("t7", "top", "Куртка Network Engineer", "epic", "Куртка сетевого инженера с узлами сети", 0, G("Достижение «Сетевой исследователь»", "netexplorer")),
  I("t8", "top", "Футболка Python Developer", "uncommon", "Футболка с питоном", 0, G("Достижение «Python Developer»", "python")),
  I("t9", "top", "Костюм Cyber Specialist", "legendary", "Легендарный костюм за финальный проект", 0, G("Завершить финальный проект", "specialist")),
  I("b1", "bottom", "Джинсы", "free", "Классические джинсы"), I("b2", "bottom", "Шорты", "free", "Спортивные шорты"),
  I("b3", "bottom", "Карго", "uncommon", "Штаны с карманами"), I("b4", "bottom", "Тёмные брюки", "common", "Строгие брюки"), I("b5", "bottom", "Тех-лосины", "rare", "С неоновыми полосами"),
  I("s1", "shoes", "Кроссовки", "free", "Белые кроссовки"), I("s4", "shoes", "Кеды", "common", "Тёмные кеды"), I("s2", "shoes", "Ботинки", "uncommon", "Высокие ботинки"), I("s3", "shoes", "Неон-кроссовки", "rare", "Светящиеся подошвы"),
  I("g0", "gloves", "Без перчаток", "free", "Руки свободны"), I("g1", "gloves", "Чёрные перчатки", "uncommon", "Тонкие перчатки"), I("g2", "gloves", "Тех-перчатки", "rare", "С голубыми датчиками"), I("g3", "gloves", "Кибер-латные", "epic", "Светящиеся перчатки"),
  I("gl0", "glasses", "Без очков", "free", "Нет очков"), I("gl1", "glasses", "Круглые очки", "common", "Классика"), I("gl2", "glasses", "Тёмные очки", "uncommon", "Солнцезащитные"), I("gl4", "glasses", "VR-визор", "rare", "Визор виртуальной реальности"),
  I("gl3", "glasses", "Очки Digital Detective", "epic", "Для настоящих цифровых детективов", 0, G("Достижение «Цифровой детектив»", "detective")), I("gl5", "glasses", "HUD-монокль", "epic", "Монокль с интерфейсом"),
  I("hd0", "head", "Без головного убора", "free", "Ничего на голове"), I("hd1", "head", "Кепка", "common", "Кепка козырьком вперёд"), I("hd2", "head", "Шапка-бини", "common", "Тёплая шапка"), I("hd3", "head", "Наушники", "uncommon", "Накладные наушники"),
  I("hd4", "head", "Игровая гарнитура", "rare", "Наушники с микрофоном"), I("hd5", "head", "Капюшон", "rare", "Капюшон надет"), I("hd6", "head", "Кошачья гарнитура", "epic", "Наушники с ушками"),
  I("m0", "mask", "Без маски", "free", "Лицо открыто"), I("m1", "mask", "Бандана", "uncommon", "Бандана на лице"), I("m3", "mask", "Неон-маска", "rare", "Светящаяся полумаска"),
  I("m2", "mask", "Маска Cryptographer", "epic", "Маска с шифром Цезаря", 0, G("Достижение «Криптограф»", "cryptographer")),
  I("bk0", "back", "Без рюкзака", "free", "Налегке"), I("bk1", "back", "Рюкзак", "common", "Школьный рюкзак"), I("bk2", "back", "Рюкзак для ноутбука", "uncommon", "С наклейками"), I("bk4", "back", "Дрон-антенна", "rare", "Антенна за спиной"), I("bk3", "back", "Голо-крылья", "epic", "Крылья из света"),
  I("n0", "neck", "Без украшений", "free", "Шея свободна"), I("n1", "neck", "Цепочка", "common", "Тонкая цепочка"), I("n2", "neck", "Шарф", "uncommon", "Тёплый шарф"), I("n3", "neck", "USB-кулон", "rare", "Флешка на шнурке"),
  I("n4", "neck", "Бейдж Security", "uncommon", "Бейдж защитника системы", 0, G("Достижение «Защитник системы»", "defender")),
  I("te0", "tech", "Нет гаджета", "free", "Без гаджетов"), I("te1", "tech", "Смарт-часы", "common", "Часы с уведомлениями"), I("te4", "tech", "Хак-браслет", "uncommon", "Браслет с экраном"), I("te2", "tech", "Мини-дрон", "rare", "Дрон-помощник"),
  I("te3", "tech", "Голо-планшет", "epic", "Планшет Web Security Analyst", 0, G("Достижение «Web Security Analyst»", "websec")),
  I("bg1", "bg", "Тёмная сетка", "free", "Базовый фон"), I("bg2", "bg", "Синий градиент", "free", "Спокойный фон"), I("bg3", "bg", "Серверная", "uncommon", "Ряды серверов"), I("bg4", "bg", "Поток кода", "rare", "Строки кода"),
  I("bg5", "bg", "Ночной город", "rare", "Силуэты небоскрёбов"), I("bg6", "bg", "Космос", "epic", "Звёздное небо"), I("bg7", "bg", "SOC-центр", "epic", "Мониторы центра безопасности"),
  I("fr0", "frame", "Без рамки", "free", "Нет рамки"), I("fr1", "frame", "Зелёная линия", "common", "Тонкая зелёная рамка"), I("fr2", "frame", "Голубая линия", "common", "Тонкая голубая рамка"), I("fr3", "frame", "Золотая рамка", "rare", "Золотой контур"),
  I("fr5", "frame", "CTF Champion", "epic", "Рамка победителя CTF", 0, G("Достижение «CTF Challenger»", "ctf")), I("fr4", "frame", "Legendary Hex", "legendary", "Шестигранная рамка специалиста", 0, G("Завершить финальный проект", "specialist")),
  I("fx0", "fx", "Без эффекта", "free", "Спокойно"), I("fx1", "fx", "Искры", "uncommon", "Мерцающие искры"), I("fx2", "fx", "Зелёная аура", "rare", "Свечение вокруг"), I("fx3", "fx", "Цифровой дождь", "rare", "Падающие символы"),
  I("fx4", "fx", "Голо-кольца", "epic", "Вращающиеся кольца"), I("fx5", "fx", "Разряды", "epic", "Электрические разряды"),
];
export const itemById = (id: string) => ITEMS.find((i) => i.id === id);
export const FREE_IDS = ITEMS.filter((i) => i.price === 0 && !i.grant).map((i) => i.id);
export const DEFAULT_LOOK: Look = {
  skin: "#f1c9a5", hairColor: "#2b2b3a", eyeColor: "#38bdf8", anim: "idle", body: 0,
  slots: { face: "f1", hair: "h1", top: "t2", bottom: "b1", shoes: "s1", gloves: "g0", glasses: "gl0", head: "hd0", mask: "m0", back: "bk0", neck: "n0", tech: "te0", bg: "bg1", frame: "fr0", fx: "fx0" },
};
export const RARITY_COLOR: Record<Rarity, string> = { common: "#9ca3af", uncommon: "#4ade80", rare: "#38bdf8", epic: "#c084fc", legendary: "#fbbf24" };
export const RARITY_RU: Record<Rarity, string> = { common: "Common", uncommon: "Uncommon", rare: "Rare", epic: "Epic", legendary: "Legendary" };
export const SKINS = ["#fde0c8", "#f1c9a5", "#e0ac84", "#c68b62", "#8d5a3b", "#5c3a24"];
export const HAIR_COLORS = ["#2b2b3a", "#5a3825", "#a0522d", "#e3b341", "#d9d9d9", "#39ff88", "#38bdf8", "#c084fc", "#f43f5e"];
export const EYE_COLORS = ["#38bdf8", "#39ff88", "#8b5a2b", "#6b7280", "#c084fc", "#fbbf24"];

export const SLOT_EMOJI: Record<Slot, string> = { face: "🙂", hair: "💇", top: "👕", bottom: "👖", shoes: "👟", gloves: "🧤", glasses: "👓", head: "🧢", mask: "😷", back: "🎒", neck: "📿", tech: "⌚", bg: "🖼️", frame: "🔲", fx: "✨" };
