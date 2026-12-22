// Exact existing labels from the pre-multi-role translation catalog; source catalog is unchanged.
import type { Locale } from "./platform-i18n";
const copy = {
  "განათავსეთ ავტომობილი და მიიღეთ შეთავაზებები მძღოლებისგან.": {
    en: "List vehicles and receive offers from drivers.",
    ru: "Размещайте автомобили и получайте предложения водителей.",
  },
  "მზადაა გადასაზიდად": { en: "Ready for transport", ru: "Готово к перевозке" },
  "მძღოლი შერჩეულია": { en: "Driver selected", ru: "Водитель выбран" },
  "აქტიური გადაზიდვა": { en: "Active shipment", ru: "Активная перевозка" },
  დასრულებული: { en: "Completed", ru: "Завершено" },
  გზაშია: { en: "In transit", ru: "В пути" },
  "განცხადებები ვერ მოიძებნა. შეცვალეთ ფილტრები ან დაამატეთ ახალი შეკვეთა.": {
    en: "No listings found. Change filters or add a new order.",
    ru: "Объявления не найдены. Измените фильтры или добавьте заказ.",
  },
  ავტოგადაზიდვები: {
    en: "Vehicle transport",
    ru: "Автоперевозки",
  },
  "სამუშაო სივრცე": {
    en: "Workspace",
    ru: "Рабочая область",
  },
  მენიუ: {
    en: "Menu",
    ru: "Меню",
  },
  "ფოთი — თბილისი": {
    en: "Poti — Tbilisi",
    ru: "Поти — Тбилиси",
  },
  "გადაზიდვები": {
    en: "Load board",
    ru: "Биржа перевозок",
  },
  "მართეთ და მოძებნეთ ავტომობილების გადაზიდვები ერთ სივრცეში.": {
    en: "Find and manage vehicle shipments in one place.",
    ru: "Ищите и управляйте перевозками автомобилей в одном месте.",
  },
  "ახალი განცხადება": {
    en: "New listing",
    ru: "Новое объявление",
  },
  "ფილტრების გასუფთავება": {
    en: "Clear filters",
    ru: "Сбросить фильтры",
  },
  "მოდელი, VIN ან №": {
    en: "Model, VIN or number",
    ru: "Модель, VIN или №",
  },
  ძებნა: {
    en: "Search",
    ru: "Поиск",
  },
  "ყველა სტატუსი": {
    en: "All statuses",
    ru: "Все статусы",
  },
  "ყველა მდგომარეობა": {
    en: "All conditions",
    ru: "Любое состояние",
  },
  დადის: {
    en: "Running",
    ru: "На ходу",
  },
  "არ დადის": {
    en: "Non-running",
    ru: "Не на ходу",
  },
  უახლესი: {
    en: "Newest",
    ru: "Новые",
  },
  "ფასი ↓": {
    en: "Price ↓",
    ru: "Цена ↓",
  },
  "ფასი ↑": {
    en: "Price ↑",
    ru: "Цена ↑",
  },
  "მომხმარებელთა მხარდაჭერა": {
    en: "Customer support",
    ru: "Поддержка клиентов",
  },
  "დაგვიკავშირდით ტელეფონით ან ელფოსტით.": {
    en: "Contact us by phone or email.",
    ru: "Свяжитесь с нами по телефону или электронной почте.",
  },
  "ავტომობილების გადაზიდვის პლატფორმა": {
    en: "Vehicle transport platform",
    ru: "Платформа автомобильных перевозок",
  },
  ხელმისაწვდომი: {
    en: "Available",
    ru: "Доступные",
  },
  დანიშნული: {
    en: "Assigned",
    ru: "Назначено",
  },
  გზაში: {
    en: "In transit",
    ru: "В пути",
  },
  ჩაბარებული: {
    en: "Delivered",
    ru: "Доставленные",
  },
  განცხადება: {
    en: "listing(s)",
    ru: "объявлений",
  },
  "აირჩიეთ განცხადება დეტალების სანახავად.": {
    en: "Select a listing to view the details.",
    ru: "Выберите объявление для просмотра деталей.",
  },
  დამკვეთი: {
    en: "Shipper",
    ru: "Заказчик",
  },
  შეტყობინებები: {
    en: "Notifications",
    ru: "Уведомления",
  },
} as const;
export function referenceCopy(language: Locale) {
  return (key: keyof typeof copy) =>
    language === "ka" ? key : copy[key][language];
}
