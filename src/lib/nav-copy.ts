import type { Locale } from "./platform-i18n";

// Group headings of the management sidebar. Order: en, ka, ru.
const copy = {
  operations: ["Operations", "ოპერაციები", "Операции"],
  clients: ["Clients", "კლიენტები", "Клиенты"],
  catalogue: ["Services & pricing", "სერვისები და ფასები", "Услуги и цены"],
  money: ["Finance & reports", "ფინანსები და ანგარიშები", "Финансы и отчёты"],
  administration: ["Administration", "ადმინისტრირება", "Администрирование"],
  account: ["My account", "ჩემი ანგარიში", "Мой аккаунт"],
} as const;

export function navCopy(language: Locale) {
  const index = language === "ka" ? 1 : language === "ru" ? 2 : 0;
  return (key: keyof typeof copy) => copy[key][index];
}
