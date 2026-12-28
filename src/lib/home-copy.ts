import type { Locale } from "./platform-i18n";

// Copy for the homepage information sections. Longer texts come from company-page-copy.
// Order: en, ka, ru.
const copy = {
  aboutMore: ["More about us", "მეტი ჩვენს შესახებ", "Подробнее о нас"],
  servicesMore: [
    "How each service works",
    "როგორ მუშაობს თითოეული მომსახურება",
    "Как работает каждая услуга",
  ],
  requestService: [
    "Request this service",
    "მომსახურების მოთხოვნა",
    "Заказать услугу",
  ],
  whatWeMove: ["What we transport", "რას გადავზიდავთ", "Что мы перевозим"],
  whatWeMoveBody: [
    "Vehicle categories currently available in requests.",
    "ავტომობილის კატეგორიები, რომლებიც ამჟამად მოთხოვნაშია ხელმისაწვდომი.",
    "Категории автомобилей, доступные сейчас в заявке.",
  ],
  processMore: ["Start a request", "მოთხოვნის დაწყება", "Начать заявку"],
  contactMore: [
    "All contact details",
    "ყველა საკონტაქტო ინფორმაცია",
    "Все контакты",
  ],
  phone: ["Phone", "ტელეფონი", "Телефон"],
  email: ["Email", "ელფოსტა", "Эл. почта"],
  address: ["Office", "ოფისი", "Офис"],
  hours: ["Working hours", "სამუშაო საათები", "Часы работы"],
  writeUs: ["Message us", "მოგვწერეთ", "Написать нам"],
} as const;

export function homeCopy(language: Locale) {
  const index = language === "en" ? 0 : language === "ka" ? 1 : 2;
  return (key: keyof typeof copy): string => copy[key][index];
}
