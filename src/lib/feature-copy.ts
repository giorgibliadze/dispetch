import type { Locale } from "./platform-i18n";

// Customer accounts, registered-customer management, location pricing, services and
// category icons. Order: en, ka, ru. Earlier copy files win when a key already exists.
const copy: Record<string, readonly [string, string, string]> = {
  // Customer accounts
  myAccount: ["My account", "ჩემი ანგარიში", "Мой аккаунт"],
  myOrders: ["My orders", "ჩემი შეკვეთები", "Мои заказы"],
  bookService: ["Book a service", "დაჯავშნე მომსახურება", "Заказать услугу"],
  accountSettings: [
    "Account settings",
    "ანგარიშის პარამეტრები",
    "Настройки аккаунта",
  ],
  customerAccount: [
    "Customer account",
    "მომხმარებლის ანგარიში",
    "Аккаунт клиента",
  ],
  customerLogin: [
    "Customer sign-in",
    "მომხმარებლის შესვლა",
    "Вход для клиентов",
  ],
  customerRegister: [
    "Create an account",
    "ანგარიშის შექმნა",
    "Создать аккаунт",
  ],
  createCustomerAccount: [
    "Create an account",
    "ანგარიშის შექმნა",
    "Создать аккаунт",
  ],
  haveAccountLogin: [
    "Already have an account? Sign in",
    "უკვე გაქვთ ანგარიში? შესვლა",
    "Уже есть аккаунт? Войти",
  ],
  privacyAccepted: [
    "I accept the privacy policy and terms",
    "ვეთანხმები კონფიდენციალურობის პოლიტიკას და წესებს",
    "Я принимаю политику конфиденциальности и условия",
  ],
  orderNumber: ["Order no.", "შეკვეთის №", "Заказ №"],
  orderDate: ["Booking date", "დაჯავშნის თარიღი", "Дата бронирования"],
  route: ["Route", "მარშრუტი", "Маршрут"],
  price: ["Price", "ფასი", "Цена"],
  statusHistory: ["Status history", "სტატუსის ისტორია", "История статусов"],
  noOrdersYet: [
    "You have no orders yet.",
    "ჯერ შეკვეთები არ გაქვთ.",
    "У вас пока нет заказов.",
  ],
  noMatchingOrders: [
    "No orders match these filters.",
    "ფილტრებს შესაბამისი შეკვეთა არ მოიძებნა.",
    "Нет заказов по этим фильтрам.",
  ],
  ordersReadOnlyNote: [
    "Orders can only be viewed here. To change or cancel an order, contact our dispatcher.",
    "შეკვეთების აქ მხოლოდ ნახვაა შესაძლებელი. ცვლილების ან გაუქმებისთვის დაუკავშირდით დისპეჩერს.",
    "Здесь заказы доступны только для просмотра. Для изменения или отмены свяжитесь с диспетчером.",
  ],
  dateFrom: ["From", "დან", "С"],
  dateTo: ["To", "მდე", "По"],
  dateRange: ["Date range", "თარიღების დიაპაზონი", "Диапазон дат"],
  from: ["From", "დან", "С"],
  to: ["To", "მდე", "По"],
  // Registered customers (management)
  registeredCustomers: [
    "Registered customers",
    "რეგისტრირებული მომხმარებლები",
    "Зарегистрированные клиенты",
  ],
  accountStatus: ["Account status", "ანგარიშის სტატუსი", "Статус аккаунта"],
  account_active: ["Active", "აქტიური", "Активен"],
  account_inactive: ["Deactivated", "დეაქტივირებული", "Деактивирован"],
  account_deleted: ["Deleted", "წაშლილი", "Удалён"],
  bookingActivity: [
    "Booking activity",
    "შეკვეთების აქტივობა",
    "Активность заказов",
  ],
  activity: ["Booking activity", "შეკვეთების აქტივობა", "Активность заказов"],
  withBookings: ["With orders", "შეკვეთებით", "С заказами"],
  withoutBookings: ["Without orders", "შეკვეთების გარეშე", "Без заказов"],
  recent: ["Ordered in the last 30 days", "ბოლო 30 დღეში", "Заказ за 30 дней"],
  registeredAt: ["Registered", "რეგისტრაციის თარიღი", "Дата регистрации"],
  registeredFrom: ["Registered from", "რეგისტრაცია დან", "Регистрация с"],
  registeredTo: ["Registered to", "რეგისტრაცია მდე", "Регистрация по"],
  totalBookings: ["Total orders", "შეკვეთები სულ", "Всего заказов"],
  lastBooking: ["Last order", "ბოლო შეკვეთა", "Последний заказ"],
  lastLogin: ["Last sign-in", "ბოლო შესვლა", "Последний вход"],
  contactColumn: ["Contact", "კონტაქტი", "Контакт"],
  exportFilteredXlsx: [
    "Export filtered (Excel)",
    "გაფილტრულის ექსპორტი (Excel)",
    "Экспорт по фильтру (Excel)",
  ],
  columns: ["Columns", "სვეტები", "Столбцы"],
  visibleColumns: ["Visible columns", "ხილული სვეტები", "Видимые столбцы"],
  deletedAccount: ["Deleted account", "წაშლილი ანგარიში", "Удалённый аккаунт"],
  deletedAt: ["Deleted", "წაშლის თარიღი", "Дата удаления"],
  editCustomer: [
    "Edit customer",
    "მომხმარებლის რედაქტირება",
    "Изменить клиента",
  ],
  activateAccount: [
    "Activate account",
    "ანგარიშის გააქტიურება",
    "Активировать аккаунт",
  ],
  deactivateAccount: [
    "Deactivate account",
    "ანგარიშის დეაქტივაცია",
    "Деактивировать аккаунт",
  ],
  activateAccountNotice: [
    "The customer will be able to sign in again.",
    "მომხმარებელი კვლავ შეძლებს ანგარიშზე შესვლას.",
    "Клиент снова сможет входить в аккаунт.",
  ],
  deactivateAccountNotice: [
    "The customer is signed out everywhere and cannot sign in until reactivated. Orders are not affected.",
    "მომხმარებელი ყველა მოწყობილობიდან გამოვა და ვერ შევა ხელახალ გააქტიურებამდე. შეკვეთები არ იცვლება.",
    "Клиент выйдет на всех устройствах и не сможет войти до повторной активации. Заказы не затрагиваются.",
  ],
  deleteAccount: ["Delete account", "ანგარიშის წაშლა", "Удалить аккаунт"],
  deleteAccountNotice: [
    "The account is closed and its name, email and phone are anonymized. Orders, invoices and financial records stay unchanged. This cannot be undone.",
    "ანგარიში დაიხურება, სახელი, ელფოსტა და ტელეფონი ანონიმიზდება. შეკვეთები, ინვოისები და ფინანსური ჩანაწერები უცვლელი რჩება. მოქმედება შეუქცევადია.",
    "Аккаунт будет закрыт, имя, email и телефон обезличены. Заказы, счета и финансовые записи не изменятся. Действие необратимо.",
  ],
  accountHistory: ["Account history", "ანგარიშის ისტორია", "История аккаунта"],
  noRegisteredCustomers: [
    "No customers have registered yet.",
    "ჯერ არცერთი მომხმარებელი არ დარეგისტრირებულა.",
    "Пока нет зарегистрированных клиентов.",
  ],
  noMatchingRecords: [
    "No records match these filters.",
    "ფილტრებს შესაბამისი ჩანაწერი არ მოიძებნა.",
    "Нет записей по этим фильтрам.",
  ],
  CUSTOMER_ACCOUNT_READ: [
    "View registered customers",
    "რეგისტრირებული მომხმარებლების ნახვა",
    "Просмотр зарегистрированных клиентов",
  ],
  CUSTOMER_ACCOUNT_WRITE: [
    "Manage registered customers",
    "რეგისტრირებული მომხმარებლების მართვა",
    "Управление зарегистрированными клиентами",
  ],
  CUSTOMER_REGISTERED: [
    "Customer registered",
    "მომხმარებელი დარეგისტრირდა",
    "Клиент зарегистрирован",
  ],
  CUSTOMER_ACCOUNT_UPDATED: [
    "Customer account edited",
    "ანგარიში შეიცვალა",
    "Аккаунт изменён",
  ],
  CUSTOMER_ACCOUNT_ACTIVATED: [
    "Account activated",
    "ანგარიში გააქტიურდა",
    "Аккаунт активирован",
  ],
  CUSTOMER_ACCOUNT_DEACTIVATED: [
    "Account deactivated",
    "ანგარიში დეაქტივირდა",
    "Аккаунт деактивирован",
  ],
  CUSTOMER_ACCOUNT_DELETED: [
    "Account deleted (anonymized)",
    "ანგარიში წაიშალა (ანონიმიზებული)",
    "Аккаунт удалён (обезличен)",
  ],
  ACCOUNT_DELETED: [
    "This account was deleted",
    "ანგარიში წაშლილია",
    "Аккаунт удалён",
  ],
  ACCOUNT_EXISTS: [
    "An account with this email or phone already exists",
    "ამ ელფოსტით ან ტელეფონით ანგარიში უკვე არსებობს",
    "Аккаунт с таким email или телефоном уже существует",
  ],
  EXPORT_TOO_LARGE: [
    "Too many rows to export",
    "ექსპორტისთვის ძალიან ბევრი ჩანაწერია",
    "Слишком много строк для экспорта",
  ],
  // Locations and fuel delivery
  locationId: ["City / location", "ქალაქი / ლოკაცია", "Город / локация"],
  zone: ["Service type", "მომსახურების ტიპი", "Тип услуги"],
  serviceAreaChoice: [
    "Where do you need the service?",
    "სად გჭირდებათ მომსახურება?",
    "Где нужна услуга?",
  ],
  CITY: ["In the city", "ქალაქში", "В городе"],
  OUTSIDE_CITY: ["Outside the city", "ქალაქგარეთ", "За городом"],
  allZones: [
    "In and outside the city",
    "ქალაქში და ქალაქგარეთ",
    "В городе и за городом",
  ],
  fuelInCity: [
    "Fuel delivery in the city",
    "საწვავის მიწოდება ქალაქში",
    "Доставка топлива в городе",
  ],
  fuelOutsideCity: [
    "Fuel delivery outside the city",
    "საწვავის მიწოდება ქალაქგარეთ",
    "Доставка топлива за город",
  ],
  serviceLocations: [
    "Cities and locations",
    "ქალაქები და ლოკაციები",
    "Города и локации",
  ],
  serviceLocationsNotice: [
    "Locations offered for location-priced services such as fuel delivery. Only active locations can be selected in bookings.",
    "ლოკაციები, რომლებზეც ფასი ლოკაციის მიხედვით განისაზღვრება (მაგ. საწვავის მიწოდება). ჯავშანში მხოლოდ აქტიური ლოკაციების არჩევაა შესაძლებელი.",
    "Локации для услуг с ценой по местоположению (например, доставка топлива). При бронировании можно выбрать только активные локации.",
  ],
  addLocation: ["Add location", "ლოკაციის დამატება", "Добавить локацию"],
  mapCityId: ["City on the map", "ქალაქი რუკაზე", "Город на карте"],
  notOnMap: ["Not on the map", "რუკაზე არ არის", "Нет на карте"],
  locationActive: [
    "Coverage confirmed (active)",
    "მომსახურება დადასტურებულია (აქტიური)",
    "Покрытие подтверждено (активна)",
  ],
  coverageConfirmed: ["Coverage confirmed", "დადასტურებული", "Подтверждено"],
  activePrices: ["Active prices", "აქტიური ფასები", "Активные цены"],
  LOCATION_REQUIRED: [
    "Choose a city and service type",
    "აირჩიეთ ქალაქი და მომსახურების ტიპი",
    "Выберите город и тип услуги",
  ],
  ZONE_REQUIRED: [
    "Choose in the city or outside the city",
    "აირჩიეთ ქალაქში თუ ქალაქგარეთ",
    "Выберите: в городе или за городом",
  ],
  INVALID_LOCATION: [
    "This location is not available",
    "ეს ლოკაცია მიუწვდომელია",
    "Локация недоступна",
  ],
  SERVICE_LOCATION_CREATED: [
    "Location added",
    "ლოკაცია დაემატა",
    "Локация добавлена",
  ],
  SERVICE_LOCATION_UPDATED: [
    "Location updated",
    "ლოკაცია შეიცვალა",
    "Локация изменена",
  ],
  ServiceLocation: ["Location", "ლოკაცია", "Локация"],
  // Services
  addService: ["Add service", "სერვისის დამატება", "Добавить услугу"],
  pricing: ["Pricing", "ფასები", "Цены"],
  locationPricing: [
    "Price depends on city and service type",
    "ფასი ქალაქისა და მომსახურების ტიპის მიხედვით",
    "Цена зависит от города и типа услуги",
  ],
  locationPricingOn: [
    "Prices by location",
    "ფასები ლოკაციით",
    "Цены по локациям",
  ],
  SERVICE_CREATED: ["Service created", "სერვისი შეიქმნა", "Услуга создана"],
  SERVICE_EXISTS: [
    "A service with this name already exists",
    "ამ სახელით სერვისი უკვე არსებობს",
    "Услуга с таким названием уже существует",
  ],
  chooseCategory: [
    "Choose a category",
    "აირჩიეთ კატეგორია",
    "Выберите категорию",
  ],
  contactDispatcher: [
    "Contact the dispatcher",
    "დაუკავშირდით დისპეჩერს",
    "Связаться с диспетчером",
  ],
  // Category icons
  categoryIcon: ["Category icon", "კატეგორიის აიკონი", "Иконка категории"],
  currentIcon: ["Current", "მიმდინარე", "Текущая"],
  uploadIcon: ["Upload icon", "აიკონის ატვირთვა", "Загрузить иконку"],
  replaceIcon: ["Replace icon", "აიკონის შეცვლა", "Заменить иконку"],
  removeIcon: ["Remove icon", "აიკონის წაშლა", "Удалить иконку"],
  iconRules: [
    "SVG, PNG or WebP, up to 512 KB. Square icons on a transparent background look best.",
    "SVG, PNG ან WebP, მაქს. 512 KB. საუკეთესოა კვადრატული აიკონი გამჭვირვალე ფონზე.",
    "SVG, PNG или WebP, до 512 КБ. Лучше всего квадратные иконки на прозрачном фоне.",
  ],
  confirmIconRemoval: [
    "Remove this icon? The default icon will be shown instead.",
    "წაიშალოს აიკონი? მის ნაცვლად ნაგულისხმევი აიკონი გამოჩნდება.",
    "Удалить иконку? Вместо неё будет показана стандартная.",
  ],
  iconRemoved: ["Icon removed", "აიკონი წაიშალა", "Иконка удалена"],
  iconSavedMonochrome: [
    "Icon saved. It is single-colour, so the chosen brand colour is applied.",
    "აიკონი შეინახა. ის ერთფეროვანია, ამიტომ არჩეული ფერი გამოიყენება.",
    "Иконка сохранена. Она одноцветная, поэтому применяется выбранный цвет.",
  ],
  iconSavedOriginal: [
    "Icon saved. It has several colours, so its original colours are kept.",
    "აიკონი შეინახა. ის მრავალფეროვანია, ამიტომ ორიგინალური ფერები შენარჩუნდება.",
    "Иконка сохранена. Она многоцветная, поэтому исходные цвета сохраняются.",
  ],
  iconColor: ["Icon colour", "აიკონის ფერი", "Цвет иконки"],
  iconOriginalColors: [
    "Original colours",
    "ორიგინალური ფერები",
    "Исходные цвета",
  ],
  iconColor_orange: [
    "Brand orange",
    "ბრენდის ნარინჯისფერი",
    "Фирменный оранжевый",
  ],
  iconColor_ember: ["Deep orange", "მუქი ნარინჯისფერი", "Тёмно-оранжевый"],
  iconColor_navy: ["Navy", "მუქი ლურჯი", "Тёмно-синий"],
  iconColor_steel: ["Steel grey", "ფოლადისფერი", "Стальной"],
  iconColor_white: ["White on navy", "თეთრი მუქ ლურჯზე", "Белый на синем"],
  CATEGORY_ICON_UPDATED: [
    "Category icon updated",
    "კატეგორიის აიკონი შეიცვალა",
    "Иконка категории обновлена",
  ],
  CATEGORY_ICON_REMOVED: [
    "Category icon removed",
    "კატეგორიის აიკონი წაიშალა",
    "Иконка категории удалена",
  ],
  INVALID_ICON: [
    "The icon could not be read",
    "აიკონის წაკითხვა ვერ მოხერხდა",
    "Не удалось прочитать иконку",
  ],
  INVALID_ICON_TYPE: [
    "Use an SVG, PNG or WebP file",
    "გამოიყენეთ SVG, PNG ან WebP ფაილი",
    "Используйте файл SVG, PNG или WebP",
  ],
  INVALID_ICON_SIZE: [
    "The icon must be 512 KB or smaller",
    "აიკონი არ უნდა აღემატებოდეს 512 KB-ს",
    "Размер иконки — не более 512 КБ",
  ],
  UNSAFE_SVG: [
    "This SVG contains scripts, styles, links or other content that is not allowed",
    "SVG შეიცავს სკრიპტს, სტილს, ბმულს ან სხვა დაუშვებელ შიგთავსს",
    "SVG содержит скрипты, стили, ссылки или другое недопустимое содержимое",
  ],
  // Google reviews
  bookingContactSection: [
    "Contact details",
    "საკონტაქტო ინფორმაცია",
    "Контактные данные",
  ],
  bookingIdentitySection: [
    "Identity",
    "პირადობის დადასტურება",
    "Удостоверение личности",
  ],
  bookingVehicleSection: ["Vehicle", "ავტომობილი", "Автомобиль"],
  bookingServiceSection: [
    "Service details",
    "მომსახურების დეტალები",
    "Детали услуги",
  ],
  bookingExtraSection: [
    "Additional information",
    "დამატებითი ინფორმაცია",
    "Дополнительная информация",
  ],
  googleReviews: ["Google reviews", "Google შეფასებები", "Отзывы Google"],
  allReviews: ["See all reviews", "ყველა შეფასების ნახვა", "Все отзывы"],
  leaveReview: ["Leave us a review", "დაგვიტოვეთ შეფასება", "Оставьте отзыв"],
  reviewsCount: ["reviews", "შეფასება", "отзывов"],
  reviewsHeading: [
    "What our customers say",
    "რას ამბობენ ჩვენი მომხმარებლები",
    "Что говорят клиенты",
  ],
  ratingOutOf: ["out of 5", "5-დან", "из 5"],
  translatedByGoogle: [
    "Translated by Google",
    "თარგმნილია Google-ის მიერ",
    "Переведено Google",
  ],
};

export function featureTranslation(key: string, locale: Locale) {
  return copy[key]?.[locale === "en" ? 0 : locale === "ka" ? 1 : 2];
}
