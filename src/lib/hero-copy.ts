import type { Locale } from "./platform-i18n";

// Copy scoped to page hero banners and the homepage slider. Order: en, ka, ru.
const copy = {
  sliderLabel: ["Highlights", "მთავარი შეთავაზებები", "Главное"],
  slide: ["Slide", "სლაიდი", "Слайд"],
  previous: ["Previous slide", "წინა სლაიდი", "Предыдущий слайд"],
  next: ["Next slide", "შემდეგი სლაიდი", "Следующий слайд"],
  pause: [
    "Pause autoplay",
    "ავტომატური გადახვევის შეჩერება",
    "Остановить автопрокрутку",
  ],
  play: [
    "Resume autoplay",
    "ავტომატური გადახვევის გაგრძელება",
    "Возобновить автопрокрутку",
  ],
  slides: ["Slides", "სლაიდები", "Слайды"],
  mapTitle: [
    "Map of Georgia with major cities",
    "საქართველოს რუკა ძირითადი ქალაქებით",
    "Карта Грузии с крупными городами",
  ],
  photoCredit: ["Photos", "ფოტოები", "Фото"],
  nationwideTitle: [
    "Anywhere in Georgia",
    "საქართველოს ნებისმიერი მიმართულებით",
    "В любую точку Грузии",
  ],
  nationwideBody: [
    "Plan your trip with ease and enjoy comfortable transportation services.",
    "დაგეგმეთ მგზავრობა მარტივად და ისარგებლეთ კომფორტული სატრანსპორტო მომსახურებით.",
    "Легко планируйте поездку и пользуйтесь комфортными транспортными услугами.",
  ],
  nationwideCta: ["Book a trip", "დაჯავშნე მგზავრობა", "Забронировать поездку"],
  comfortTitle: [
    "Comfort on every trip",
    "კომფორტი ყოველ მგზავრობაზე",
    "Комфорт в каждой поездке",
  ],
  comfortBody: [
    "Travel comfortably with services tailored to your needs.",
    "იმგზავრეთ კომფორტულად და ისარგებლეთ თქვენს საჭიროებებზე მორგებული მომსახურებით.",
    "Путешествуйте с комфортом и пользуйтесь услугами, подобранными под ваши потребности.",
  ],
  comfortCta: ["View services", "სერვისების ნახვა", "Посмотреть услуги"],
  comfortAlt: [
    "A car on a mountain road below Mount Kazbek, Georgia",
    "ავტომობილი მთის გზაზე, მყინვარწვერის ძირას",
    "Автомобиль на горной дороге у подножия Казбека, Грузия",
  ],
  transferTitle: [
    "Reliable service, any time",
    "საიმედო მომსახურება ნებისმიერ დროს",
    "Надёжный сервис в любое время",
  ],
  transferBody: [
    "Easily plan your transfer and trip to the destination you need.",
    "მარტივად დაგეგმეთ თქვენი ტრანსფერი და მგზავრობა სასურველი მიმართულებით.",
    "Легко планируйте трансфер и поездку в нужном направлении.",
  ],
  transferCta: [
    "Book a transfer",
    "დაჯავშნე ტრანსფერი",
    "Забронировать трансфер",
  ],
  transferAlt: [
    "A professional driver loading a passenger's suitcase into a sedan",
    "პროფესიონალი მძღოლი მგზავრის ჩემოდანს ავტომობილში ათავსებს",
    "Профессиональный водитель загружает чемодан пассажира в седан",
  ],
  bookingIntro: [
    "Choose a service, add the details and send your request.",
    "აირჩიეთ მომსახურება, მიუთითეთ დეტალები და გაგზავნეთ მოთხოვნა.",
    "Выберите услугу, укажите детали и отправьте заявку.",
  ],
  driversIntro: [
    "Browse public driver profiles and find the right match for your vehicle.",
    "გაეცანით მძღოლების საჯარო პროფილებს და აირჩიეთ თქვენთვის შესაფერისი.",
    "Просмотрите публичные профили водителей и выберите подходящего.",
  ],
  termsIntro: [
    "Please read the terms of using the platform.",
    "გაეცანით პლატფორმის გამოყენების პირობებს.",
    "Ознакомьтесь с условиями использования платформы.",
  ],
  loginIntro: [
    "Sign in with your email and password.",
    "შედით ანგარიშში ელფოსტითა და პაროლით.",
    "Войдите с помощью электронной почты и пароля.",
  ],
  registerIntro: [
    "Create a driver account, then complete your profile.",
    "შექმენით მძღოლის ანგარიში და შემდეგ შეავსეთ პროფილი.",
    "Создайте аккаунт водителя, а затем заполните профиль.",
  ],
  recoveryIntro: [
    "Enter your email to receive a password reset link.",
    "მიუთითეთ ელფოსტა პაროლის აღდგენის ბმულის მისაღებად.",
    "Укажите электронную почту, чтобы получить ссылку для сброса пароля.",
  ],
  resetIntro: [
    "Choose a new password for your account.",
    "შეიყვანეთ ანგარიშის ახალი პაროლი.",
    "Введите новый пароль для аккаунта.",
  ],
  breadcrumb: ["Breadcrumb", "ნავიგაციის ბილიკი", "Навигационная цепочка"],
  // Workspace (management and driver) section descriptions.
  dashboardIntro: [
    "Key booking, revenue and driver figures in one place.",
    "ჯავშნების, შემოსავლებისა და მძღოლების ძირითადი მაჩვენებლები ერთ სივრცეში.",
    "Ключевые показатели по заявкам, доходам и водителям в одном месте.",
  ],
  bookingsIntro: [
    "Track bookings, their statuses and driver assignments.",
    "მართეთ ჯავშნები, მათი სტატუსები და მძღოლების დანიშვნა.",
    "Управляйте заявками, их статусами и назначением водителей.",
  ],
  bookingNewIntro: [
    "Create a booking on behalf of a customer.",
    "შექმენით ახალი ჯავშანი მომხმარებლის სახელით.",
    "Создайте заявку от имени клиента.",
  ],
  bookingRecordIntro: [
    "Booking details, status and history.",
    "ჯავშნის დეტალები, სტატუსი და ისტორია.",
    "Детали заявки, статус и история.",
  ],
  contactMessagesIntro: [
    "Messages sent through the contact form and their handling.",
    "საკონტაქტო ფორმით მიღებული შეტყობინებები და მათი დამუშავება.",
    "Сообщения из контактной формы и их обработка.",
  ],
  driversIntro2: [
    "Driver profiles, approvals and availability.",
    "მძღოლების პროფილები, დამტკიცება და ხელმისაწვდომობა.",
    "Профили водителей, одобрение и доступность.",
  ],
  driverRecordIntro: [
    "The driver's profile and related records.",
    "მძღოლის პროფილი და მასთან დაკავშირებული ჩანაწერები.",
    "Профиль водителя и связанные записи.",
  ],
  customersIntro: [
    "Customer records and their booking history.",
    "მომხმარებლების ჩანაწერები და ჯავშნების ისტორია.",
    "Записи клиентов и история их заявок.",
  ],
  customerRecordIntro: [
    "Customer details and bookings.",
    "მომხმარებლის მონაცემები და ჯავშნები.",
    "Данные клиента и его заявки.",
  ],
  pricesIntro: [
    "Fixed prices by service and vehicle category.",
    "ფიქსირებული ფასები სერვისებისა და ავტომობილის კატეგორიების მიხედვით.",
    "Фиксированные цены по услугам и категориям автомобилей.",
  ],
  servicesIntro: [
    "The service catalogue, availability and duration.",
    "მომსახურებების კატალოგი, სტატუსი და ხანგრძლივობა.",
    "Каталог услуг, их статус и продолжительность.",
  ],
  financeIntro: [
    "Completed bookings, commission and driver settlements.",
    "დასრულებული ჯავშნები, საკომისიო და მძღოლებთან ანგარიშსწორება.",
    "Завершённые заявки, комиссия и расчёты с водителями.",
  ],
  employeesIntro: [
    "Staff accounts, roles and access permissions.",
    "თანამშრომლების ანგარიშები, როლები და წვდომის უფლებები.",
    "Аккаунты сотрудников, роли и права доступа.",
  ],
  vehicleCategoriesIntro: [
    "Vehicle categories, prices and display order.",
    "ავტომობილების კატეგორიები, ფასები და ჩვენების რიგი.",
    "Категории автомобилей, цены и порядок отображения.",
  ],
  settingsIntro: [
    "Account and platform settings.",
    "ანგარიშისა და პლატფორმის პარამეტრები.",
    "Настройки аккаунта и платформы.",
  ],
  auditIntro: [
    "A log of actions performed in the system.",
    "სისტემაში შესრულებული მოქმედებების ჟურნალი.",
    "Журнал действий, выполненных в системе.",
  ],
  driverDashboardIntro: [
    "Your bookings and activity at a glance.",
    "თქვენი ჯავშნები და აქტივობა ერთი შეხედვით.",
    "Ваши заявки и активность с первого взгляда.",
  ],
  driverBookingsIntro: [
    "Bookings assigned to you and their statuses.",
    "თქვენზე დანიშნული ჯავშნები და მათი სტატუსები.",
    "Назначенные вам заявки и их статусы.",
  ],
  driverProfileIntro: [
    "Manage your profile, documents, schedule and public profile.",
    "მართეთ პროფილი, დოკუმენტები, განრიგი და საჯარო პროფილი.",
    "Управляйте профилем, документами, графиком и публичным профилем.",
  ],
  driverSettingsIntro: [
    "Account security and preferences.",
    "ანგარიშის უსაფრთხოება და პარამეტრები.",
    "Безопасность аккаунта и настройки.",
  ],
  driverPublicTitle: [
    "Driver public profile",
    "მძღოლის საჯარო პროფილი",
    "Публичный профиль водителя",
  ],
  driverPublicIntro: [
    "Public information and photos shared by the driver.",
    "მძღოლის მიერ გაზიარებული საჯარო ინფორმაცია და ფოტოები.",
    "Публичная информация и фотографии водителя.",
  ],
  forbiddenIntro: [
    "Your account does not have access to this page.",
    "თქვენს ანგარიშს ამ გვერდზე წვდომა არ აქვს.",
    "У вашего аккаунта нет доступа к этой странице.",
  ],
} as const;

export function heroCopy(language: Locale) {
  const index = language === "en" ? 0 : language === "ka" ? 1 : 2;
  return (key: keyof typeof copy): string => copy[key][index];
}
export type HeroCopyKey = keyof typeof copy;
