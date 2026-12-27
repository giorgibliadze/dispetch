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
  registeredCustomersIntro: [
    "Self-registered customer accounts: status, activity and safe account management.",
    "თვითრეგისტრირებული მომხმარებლების ანგარიშები: სტატუსი, აქტივობა და უსაფრთხო მართვა.",
    "Аккаунты самостоятельно зарегистрированных клиентов: статус, активность и управление.",
  ],
  registeredCustomerRecordIntro: [
    "Account details, bookings and the history of administrative changes.",
    "ანგარიშის მონაცემები, შეკვეთები და ადმინისტრაციული ცვლილებების ისტორია.",
    "Данные аккаунта, заказы и история административных изменений.",
  ],
  accountOrdersIntro: [
    "Your bookings and their current status, newest first.",
    "თქვენი შეკვეთები და მათი მიმდინარე სტატუსი.",
    "Ваши заказы и их текущий статус.",
  ],
  accountOrderIntro: [
    "Order details as recorded by our dispatch team. Contact us to change anything.",
    "შეკვეთის დეტალები. ცვლილებისთვის დაუკავშირდით დისპეჩერს.",
    "Детали заказа. Для изменений свяжитесь с диспетчером.",
  ],
  accountSettingsIntro: [
    "Change your password and sign out of other devices.",
    "შეცვალეთ პაროლი და გამოდით სხვა მოწყობილობებიდან.",
    "Смените пароль и выйдите на других устройствах.",
  ],
  customerLoginIntro: [
    "Sign in to follow your orders and book faster.",
    "შედით ანგარიშზე შეკვეთების სანახავად და სწრაფი დაჯავშნისთვის.",
    "Войдите, чтобы отслеживать заказы и бронировать быстрее.",
  ],
  customerRegisterIntro: [
    "Create a customer account to see all your orders in one place.",
    "შექმენით ანგარიში და ნახეთ ყველა შეკვეთა ერთ სივრცეში.",
    "Создайте аккаунт, чтобы видеть все заказы в одном месте.",
  ],
  customerRecoveryIntro: [
    "Enter your email and we will send a link to reset your password.",
    "მიუთითეთ ელფოსტა და გამოგიგზავნით პაროლის აღდგენის ბმულს.",
    "Укажите email, и мы отправим ссылку для сброса пароля.",
  ],
  customerResetIntro: [
    "Choose a new password for your customer account.",
    "შეარჩიეთ ახალი პაროლი თქვენი ანგარიშისთვის.",
    "Выберите новый пароль для аккаунта.",
  ],
  coverageTitle: [
    "Service across Georgia",
    "მომსახურება საქართველოს მასშტაბით",
    "Обслуживание по всей Грузии",
  ],
  coverageBody: [
    "Towing, fuel delivery and roadside help. Highlighted cities have confirmed coverage.",
    "ევაკუაცია, საწვავის მიწოდება და გზაზე დახმარება. მონიშნულ ქალაქებში მომსახურება დადასტურებულია.",
    "Эвакуация, доставка топлива и помощь на дороге. В отмеченных городах обслуживание подтверждено.",
  ],
  coverageCta: ["Our services", "ჩვენი სერვისები", "Наши услуги"],
  coverageServed: [
    "Confirmed coverage",
    "დადასტურებული დაფარვა",
    "Подтверждённое покрытие",
  ],
  coverageOther: ["Other cities", "სხვა ქალაქები", "Другие города"],
  towTitle: [
    "Reliable towing service",
    "საიმედო საევაკუაციო მომსახურება",
    "Надёжная эвакуация",
  ],
  towBody: [
    "Tow trucks and flatbeds for cars that cannot drive, loaded and secured by experienced drivers.",
    "ევაკუატორები და პლატფორმები გაუმართავი ავტომობილებისთვის — გამოცდილი მძღოლები უსაფრთხოდ ტვირთავენ და ამაგრებენ.",
    "Эвакуаторы и платформы для неисправных авто — опытные водители бережно грузят и закрепляют машину.",
  ],
  towCta: ["Call a tow truck", "ევაკუატორის გამოძახება", "Вызвать эвакуатор"],
  towAlt: [
    "A tow operator loading a pickup truck onto a flatbed tow truck",
    "ევაკუატორის ოპერატორი პიკაპს პლატფორმაზე ტვირთავს",
    "Оператор эвакуатора грузит пикап на платформу",
  ],
  assistTitle: [
    "Help when you need it",
    "დახმარება მაშინ, როცა გჭირდება",
    "Помощь, когда она нужна",
  ],
  assistBody: [
    "A flat battery, a puncture or an empty tank: request roadside help or fuel delivery.",
    "დამჯდარი აკუმულატორი, დაზიანებული საბურავი თუ დამთავრებული საწვავი — მოითხოვეთ გზაზე დახმარება ან საწვავის მიწოდება.",
    "Сел аккумулятор, пробито колесо или закончилось топливо — вызовите помощь на дороге или доставку топлива.",
  ],
  assistCta: ["Request help", "დახმარების მოთხოვნა", "Запросить помощь"],
  assistAlt: [
    "A driver calling for help beside a broken-down car on a country road",
    "მძღოლი გაფუჭებულ ავტომობილთან გზის პირას დახმარებას იძახებს",
    "Водитель вызывает помощь у сломавшегося автомобиля на загородной дороге",
  ],
  bookService: ["Book a service", "დაჯავშნე მომსახურება", "Заказать услугу"],
} as const;

export function heroCopy(language: Locale) {
  const index = language === "en" ? 0 : language === "ka" ? 1 : 2;
  return (key: keyof typeof copy): string => copy[key][index];
}
export type HeroCopyKey = keyof typeof copy;
