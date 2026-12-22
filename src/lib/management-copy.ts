import type { Locale } from "./platform-i18n";
const copy = {
  bookingSearch: [
    "Search reference, customer, phone, vehicle or container",
    "მოძებნეთ ნომერი, კლიენტი, ტელეფონი, ავტომობილი ან კონტეინერი",
    "Номер, клиент, телефон, автомобиль или контейнер",
  ],
  exportAllBookings: [
    "Export all bookings",
    "ყველა ჯავშნის ექსპორტი",
    "Экспорт всех заказов",
  ],
  recordsOf: ["of", "სულ", "из"],
  bookingPages: ["Booking pages", "ჯავშნების გვერდები", "Страницы заказов"],
  page: ["Page", "გვერდი", "Страница"],
  bookingScope: [
    "Dashboard scope applied.",
    "გამოყენებულია დაფის ფილტრი.",
    "Применён фильтр из панели статистики.",
  ],
  categories: [
    "Vehicle categories",
    "ავტომობილის კატეგორიები",
    "Категории автомобилей",
  ],
  addDriver: ["Add driver", "მძღოლის დამატება", "Добавить водителя"],
  addCustomer: ["Add customer", "კლიენტის დამატება", "Добавить клиента"],
  addPrice: ["Add price", "ფასის დამატება", "Добавить цену"],
  weekday0: ["Sunday", "კვირა", "Воскресенье"],
  weekday1: ["Monday", "ორშაბათი", "Понедельник"],
  weekday2: ["Tuesday", "სამშაბათი", "Вторник"],
  weekday3: ["Wednesday", "ოთხშაბათი", "Среда"],
  weekday4: ["Thursday", "ხუთშაბათი", "Четверг"],
  weekday5: ["Friday", "პარასკევი", "Пятница"],
  weekday6: ["Saturday", "შაბათი", "Суббота"],
  count: ["Booking count", "ჯავშნების რაოდენობა", "Количество заказов"],
  name: ["Name", "სახელი", "Название"],
  categoryId: [
    "Vehicle category",
    "ავტომობილის კატეგორია",
    "Категория автомобиля",
  ],
  categoryIds: [
    "Vehicle categories",
    "ავტომობილის კატეგორიები",
    "Категории автомобилей",
  ],
  isActive: ["Active status", "აქტიური სტატუსი", "Активность"],
  commissionRate: [
    "Commission rate",
    "საკომისიოს განაკვეთი",
    "Ставка комиссии",
  ],
  ACCOUNT_EXISTS: [
    "Email or phone is already in use",
    "ელფოსტა ან ტელეფონი უკვე გამოიყენება",
    "Эл. почта или телефон уже используется",
  ],
  COMPLETED_CUSTOMER_PAID: [
    "A completed booking is paid by the customer",
    "დასრულებული ჯავშანი კლიენტის მიერ გადახდილია",
    "Выполненный заказ оплачен клиентом",
  ],
  clearFilters: ["Clear filters", "ფილტრების გასუფთავება", "Сбросить фильтры"],
  activeFilters: ["Active filters", "აქტიური ფილტრები", "Активные фильтры"],
  totalRecords: ["Total records", "ჩანაწერების რაოდენობა", "Всего записей"],
  distribution: [
    "Booking distribution",
    "ჯავშნების განაწილება",
    "Распределение заказов",
  ],
  percentage: ["Percentage", "პროცენტი", "Доля"],
  total: ["Total", "სულ", "Итого"],
  recognizedRevenue: [
    "Recognized revenue",
    "აღიარებული შემოსავალი",
    "Признанная выручка",
  ],
  bookingValue: ["Booking value", "ჯავშნების ღირებულება", "Стоимость заказов"],
  completedValue: [
    "Completed booking value",
    "დასრულებული ჯავშნების ღირებულება",
    "Стоимость выполненных заказов",
  ],
  ongoingValue: [
    "Ongoing booking value",
    "მიმდინარე ჯავშნების ღირებულება",
    "Стоимость текущих заказов",
  ],
  companyShare: [
    "Company commission · 15%",
    "კომპანიის საკომისიო · 15%",
    "Комиссия компании · 15%",
  ],
  driverShare: [
    "Driver share · 85%",
    "მძღოლის წილი · 85%",
    "Доля водителя · 85%",
  ],
  driverPerformance: [
    "Driver performance",
    "მძღოლების შედეგები",
    "Показатели водителей",
  ],
  completionRate: [
    "Completion rate",
    "დასრულების მაჩვენებელი",
    "Доля выполнения",
  ],
  servicePerformance: [
    "Service statistics",
    "სერვისების სტატისტიკა",
    "Статистика услуг",
  ],
  categoryPerformance: [
    "Category statistics",
    "კატეგორიების სტატისტიკა",
    "Статистика категорий",
  ],
  dailyStatistics: [
    "Daily financial statistics",
    "დღიური ფინანსური სტატისტიკა",
    "Финансы по дням",
  ],
  monthlyStatistics: [
    "Monthly financial statistics",
    "თვიური ფინანსური სტატისტიკა",
    "Финансы по месяцам",
  ],
  completedTransactions: [
    "Completed bookings · customer paid",
    "დასრულებული ჯავშნები · კლიენტმა გადაიხადა",
    "Выполненные заказы · клиент оплатил",
  ],
  payoutStatus: [
    "Driver settlement",
    "მძღოლთან ანგარიშსწორება",
    "Расчёт с водителем",
  ],
  customerPayment: ["Customer payment", "კლიენტის გადახდა", "Оплата клиента"],
  quickActions: ["Quick actions", "სწრაფი მოქმედებები", "Быстрые действия"],
  today: ["Today", "დღეს", "Сегодня"],
  last7: ["Last 7 days", "ბოლო 7 დღე", "Последние 7 дней"],
  currentMonth: ["Current month", "მიმდინარე თვე", "Текущий месяц"],
  previousMonth: ["Previous month", "წინა თვე", "Прошлый месяц"],
  currentYear: ["Current year", "მიმდინარე წელი", "Текущий год"],
  custom: ["Custom range", "პერიოდის არჩევა", "Свой период"],
  dateBasis: ["Booking date basis", "ჯავშნის თარიღის ტიპი", "Тип даты заказа"],
  created: ["Created date", "შექმნის თარიღი", "Дата создания"],
  scheduled: ["Scheduled date", "მომსახურების თარიღი", "Дата услуги"],
  completed: ["Completion date", "დასრულების თარიღი", "Дата выполнения"],
  reportingNote: [
    "Booking statistics use the selected date basis. Recognized finances always use completion dates, including archived completed bookings.",
    "ჯავშნების სტატისტიკა იყენებს არჩეულ თარიღს. ფინანსები ყოველთვის ითვლება დასრულების თარიღით, დაარქივებული დასრულებული ჯავშნების ჩათვლით.",
    "Статистика заказов использует выбранный тип даты. Финансы всегда учитываются по дате выполнения, включая архивные выполненные заказы.",
  ],
  temporaryTariff: [
    "Temporary development tariff",
    "დროებითი სატესტო ტარიფი",
    "Временный тестовый тариф",
  ],
  confirmTariff: ["Confirm tariff", "ტარიფის დადასტურება", "Подтвердить тариф"],
  tariffNotice: [
    "Prices are selected by service, then category, equipment and route specificity. Existing booking prices are preserved.",
    "ფასი ირჩევა სერვისით, შემდეგ კატეგორიის, ტრანსპორტერისა და მარშრუტის შესაბამისობით. არსებული ჯავშნის ფასი უცვლელია.",
    "Цена выбирается по услуге, затем по категории, оборудованию и маршруту. Цены существующих заказов сохраняются.",
  ],
  removeUnused: [
    "Delete unused / archive referenced",
    "გამოუყენებლის წაშლა / გამოყენებულის არქივირება",
    "Удалить неиспользуемое / архивировать используемое",
  ],
  accountStatus: ["Account status", "ანგარიშის სტატუსი", "Статус аккаунта"],
  active: ["Active", "აქტიური", "Активен"],
  inactive: ["Inactive", "არააქტიური", "Неактивен"],
  workingStatus: ["Working status", "სამუშაო სტატუსი", "Рабочий статус"],
  working: ["Working today", "დღეს მუშაობს", "Работает сегодня"],
  rest: ["Rest day", "დასვენების დღე", "Выходной"],
  view: ["View details", "დეტალების ნახვა", "Подробнее"],
  unsavedChanges: [
    "Discard unsaved changes?",
    "შეუნახავი ცვლილებების გაუქმება?",
    "Отменить несохранённые изменения?",
  ],
  priceMissing: [
    "Some completed bookings have no fixed price. Configure their prices before reconciliation.",
    "ზოგ დასრულებულ ჯავშანს ფასი არ აქვს. შეჯერებამდე მიუთითეთ ფასი.",
    "У некоторых выполненных заказов нет цены. Укажите её до сверки.",
  ],
  financialHistory: [
    "Financial ledger · settlement and expenses",
    "ფინანსური რეესტრი · ანგარიშსწორება და ხარჯები",
    "Финансовый реестр · расчёты и расходы",
  ],
  notNetProfit: [
    "Commission is before recorded company expenses. Driver payouts are settled separately.",
    "საკომისიო ნაჩვენებია კომპანიის ხარჯების გამოკლებამდე. მძღოლთან ანგარიშსწორება ცალკე აღირიცხება.",
    "Комиссия указана до расходов компании. Выплаты водителям учитываются отдельно.",
  ],
} as const;
export function managementTranslation(
  key: string,
  locale: Locale,
): string | undefined {
  return key in copy
    ? copy[key as keyof typeof copy][
        locale === "ka" ? 1 : locale === "ru" ? 2 : 0
      ]
    : undefined;
}
