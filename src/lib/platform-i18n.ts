import { recordTranslation } from "./record-copy";
import { analyticsTranslation } from "./analytics-copy";
import { managementTranslation } from "./management-copy";
import { businessTranslation } from "./business-copy";
import { publicTranslation } from "./public-copy";
import { featureTranslation } from "./feature-copy";
import { invoiceTranslation } from "./invoice-copy";
export type Locale = "ka" | "en" | "ru";
const messages = {
  privateRecords: ["Private records", "შიდა მონაცემები", "Внутренние данные"],
  OWNER_BOOTSTRAPPED: [
    "Owner account initialized",
    "მფლობელის ანგარიში შეიქმნა",
    "Создан аккаунт владельца",
  ],
  DRIVER_REGISTERED: [
    "Driver registered",
    "მძღოლი დარეგისტრირდა",
    "Водитель зарегистрирован",
  ],
  PUBLIC_BOOKING_CREATED: [
    "Public request submitted",
    "საჯარო მოთხოვნა გაიგზავნა",
    "Публичная заявка отправлена",
  ],
  BOOKING_CREATED: ["Booking created", "ჯავშანი შეიქმნა", "Заявка создана"],
  BOOKING_EDITED: ["Booking edited", "ჯავშანი შეიცვალა", "Заявка изменена"],
  BOOKING_ASSIGNED: [
    "Assignment changed",
    "დანიშვნა შეიცვალა",
    "Назначение изменено",
  ],
  BOOKING_STATUS_CHANGED: [
    "Booking status changed",
    "ჯავშნის სტატუსი შეიცვალა",
    "Статус заявки изменён",
  ],
  BOOKING_ARCHIVED: [
    "Booking archived",
    "ჯავშანი დაარქივდა",
    "Заявка архивирована",
  ],
  BOOKING_UNARCHIVED: [
    "Booking restored",
    "ჯავშანი აღდგა",
    "Заявка восстановлена",
  ],
  DRIVER_APPROVAL_CHANGED: [
    "Driver approval changed",
    "მძღოლის დამტკიცება შეიცვალა",
    "Статус водителя изменён",
  ],
  DRIVER_PROFILE_EDITED: [
    "Driver profile edited",
    "მძღოლის პროფილი შეიცვალა",
    "Профиль водителя изменён",
  ],
  DISPATCHER_CREATED: [
    "Dispatcher created",
    "დისპეტჩერი შეიქმნა",
    "Диспетчер создан",
  ],
  DISPATCHER_UPDATED: [
    "Dispatcher updated",
    "დისპეტჩერი განახლდა",
    "Диспетчер обновлён",
  ],
  FINANCIAL_TRANSACTION_CREATED: [
    "Transaction recorded",
    "ტრანზაქცია ჩაიწერა",
    "Операция записана",
  ],
  PAYMENT_STATUS_CHANGED: [
    "Payment status changed",
    "გადახდის სტატუსი შეიცვალა",
    "Статус оплаты изменён",
  ],
  PASSWORD_RECOVERED: [
    "Password recovered",
    "პაროლი აღდგა",
    "Пароль восстановлен",
  ],
  PASSWORD_CHANGED: ["Password changed", "პაროლი შეიცვალა", "Пароль изменён"],
  User: ["Account", "ანგარიში", "Аккаунт"],
  Booking: ["Booking", "ჯავშანი", "Заявка"],
  DriverProfile: ["Driver profile", "მძღოლის პროფილი", "Профиль водителя"],
  FinancialTransaction: ["Transaction", "ტრანზაქცია", "Операция"],
  mailSubject: [
    "GATDISPECH.GE — password recovery",
    "GATDISPECH.GE — პაროლის აღდგენა",
    "GATDISPECH.GE — восстановление пароля",
  ],
  mailInstructions: [
    "Use this one-time link within 30 minutes:",
    "გამოიყენეთ ერთჯერადი ბმული 30 წუთის განმავლობაში:",
    "Используйте одноразовую ссылку в течение 30 минут:",
  ],
  mailIgnore: [
    "If you did not request a password reset, ignore this message.",
    "თუ პაროლის აღდგენა არ მოგითხოვიათ, უგულებელყავით წერილი.",
    "Если вы не запрашивали смену пароля, проигнорируйте сообщение.",
  ],

  total: ["Total", "სულ", "Всего"],
  createdAt: ["Created", "შექმნილია", "Создано"],
  updatedAt: ["Updated", "განახლებულია", "Обновлено"],
  completionDate: ["Completed on", "შესრულების თარიღი", "Дата завершения"],

  home: ["Home", "მთავარი", "Главная"],
  services: ["Services", "სერვისები", "Услуги"],
  booking: [
    "Request transportation",
    "გადაზიდვის მოთხოვნა",
    "Заказать перевозку",
  ],
  driverLogin: ["Driver sign in", "მძღოლის შესვლა", "Вход водителя"],
  register: [
    "Driver registration",
    "მძღოლის რეგისტრაცია",
    "Регистрация водителя",
  ],
  dashboard: ["Dashboard", "მიმოხილვა", "Обзор"],
  bookings: ["Bookings", "ჯავშნები", "Заявки"],
  drivers: ["Drivers", "მძღოლები", "Водители"],
  finance: ["Finance", "ფინანსები", "Финансы"],
  analytics: ["Analytics", "ანალიტიკა", "Аналитика"],
  employees: ["Employees", "თანამშრომლები", "Сотрудники"],
  settings: ["Settings", "პარამეტრები", "Настройки"],
  profile: ["Profile", "პროფილი", "Профиль"],
  logout: ["Sign out", "გასვლა", "Выйти"],
  login: ["Sign in", "შესვლა", "Войти"],
  management: ["Management", "მართვა", "Управление"],
  firstName: ["First name", "სახელი", "Имя"],
  lastName: ["Last name", "გვარი", "Фамилия"],
  email: ["Email", "ელფოსტა", "Эл. почта"],
  phone: ["Phone", "ტელეფონი", "Телефон"],
  password: [
    "Password (at least 12 characters)",
    "პაროლი (მინიმუმ 12 სიმბოლო)",
    "Пароль (минимум 12 символов)",
  ],
  currentPassword: ["Current password", "მიმდინარე პაროლი", "Текущий пароль"],
  passwordConfirmation: [
    "Confirm password",
    "გაიმეორეთ პაროლი",
    "Повторите пароль",
  ],
  vehicleDescription: ["Transport vehicle", "გადამზიდი ავტომობილი", "Автовоз"],
  licensePlate: ["License plate", "სახელმწიფო ნომერი", "Госномер"],
  capacity: [
    "Vehicle capacity",
    "ავტომობილების ტევადობა",
    "Вместимость автомобилей",
  ],
  terms: [
    "I accept the terms and privacy policy",
    "ვეთანხმები პირობებსა და კონფიდენციალურობის პოლიტიკას",
    "Я принимаю условия и политику конфиденциальности",
  ],
  termsTitle: [
    "Terms and privacy",
    "პირობები და კონფიდენციალურობა",
    "Условия и конфиденциальность",
  ],
  termsBody: [
    "We process your contact and vehicle details to arrange transportation and manage your account. Contact support to request correction or access. Submitted requests are reviewed by the operations team; submission does not confirm availability or a price.",
    "საკონტაქტო და ავტომობილის მონაცემებს ვიყენებთ გადაზიდვისა და ანგარიშის მართვისთვის. მონაცემებზე წვდომისა და შესწორებისთვის მიმართეთ მხარდაჭერას. მოთხოვნას განიხილავს ოპერაციების გუნდი; გაგზავნა არ ადასტურებს ხელმისაწვდომობას ან ფასს.",
    "Мы обрабатываем контактные данные и данные автомобиля для организации перевозки и управления аккаунтом. Для доступа или исправления обратитесь в поддержку. Отправка заявки не подтверждает наличие транспорта или цену.",
  ],
  forgot: ["Forgot password?", "დაგავიწყდათ პაროლი?", "Забыли пароль?"],
  recovery: ["Password recovery", "პაროლის აღდგენა", "Восстановление пароля"],
  reset: [
    "Set new password",
    "ახალი პაროლის დაყენება",
    "Установить новый пароль",
  ],
  save: ["Save changes", "შენახვა", "Сохранить"],
  submit: ["Submit request", "მოთხოვნის გაგზავნა", "Отправить заявку"],
  success: ["Saved successfully", "წარმატებით შეინახა", "Успешно сохранено"],
  recoverySent: [
    "If an eligible account exists, recovery instructions will be emailed.",
    "თუ შესაბამისი ანგარიში არსებობს, ინსტრუქციას ელფოსტით მიიღებთ.",
    "Если подходящий аккаунт существует, инструкции придут на почту.",
  ],
  error: [
    "Unable to complete the request. Check the fields and try again.",
    "მოთხოვნა ვერ შესრულდა. შეამოწმეთ ველები და სცადეთ ხელახლა.",
    "Не удалось выполнить запрос. Проверьте поля и попробуйте снова.",
  ],
  customerName: ["Customer name", "კლიენტის სახელი", "Имя клиента"],
  customerPhone: ["Customer phone", "კლიენტის ტელეფონი", "Телефон клиента"],
  customerEmail: [
    "Customer email (optional)",
    "კლიენტის ელფოსტა (არასავალდებულო)",
    "Почта клиента (необязательно)",
  ],
  vehicle: [
    "Vehicle to transport",
    "გადასაზიდი ავტომობილი",
    "Перевозимый автомобиль",
  ],
  vin: [
    "VIN (optional, 17 characters)",
    "VIN (არასავალდებულო, 17 სიმბოლო)",
    "VIN (необязательно, 17 символов)",
  ],
  pickup: ["Pickup location", "ჩატვირთვის ადგილი", "Место погрузки"],
  destination: ["Destination", "დანიშნულება", "Место доставки"],
  transportationDate: [
    "Transportation date",
    "გადაზიდვის თარიღი",
    "Дата перевозки",
  ],
  customerNote: ["Customer note", "კლიენტის შენიშვნა", "Комментарий клиента"],
  internalNotes: ["Internal notes", "შიდა შენიშვნები", "Внутренние заметки"],
  reference: ["Reference", "ნომერი", "Номер"],
  status: ["Status", "სტატუსი", "Статус"],
  assignment: ["Driver assignment", "მძღოლის დანიშვნა", "Назначение водителя"],
  unassigned: ["Unassigned", "დაუნიშნავი", "Не назначен"],
  assigned: ["Assigned", "დანიშნული", "Назначен"],
  IN_PROGRESS: ["In progress", "მიმდინარე", "В работе"],
  COMPLETED: ["Completed", "შესრულებული", "Завершена"],
  CANCELLED: ["Cancelled", "შეწყვეტილი", "Отменена"],
  PENDING: ["Pending approval", "დამტკიცების მოლოდინში", "Ожидает одобрения"],
  APPROVED: ["Approved", "დამტკიცებული", "Одобрен"],
  REJECTED: ["Rejected", "უარყოფილი", "Отклонён"],
  SUSPENDED: ["Suspended", "შეჩერებული", "Приостановлен"],
  approval: ["Approval status", "დამტკიცების სტატუსი", "Статус одобрения"],
  approvalNote: [
    "Your profile must be approved before new bookings can be assigned.",
    "ახალი ჯავშნის დასანიშნად საჭიროა პროფილის დამტკიცება.",
    "Для назначения новых заявок требуется одобрение профиля.",
  ],
  new: ["Create booking", "ახალი ჯავშანი", "Создать заявку"],
  edit: ["Edit", "რედაქტირება", "Изменить"],
  details: ["Details", "დეტალები", "Подробнее"],
  reason: ["Reason / note", "მიზეზი / შენიშვნა", "Причина / примечание"],
  history: ["History", "ისტორია", "История"],
  archive: ["Archive", "არქივი", "Архив"],
  restore: ["Restore", "აღდგენა", "Восстановить"],
  archived: ["Archived", "დაარქივებული", "Архивные"],
  active: ["Active", "აქტიური", "Активные"],
  all: ["All", "ყველა", "Все"],
  q: ["Search", "ძიება", "Поиск"],
  from: ["From date", "თარიღიდან", "С даты"],
  to: ["To date", "თარიღამდე", "По дату"],
  filter: ["Apply filters", "გაფილტვრა", "Применить"],
  empty: ["No records found", "ჩანაწერები არ მოიძებნა", "Записей нет"],
  previous: ["Previous", "წინა", "Назад"],
  next: ["Next", "შემდეგი", "Далее"],
  confirm: ["Confirm change", "ცვლილების დადასტურება", "Подтвердить изменение"],
  confirmText: [
    "Review this action before continuing.",
    "გაგრძელებამდე გადაამოწმეთ მოქმედება.",
    "Проверьте действие перед продолжением.",
  ],
  cancel: ["Cancel", "გაუქმება", "Отмена"],
  type: ["Transaction type", "ტრანზაქციის ტიპი", "Тип операции"],
  paymentStatus: ["Payment status", "გადახდის სტატუსი", "Статус оплаты"],
  PAID: ["Paid", "გადახდილი", "Оплачено"],
  UNPAID: ["Unpaid", "გადასახდელი", "Не оплачено"],
  REVENUE: ["Revenue", "შემოსავალი", "Доход"],
  DRIVER_PAYMENT: ["Driver payment", "მძღოლის ანაზღაურება", "Оплата водителю"],
  TRANSPORT_EXPENSE: [
    "Transportation expense",
    "ტრანსპორტირების ხარჯი",
    "Расход на перевозку",
  ],
  ADDITIONAL_EXPENSE: [
    "Additional expense",
    "დამატებითი ხარჯი",
    "Дополнительный расход",
  ],
  amount: ["Amount (GEL)", "თანხა (GEL)", "Сумма (GEL)"],
  occurredAt: ["Transaction date", "ტრანზაქციის თარიღი", "Дата операции"],
  note: ["Note", "შენიშვნა", "Примечание"],
  revenue: ["Paid revenue", "მიღებული შემოსავალი", "Полученный доход"],
  expenses: ["Paid expenses", "გადახდილი ხარჯები", "Оплаченные расходы"],
  profit: ["Net profit", "წმინდა მოგება", "Чистая прибыль"],
  outstandingRevenue: [
    "Unpaid revenue",
    "მისაღები თანხა",
    "Неоплаченный доход",
  ],
  outstandingExpenses: [
    "Unpaid expenses",
    "გადასახდელი ხარჯი",
    "Неоплаченные расходы",
  ],
  addTransaction: [
    "Add transaction",
    "ტრანზაქციის დამატება",
    "Добавить операцию",
  ],
  month: ["Monthly", "თვიური", "По месяцам"],
  year: ["Yearly", "წლიური", "По годам"],
  group: ["Grouping", "დაჯგუფება", "Группировка"],
  period: ["Period", "პერიოდი", "Период"],
  performance: [
    "Completed bookings by driver",
    "დასრულებული ჯავშნები მძღოლის მიხედვით",
    "Завершённые заявки по водителям",
  ],
  permissions: [
    "Operational permissions",
    "ოპერაციული უფლებები",
    "Операционные разрешения",
  ],
  BOOKING_READ: ["View bookings", "ჯავშნების ნახვა", "Просмотр заявок"],
  BOOKING_WRITE: [
    "Create and edit bookings",
    "ჯავშნების შექმნა და რედაქტირება",
    "Создание и изменение заявок",
  ],
  BOOKING_ASSIGN: [
    "Assign drivers",
    "მძღოლების დანიშვნა",
    "Назначение водителей",
  ],
  BOOKING_STATUS: [
    "Change booking status",
    "ჯავშნის სტატუსის შეცვლა",
    "Изменение статуса заявок",
  ],
  DRIVER_READ: ["View drivers", "მძღოლების ნახვა", "Просмотр водителей"],
  DRIVER_WRITE: [
    "Edit drivers",
    "მძღოლების რედაქტირება",
    "Изменение водителей",
  ],
  DRIVER_REVIEW: [
    "Review driver applications",
    "მძღოლის განაცხადების განხილვა",
    "Рассмотрение водителей",
  ],
  isActive: ["Account enabled", "ანგარიში აქტიურია", "Аккаунт активен"],
  addEmployee: [
    "Create dispatcher",
    "დისპეტჩერის შექმნა",
    "Создать диспетчера",
  ],
  audit: ["Audit history", "მოქმედებების ჟურნალი", "Журнал действий"],
  sessions: ["Active sessions", "აქტიური სესიები", "Активные сеансы"],
  revoke: [
    "Sign out other sessions",
    "სხვა სესიების დასრულება",
    "Завершить другие сеансы",
  ],
  legacy: [
    "Additional services",
    "დამატებითი სერვისები",
    "Дополнительные услуги",
  ],
  simulated: [
    "External integrations are simulated until live services are connected.",
    "გარე ინტეგრაციები სიმულირებულია რეალური სერვისების ჩართვამდე.",
    "Внешние интеграции симулируются до подключения реальных сервисов.",
  ],
  hero: [
    "Vehicle transportation, managed with care.",
    "ავტომობილების გადაზიდვა სრული ყურადღებით.",
    "Перевозка автомобилей с заботой о деталях.",
  ],
  heroBody: [
    "Request a vehicle delivery. Our operations team will review your route and contact you.",
    "მოითხოვეთ ავტომობილის გადაზიდვა. ოპერაციების გუნდი განიხილავს მარშრუტს და დაგიკავშირდებათ.",
    "Оставьте заявку на перевозку. Наша команда рассмотрит маршрут и свяжется с вами.",
  ],
  service1: [
    "Vehicle transportation",
    "ავტომობილების გადაზიდვა",
    "Перевозка автомобилей",
  ],
  service2: [
    "Route coordination",
    "მარშრუტების კოორდინაცია",
    "Координация маршрутов",
  ],
  service3: ["Driver network", "მძღოლების ქსელი", "Сеть водителей"],
  support: [
    "Contact support",
    "მხარდაჭერასთან კავშირი",
    "Связаться с поддержкой",
  ],
} as const;
export function translator(locale: Locale) {
  const index = locale === "ka" ? 1 : locale === "ru" ? 2 : 0;
  return (key: string): string =>
    key in messages
      ? messages[key as keyof typeof messages][index]
      : (recordTranslation(key, locale) ??
        analyticsTranslation(key, locale) ??
        managementTranslation(key, locale) ??
        businessTranslation(key, locale) ??
        invoiceTranslation(key, locale) ??
        featureTranslation(key, locale) ??
        publicTranslation(locale, key));
}
