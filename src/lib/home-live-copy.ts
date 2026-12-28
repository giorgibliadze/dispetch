import type { Locale } from "./platform-i18n";

// Copy for the homepage "right now" section. Order: en, ka, ru.
const copy = {
  label: ["Right now", "ახლა პლატფორმაზე", "Сейчас на платформе"],
  title: [
    "What is happening on the platform",
    "რა ხდება პლატფორმაზე ახლა",
    "Что происходит на платформе",
  ],
  body: [
    "Live figures from our dispatch, updated on every visit.",
    "რეალური მონაცემები ჩვენი დისპეჩერიდან, განახლებული ყოველ შემოსვლაზე.",
    "Актуальные данные диспетчерской, обновляются при каждом визите.",
  ],
  statAvailable: [
    "Drivers available now",
    "ხელმისაწვდომი მძღოლი ახლა",
    "Свободных водителей сейчас",
  ],
  statCities: ["Cities served", "მომსახურებული ქალაქი", "Городов обслуживания"],
  statCompleted: [
    "Completed transfers",
    "შესრულებული გადაზიდვა",
    "Выполненных перевозок",
  ],
  driversTitle: [
    "Available drivers",
    "ახლა ხელმისაწვდომი მძღოლები",
    "Свободные водители",
  ],
  allDrivers: ["All drivers", "ყველა მძღოლი", "Все водители"],
  noDrivers: [
    "No driver is marked available right now. Send a request and the dispatcher will find one for you.",
    "ამ წუთას ხელმისაწვდომად მონიშნული მძღოლი არ არის. გამოგზავნეთ მოთხოვნა და დისპეჩერი მოგიძებნით.",
    "Сейчас нет свободных водителей. Оставьте заявку, и диспетчер подберёт водителя.",
  ],
  guestTitle: [
    "Follow your orders",
    "თვალი ადევნეთ შეკვეთებს",
    "Следите за заказами",
  ],
  guestBody: [
    "Sign in to see the status and history of every order you place.",
    "შედით სისტემაში და ნახეთ თითოეული შეკვეთის სტატუსი და ისტორია.",
    "Войдите, чтобы видеть статус и историю каждого заказа.",
  ],
  signIn: ["Sign in", "სისტემაში შესვლა", "Войти"],
  register: ["Create account", "რეგისტრაცია", "Регистрация"],
  customerTitle: [
    "Your latest order",
    "თქვენი ბოლო შეკვეთა",
    "Ваш последний заказ",
  ],
  customerNone: [
    "You have no orders yet. Your first request will appear here.",
    "ჯერ შეკვეთა არ გაქვთ. პირველი მოთხოვნა აქ გამოჩნდება.",
    "Заказов пока нет. Первая заявка появится здесь.",
  ],
  activeOrders: ["Active orders", "მიმდინარე შეკვეთები", "Активные заказы"],
  allOrders: ["All my orders", "ყველა ჩემი შეკვეთა", "Все мои заказы"],
  driverTitle: ["Your work", "თქვენი სამუშაო", "Ваша работа"],
  driverStatus: ["Your status", "თქვენი სტატუსი", "Ваш статус"],
  activeJobs: ["Active jobs", "აქტიური დავალებები", "Активные задания"],
  nextJob: ["Next job", "შემდეგი დავალება", "Следующее задание"],
  noJobs: [
    "No upcoming jobs.",
    "მომავალი დავალება არ გაქვთ.",
    "Предстоящих заданий нет.",
  ],
  openDashboard: ["Open my cabinet", "კაბინეტის გახსნა", "Открыть кабинет"],
} as const;

export function homeLiveCopy(language: Locale) {
  const index = language === "ka" ? 1 : language === "ru" ? 2 : 0;
  return (key: keyof typeof copy) => copy[key][index];
}
