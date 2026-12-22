import type { Locale } from "./platform-i18n";

// Copy scoped to About and Contact. Existing application translations are untouched.
const copy = {
  illustrationLabel: [
    "Illustrative photograph",
    "საილუსტრაციო ფოტო",
    "Иллюстративная фотография",
  ],
  aboutTitle: [
    "About us | GATDISPECH.GE",
    "ჩვენს შესახებ | GATDISPECH.GE",
    "О нас | GATDISPECH.GE",
  ],
  aboutDescription: [
    "Vehicle transportation with clear requests, reviewed driver profiles and dispatcher coordination. Learn how GATDISPECH.GE connects every step.",
    "ავტომობილების გადაზიდვა მკაფიო მოთხოვნით, განხილული მძღოლის პროფილებითა და დისპეტჩერის კოორდინაციით. გაიგეთ, როგორ მუშაობს GATDISPECH.GE.",
    "Перевозка автомобилей: понятные заявки, рассмотренные профили водителей и координация диспетчера. Узнайте, как работает GATDISPECH.GE.",
  ],
  contactTitle: [
    "Contact us | GATDISPECH.GE",
    "დაგვიკავშირდით | GATDISPECH.GE",
    "Связаться с нами | GATDISPECH.GE",
  ],
  contactDescription: [
    "Contact GATDISPECH.GE about vehicle transportation, an existing request or driver registration. Call 555004131 or send the team a message.",
    "დაუკავშირდით GATDISPECH.GE-ს ავტომობილის გადაზიდვის, არსებული მოთხოვნისა თუ მძღოლად რეგისტრაციის შესახებ. დარეკეთ 555004131-ზე ან მოგვწერეთ.",
    "Свяжитесь с GATDISPECH.GE по вопросам перевозки, существующей заявки или регистрации водителя. Позвоните 555004131 или отправьте сообщение.",
  ],
  transportLabel: [
    "Vehicle transportation, thoughtfully coordinated",
    "ავტოგადაზიდვები გააზრებული კოორდინაციით",
    "Продуманная координация автоперевозок",
  ],
  heroTitle: [
    "A clear route. A carefully coordinated journey.",
    "მკაფიო მარშრუტი. გააზრებულად დაგეგმილი გადაზიდვა.",
    "Понятный маршрут. Продуманная перевозка.",
  ],
  heroBody: [
    "From the first request to the final handover, vehicle transportation starts with the right information. GATDISPECH.GE brings customers, drivers and dispatchers together around one organized process.",
    "პირველი მოთხოვნიდან ავტომობილის ჩაბარებამდე, გადაზიდვა ზუსტი ინფორმაციით იწყება. GATDISPECH.GE მომხმარებლებს, მძღოლებსა და დისპეტჩერებს ერთ ორგანიზებულ პროცესში აერთიანებს.",
    "От первой заявки до передачи автомобиля перевозка начинается с точной информации. GATDISPECH.GE объединяет клиентов, водителей и диспетчеров в одном организованном процессе.",
  ],
  exploreProcess: ["How it works", "როგორ ვმუშაობთ", "Как это работает"],
  requestNote: [
    "Submit a request without creating an account. Confirmation follows management review.",
    "გაგზავნეთ მოთხოვნა რეგისტრაციის გარეშე. დადასტურება მოხდება გუნდის მიერ განხილვის შემდეგ.",
    "Отправьте заявку без регистрации. Подтверждение следует после рассмотрения командой.",
  ],
  whoLabel: ["Who we are", "ვინ ვართ ჩვენ", "Кто мы"],
  whoTitle: [
    "People and information, connected for your vehicle.",
    "ადამიანები და ინფორმაცია — თქვენი ავტომობილისთვის.",
    "Люди и информация — для вашего автомобиля.",
  ],
  whoBody: [
    "GATDISPECH.GE is an automotive transportation platform built around coordination. Customers describe their vehicle and route, drivers manage their profiles and supported categories, and dispatchers review requests before confirming an assignment.",
    "GATDISPECH.GE ავტომობილების გადაზიდვის საკოორდინაციო პლატფორმაა. მომხმარებელი აღწერს ავტომობილსა და მარშრუტს, მძღოლი მართავს საკუთარ პროფილსა და მომსახურების კატეგორიებს, დისპეტჩერი კი მოთხოვნას განიხილავს და მძღოლის დანიშვნას ადასტურებს.",
    "GATDISPECH.GE — платформа координации автомобильных перевозок. Клиент описывает автомобиль и маршрут, водитель указывает данные профиля и категории, а диспетчер рассматривает заявку и подтверждает назначение.",
  ],
  whoBodyMore: [
    "A useful conversation starts with the details: where the vehicle is, whether it runs, when it needs to move and what the pickup location requires. Bringing these details together helps the team clarify arrangements and keep the customer informed.",
    "სწორი შეთანხმება დეტალებით იწყება: სად დგას ავტომობილი, გადაადგილდება თუ არა დამოუკიდებლად, როდის არის საჭირო გადაზიდვა და როგორია ჩატვირთვის ადგილი. ამ ინფორმაციის ერთ სივრცეში თავმოყრა გუნდს პირობების დაზუსტებასა და მომხმარებლის ინფორმირებაში ეხმარება.",
    "Хорошая координация начинается с деталей: где находится автомобиль, на ходу ли он, когда требуется перевозка и каковы условия погрузки. Собранная информация помогает согласовать условия и держать клиента в курсе.",
  ],
  peopleFirst: [
    "Your request stays at the center of the conversation.",
    "კომუნიკაციის ცენტრში თქვენი მოთხოვნაა.",
    "В центре общения — ваша заявка.",
  ],
  missionTitle: ["Our mission", "ჩვენი მისია", "Наша миссия"],
  missionBody: [
    "Make vehicle transportation easier to arrange through complete requests, suitable driver selection and clear communication before pickup. Less uncertainty about the next step; more attention to the vehicle and the route.",
    "გავამარტივოთ ავტომობილის გადაზიდვის დაგეგმვა სრულყოფილი მოთხოვნით, შესაბამისი მძღოლის შერჩევითა და ჩატვირთვამდე მკაფიო კომუნიკაციით. ნაკლები გაურკვევლობა შემდეგ ნაბიჯზე და მეტი ყურადღება ავტომობილსა და მარშრუტზე.",
    "Упростить организацию перевозки с помощью полной заявки, подбора подходящего водителя и ясного общения до погрузки. Меньше неопределённости о следующем шаге, больше внимания автомобилю и маршруту.",
  ],
  visionTitle: ["Our vision", "ჩვენი ხედვა", "Наше видение"],
  visionBody: [
    "A transportation process in which customers understand what they are requesting, drivers receive useful information and dispatchers can coordinate responsibly. We aim for a service that remains understandable at every stage.",
    "გადაზიდვის პროცესი, სადაც მომხმარებელს ესმის, რას ითხოვს, მძღოლი საჭირო ინფორმაციას იღებს, დისპეტჩერს კი პასუხისმგებლიანი კოორდინაცია შეუძლია. ჩვენი ხედვაა მომსახურება, რომელიც ყოველ ეტაპზე გასაგებია.",
    "Процесс, в котором клиент понимает свою заявку, водитель получает нужные сведения, а диспетчер ответственно координирует работу. Мы стремимся к услуге, понятной на каждом этапе.",
  ],
  whyLabel: [
    "Designed around your needs",
    "თქვენს საჭიროებებზე მორგებული",
    "С учётом ваших потребностей",
  ],
  whyTitle: [
    "What makes an organized journey",
    "რა ქმნის ორგანიზებულ გადაზიდვას",
    "Из чего складывается организованная перевозка",
  ],
  whyBody: [
    "Practical details and considered decisions make a difference before the vehicle even starts its journey.",
    "პრაქტიკულ დეტალებსა და გააზრებულ გადაწყვეტილებებს მნიშვნელობა აქვს მანამდეც, სანამ ავტომობილი გზას დაადგება.",
    "Практические детали и взвешенные решения важны ещё до начала пути.",
  ],
  safeTitle: [
    "Safety in the details",
    "უსაფრთხოება დეტალებში",
    "Внимание к безопасности",
  ],
  safeBody: [
    "Vehicle condition, dimensions and loading access help the team assess the request before confirming transportation.",
    "ავტომობილის მდგომარეობა, ზომები და ჩატვირთვის პირობები გუნდს მოთხოვნის შეფასებაში ეხმარება გადაზიდვის დადასტურებამდე.",
    "Состояние, габариты и доступ к погрузке помогают оценить заявку до подтверждения перевозки.",
  ],
  driverTitle: [
    "Reviewed driver profiles",
    "განხილული მძღოლის პროფილები",
    "Рассмотренные профили водителей",
  ],
  driverBody: [
    "Public profiles require approval and publication review. Browse the vehicle categories and service areas a driver has provided.",
    "საჯარო პროფილებს დამტკიცება და გამოქვეყნებამდე განხილვა სჭირდება. გაეცანით მძღოლის მითითებულ კატეგორიებსა და მომსახურების არეალს.",
    "Публичные профили проходят одобрение и рассмотрение перед публикацией. Смотрите указанные водителем категории и районы работы.",
  ],
  easyTitle: ["Convenient booking", "მოსახერხებელი დაჯავშნა", "Удобная заявка"],
  easyBody: [
    "A guided request takes you from vehicle category to route details, with no customer account required.",
    "ნაბიჯ-ნაბიჯ მოთხოვნა ავტომობილის კატეგორიიდან მარშრუტის დეტალებამდე მიგიყვანთ. მომხმარებლის რეგისტრაცია საჭირო არ არის.",
    "Пошаговая форма ведёт от категории до деталей маршрута. Аккаунт клиента не требуется.",
  ],
  organizedTitle: [
    "Coordinated management",
    "ორგანიზებული მართვა",
    "Согласованная работа",
  ],
  organizedBody: [
    "Dispatchers review requests, check driver suitability and record the confirmed assignment in one system.",
    "დისპეტჩერები განიხილავენ მოთხოვნებს, ამოწმებენ მძღოლის შესაბამისობას და დადასტურებულ დანიშვნას ერთ სისტემაში აფიქსირებენ.",
    "Диспетчеры рассматривают заявки, проверяют соответствие водителя и фиксируют назначение в одной системе.",
  ],
  customerTitle: [
    "Attention to your situation",
    "ყურადღება თქვენს საჭიროებაზე",
    "Внимание к вашей ситуации",
  ],
  customerBody: [
    "Share timing preferences, vehicle photos and special loading details so the team can discuss the right arrangements.",
    "მიუთითეთ სასურველი დრო, დაურთეთ ფოტოები და აღწერეთ ჩატვირთვის თავისებურებები, რათა გუნდმა შესაბამისი პირობები შეგითანხმოთ.",
    "Укажите удобное время, добавьте фотографии и особенности погрузки, чтобы команда могла обсудить подходящие условия.",
  ],
  clearTitle: [
    "Transparent communication",
    "მკაფიო კომუნიკაცია",
    "Прозрачное общение",
  ],
  clearBody: [
    "Your reference identifies the request. A preferred driver is a preference; the team confirms the final assignment separately.",
    "მოთხოვნის ნომერი თქვენი შეკითხვის იდენტიფიცირებას ამარტივებს. სასურველი მძღოლის არჩევა სურვილს აფიქსირებს — საბოლოო დანიშვნას გუნდი ცალკე ადასტურებს.",
    "Номер помогает найти вашу заявку. Предпочтительный водитель — это пожелание; окончательное назначение команда подтверждает отдельно.",
  ],
  servicesLabel: ["Our services", "ჩვენი მომსახურება", "Наши услуги"],
  servicesTitle: [
    "The right information for the right transportation",
    "სწორი ინფორმაცია შესაბამისი გადაზიდვისთვის",
    "Нужные сведения для подходящей перевозки",
  ],
  transportService: [
    "Vehicle transportation requests",
    "ავტომობილის გადაზიდვის მოთხოვნა",
    "Заявки на перевозку автомобиля",
  ],
  transportServiceBody: [
    "Request transportation for your vehicle by selecting its category and providing the pickup point, destination and preferred date. Accurate dimensions and condition help the team assess a suitable transportation option before confirming the arrangements.",
    "აირჩიეთ ავტომობილის კატეგორია და მიუთითეთ ჩატვირთვის ადგილი, დანიშნულება და სასურველი თარიღი. ზუსტი ზომები და მდგომარეობის აღწერა გუნდს შესაბამისი გადაზიდვის ვარიანტის შეფასებაში ეხმარება პირობების დადასტურებამდე.",
    "Выберите категорию и укажите место погрузки, пункт назначения и желаемую дату. Точные габариты и описание состояния помогут оценить подходящий вариант перевозки до согласования условий.",
  ],
  conditionNote: [
    "Running, non-running or damaged: describe the actual condition and add photos when useful. The team reviews feasibility before confirming.",
    "მოძრავი, არამოძრავი თუ დაზიანებული — აღწერეთ რეალური მდგომარეობა და საჭიროებისას დაურთეთ ფოტოები. გუნდი შესაძლებლობას დადასტურებამდე განიხილავს.",
    "На ходу, не на ходу или с повреждениями — опишите реальное состояние и при необходимости добавьте фото. Возможность перевозки оценивается до подтверждения.",
  ],
  coordinationService: [
    "Driver selection and dispatcher coordination",
    "მძღოლის შერჩევა და დისპეტჩერის კოორდინაცია",
    "Выбор водителя и координация диспетчера",
  ],
  coordinationServiceBody: [
    "Browse eligible public drivers for your selected category, or leave the choice to the dispatcher. Your request brings vehicle and route information together so the team can review availability, confirm an assignment and discuss pickup and handover details.",
    "არჩეული კატეგორიისთვის ნახეთ შესაბამისი საჯარო მძღოლები ან შერჩევა დისპეტჩერს მიანდეთ. მოთხოვნაში ავტომობილისა და მარშრუტის ინფორმაცია ერთიანდება, რათა გუნდმა ხელმისაწვდომობა განიხილოს, დანიშვნა დაადასტუროს და ჩატვირთვა-ჩაბარების დეტალები შეგითანხმოთ.",
    "Просмотрите подходящих публичных водителей для выбранной категории или доверьте выбор диспетчеру. Данные автомобиля и маршрута помогают проверить доступность, подтвердить назначение и согласовать погрузку и передачу.",
  ],
  browseDrivers: [
    "Explore driver profiles",
    "მძღოლების პროფილების ნახვა",
    "Посмотреть профили водителей",
  ],
  processLabel: [
    "From request to handover",
    "მოთხოვნიდან ჩაბარებამდე",
    "От заявки до передачи",
  ],
  processTitle: [
    "Five clear steps, one coordinated process",
    "ხუთი გასაგები ნაბიჯი, ერთი შეთანხმებული პროცესი",
    "Пять понятных шагов, один согласованный процесс",
  ],
  step1Title: ["Select a category", "აირჩიეთ კატეგორია", "Выберите категорию"],
  step1Body: [
    "Choose the category that fits your vehicle and check the description.",
    "შეარჩიეთ ავტომობილის შესაბამისი კატეგორია და გაეცანით აღწერას.",
    "Выберите категорию автомобиля и ознакомьтесь с описанием.",
  ],
  step2Title: [
    "Choose how to find a driver",
    "შეარჩიეთ მძღოლი",
    "Выберите способ подбора водителя",
  ],
  step2Body: [
    "Indicate an eligible preferred driver or ask the dispatcher to select one.",
    "მიუთითეთ შესაბამისი სასურველი მძღოლი ან შერჩევა დისპეტჩერს მიანდეთ.",
    "Укажите подходящего предпочтительного водителя или доверьте выбор диспетчеру.",
  ],
  step3Title: [
    "Share transportation details",
    "შეავსეთ გადაზიდვის დეტალები",
    "Добавьте детали перевозки",
  ],
  step3Body: [
    "Add your contacts, vehicle condition, route, date and optional photos. Review and submit.",
    "მიუთითეთ საკონტაქტო ინფორმაცია, მდგომარეობა, მარშრუტი, თარიღი და სურვილისამებრ ფოტოები. გადაამოწმეთ და გაგზავნეთ.",
    "Добавьте контакты, состояние автомобиля, маршрут, дату и при желании фото. Проверьте и отправьте.",
  ],
  step4Title: [
    "Confirm with the team",
    "დაელოდეთ გუნდის დადასტურებას",
    "Получите подтверждение команды",
  ],
  step4Body: [
    "Keep your request reference. Management reviews suitability and confirms the assignment separately.",
    "შეინახეთ მოთხოვნის ნომერი. გუნდი განიხილავს შესაბამისობას და დანიშვნას ცალკე ადასტურებს.",
    "Сохраните номер заявки. Команда проверит условия и отдельно подтвердит назначение.",
  ],
  step5Title: [
    "Coordinate pickup and handover",
    "შეათანხმეთ ჩატვირთვა და ჩაბარება",
    "Согласуйте погрузку и передачу",
  ],
  step5Body: [
    "Agree on the practical details with the team and assigned driver through completion of transportation.",
    "გუნდსა და დანიშნულ მძღოლთან შეათანხმეთ პრაქტიკული დეტალები გადაზიდვის დასრულებამდე.",
    "Согласуйте практические детали с командой и назначенным водителем до завершения перевозки.",
  ],
  valuesLabel: [
    "What guides our work",
    "რა განსაზღვრავს ჩვენს მუშაობას",
    "Что направляет нашу работу",
  ],
  valuesTitle: [
    "Care for the vehicle. Respect for the customer.",
    "ზრუნვა ავტომობილზე. პატივისცემა მომხმარებლის მიმართ.",
    "Забота об автомобиле. Уважение к клиенту.",
  ],
  responsibility: ["Responsibility", "პასუხისმგებლობა", "Ответственность"],
  responsibilityBody: [
    "Review the information before agreeing on the next step.",
    "ინფორმაციის შეფასება შემდეგ ნაბიჯზე შეთანხმებამდე.",
    "Оценка информации до согласования следующего шага.",
  ],
  reliability: ["Reliability", "სანდოობა", "Надёжность"],
  reliabilityBody: [
    "Keep requests, assignments and changes organized.",
    "მოთხოვნების, დანიშვნებისა და ცვლილებების ორგანიზებული მართვა.",
    "Упорядоченные заявки, назначения и изменения.",
  ],
  professionalism: ["Professionalism", "პროფესიონალიზმი", "Профессионализм"],
  professionalismBody: [
    "Match the request to reviewed driver capabilities.",
    "მოთხოვნის შესაბამისობა მძღოლის განხილულ შესაძლებლობებთან.",
    "Соответствие заявки рассмотренным возможностям водителя.",
  ],
  safetyValue: ["Safety", "უსაფრთხოება", "Безопасность"],
  safetyValueBody: [
    "Pay attention to condition, access and loading requirements.",
    "ყურადღება მდგომარეობაზე, მისასვლელსა და ჩატვირთვის პირობებზე.",
    "Внимание состоянию, подъезду и условиям погрузки.",
  ],
  satisfaction: [
    "Customer satisfaction",
    "მომხმარებლის კმაყოფილება",
    "Удовлетворённость клиента",
  ],
  satisfactionBody: [
    "Listen carefully and make the arrangements understandable.",
    "ყურადღებით მოსმენა და პირობების გასაგებად შეთანხმება.",
    "Внимательное общение и понятные договорённости.",
  ],
  ctaTitle: [
    "Ready to plan your vehicle’s next journey?",
    "მზად ხართ ავტომობილის გადაზიდვის დასაგეგმად?",
    "Готовы спланировать перевозку автомобиля?",
  ],
  ctaBody: [
    "Start with a request, or talk to us about the route and vehicle details first.",
    "დაიწყეთ მოთხოვნის შევსებით ან ჯერ ავტომობილისა და მარშრუტის დეტალები შეგვითანხმეთ.",
    "Начните с заявки или сначала обсудите с нами автомобиль и маршрут.",
  ],
  carrierAlt: [
    "Illustrative stock photograph of a truck carrying passenger vehicles",
    "საილუსტრაციო ფოტო: სატვირთო ავტომობილი მსუბუქი მანქანების გადაზიდვისას",
    "Иллюстративная фотография автовоза с легковыми автомобилями",
  ],
  operationsAlt: [
    "Illustrative stock photograph of a flatbed transporter parked beside a road",
    "საილუსტრაციო ფოტო: გზასთან გაჩერებული პლატფორმიანი ევაკუატორი",
    "Иллюстративная фотография эвакуатора с платформой у дороги",
  ],
  flatbedAlt: [
    "Illustrative stock photograph of a classic car transported on a flatbed truck",
    "საილუსტრაციო ფოტო: კლასიკური ავტომობილი ევაკუატორის პლატფორმაზე",
    "Иллюстративная фотография классического автомобиля на платформе эвакуатора",
  ],
  supportAlt: [
    "Illustrative stock photograph of a customer support professional using a headset and laptop",
    "საილუსტრაციო ფოტო: მხარდაჭერის სპეციალისტი ყურსასმენითა და ლეპტოპით",
    "Иллюстративная фотография специалиста поддержки с гарнитурой и ноутбуком",
  ],
  stockNote: [
    "Illustrative stock photography; the vehicles, people and locations shown are not presented as our company’s fleet, staff or premises.",
    "გამოყენებულია საილუსტრაციო ფოტოები; გამოსახული ავტომობილები, ადამიანები და ადგილები არ წარმოადგენს ჩვენი კომპანიის ავტოპარკს, თანამშრომლებს ან ოფისს.",
    "Использованы иллюстративные фотографии; изображённые автомобили, люди и места не представлены как наш автопарк, сотрудники или офис.",
  ],
  photoCredits: ["Photography", "ფოტოები", "Фотографии"],
  contactLabel: [
    "Let’s talk about your transportation",
    "ვისაუბროთ თქვენს გადაზიდვაზე",
    "Обсудим вашу перевозку",
  ],
  contactHero: [
    "The next step starts with a conversation.",
    "შემდეგი ნაბიჯი საუბრით იწყება.",
    "Следующий шаг начинается с разговора.",
  ],
  contactBody: [
    "Planning a move, checking an existing request or joining as a driver? Tell us what you need, and share the details that will help the team understand your question.",
    "გეგმავთ გადაზიდვას, გაქვთ კითხვა არსებულ მოთხოვნაზე თუ მძღოლად შემოერთება გსურთ? მოგვწერეთ, რა გჭირდებათ და გაგვიზიარეთ დეტალები, რომლებიც თქვენი საკითხის გაგებაში დაგვეხმარება.",
    "Планируете перевозку, уточняете существующую заявку или хотите стать водителем? Расскажите, что вам нужно, и добавьте детали, которые помогут команде разобраться.",
  ],
  phoneHelp: [
    "Discuss your route or ask about an existing request.",
    "შეათანხმეთ მარშრუტი ან დასვით კითხვა არსებულ მოთხოვნაზე.",
    "Обсудите маршрут или уточните существующую заявку.",
  ],
  emailHelp: [
    "Send the details in writing; include your request reference if you have one.",
    "გამოგვიგზავნეთ დეტალები წერილობით; მიუთითეთ მოთხოვნის ნომერი, თუ უკვე გაქვთ.",
    "Отправьте подробности письменно; укажите номер заявки, если он есть.",
  ],
  addressHelp: [
    "Please confirm directions and arrange your visit with us in advance.",
    "მოსვლამდე დაგვიკავშირდით მისასვლელი გზისა და ვიზიტის შესათანხმებლად.",
    "Заранее уточните маршрут и согласуйте визит с нами.",
  ],
  hoursHelp: [
    "Contact the team to confirm working hours before visiting.",
    "ვიზიტამდე დაუკავშირდით გუნდს სამუშაო საათების დასაზუსტებლად.",
    "Перед визитом уточните часы работы у команды.",
  ],
  confirmHours: [
    "Confirm by phone",
    "დააზუსტეთ ტელეფონით",
    "Уточните по телефону",
  ],
  messageTitle: ["Send us a message", "მოგვწერეთ", "Отправьте нам сообщение"],
  messageIntro: [
    "Include the route, vehicle information or request reference that relates to your question.",
    "მიუთითეთ მარშრუტი, ავტომობილის მონაცემები ან თქვენს კითხვასთან დაკავშირებული მოთხოვნის ნომერი.",
    "Укажите маршрут, данные автомобиля или номер заявки, к которой относится вопрос.",
  ],
  namePlaceholder: [
    "Your full name",
    "თქვენი სახელი და გვარი",
    "Ваше имя и фамилия",
  ],
  phonePlaceholder: [
    "Your contact phone number",
    "თქვენი საკონტაქტო ნომერი",
    "Ваш контактный номер",
  ],
  emailPlaceholder: ["you@example.com", "you@example.com", "you@example.com"],
  subjectPlaceholder: [
    "What would you like to discuss?",
    "რა საკითხზე გსურთ დაკავშირება?",
    "Что вы хотели бы обсудить?",
  ],
  messagePlaceholder: [
    "Tell us how we can help. For an existing booking, include its reference.",
    "მოგვწერეთ, რაში გჭირდებათ დახმარება. არსებულ ჯავშანზე კითხვისას მიუთითეთ მისი ნომერი.",
    "Расскажите, чем мы можем помочь. По существующей заявке укажите её номер.",
  ],
  formNote: [
    "This form sends a message to the team. To request transportation, use the booking form.",
    "ეს ფორმა გუნდთან შეტყობინების გასაგზავნადაა. გადაზიდვის მოსათხოვნად შეავსეთ დაჯავშნის ფორმა.",
    "Эта форма отправляет сообщение команде. Для заявки на перевозку используйте форму бронирования.",
  ],
  sendMessage: [
    "Send a message",
    "შეტყობინების გაგზავნა",
    "Отправить сообщение",
  ],
  sending: [
    "Sending your message…",
    "შეტყობინება იგზავნება…",
    "Отправляем сообщение…",
  ],
  validation: [
    "Please check the highlighted fields.",
    "გთხოვთ, გადაამოწმოთ მონიშნული ველები.",
    "Проверьте выделенные поля.",
  ],
  fieldError: [
    "Please complete this field correctly.",
    "გთხოვთ, სწორად შეავსოთ ეს ველი.",
    "Заполните это поле правильно.",
  ],
  phoneError: [
    "Enter a valid contact phone number.",
    "მიუთითეთ სწორი საკონტაქტო ნომერი.",
    "Укажите корректный контактный номер.",
  ],
  emailError: [
    "Enter a valid email address.",
    "მიუთითეთ სწორი ელფოსტის მისამართი.",
    "Укажите корректный адрес электронной почты.",
  ],
  locationTitle: ["Plan your visit", "დაგეგმეთ ვიზიტი", "Спланируйте визит"],
  directions: ["Get directions", "მარშრუტის ნახვა", "Построить маршрут"],
  locationPending: [
    "Let’s confirm the way before you set off.",
    "გზაში გამოსვლამდე დააზუსტეთ მისასვლელი.",
    "Уточните дорогу, прежде чем отправляться.",
  ],
  locationBody: [
    "Contact us to confirm the office location and arrange your visit. We will help you with directions.",
    "დაგვიკავშირდით ოფისის მდებარეობისა და ვიზიტის შესათანხმებლად. დაგეხმარებით მისასვლელი გზის დაზუსტებაში.",
    "Свяжитесь с нами, чтобы уточнить расположение офиса и согласовать визит. Поможем разобраться с маршрутом.",
  ],
  askDirections: [
    "Ask us for directions",
    "მოგვმართეთ მისასვლელის დასაზუსტებლად",
    "Уточнить дорогу у нас",
  ],
  mapTitle: [
    "Google Maps — company office location",
    "Google Maps — კომპანიის ოფისის მდებარეობა",
    "Google Maps — расположение офиса компании",
  ],
  channelsTitle: [
    "Choose the conversation that fits your question",
    "დაგვიკავშირდით თქვენთვის საჭირო საკითხზე",
    "Обратитесь по нужному вопросу",
  ],
  newBooking: ["New transportation", "ახალი გადაზიდვა", "Новая перевозка"],
  newBookingBody: [
    "Use the booking form to send vehicle and route information together.",
    "დაჯავშნის ფორმით ერთიანად გაგზავნეთ ავტომობილისა და მარშრუტის ინფორმაცია.",
    "Отправьте сведения об автомобиле и маршруте через форму заявки.",
  ],
  existingBooking: [
    "An existing request",
    "არსებული მოთხოვნა",
    "Существующая заявка",
  ],
  existingBookingBody: [
    "Call or email us with your reference so we can identify the right request.",
    "დაგვირეკეთ ან მოგვწერეთ ელფოსტაზე მოთხოვნის ნომრით, რომ შესაბამისი ინფორმაცია ვიპოვოთ.",
    "Позвоните или напишите на почту, указав номер нужной заявки.",
  ],
  arrangements: [
    "Transportation arrangements",
    "გადაზიდვის პირობები",
    "Условия перевозки",
  ],
  arrangementsBody: [
    "Discuss access, vehicle condition and timing with the team before pickup.",
    "ჩატვირთვამდე გუნდთან განიხილეთ მისასვლელი, ავტომობილის მდგომარეობა და სასურველი დრო.",
    "До погрузки обсудите подъезд, состояние автомобиля и время с командой.",
  ],
  joinDrivers: [
    "Driver registration",
    "მძღოლად რეგისტრაცია",
    "Регистрация водителя",
  ],
  joinDriversBody: [
    "Create your driver account, complete your profile and submit it for review.",
    "შექმენით მძღოლის ანგარიში, შეავსეთ პროფილი და წარადგინეთ განსახილველად.",
    "Создайте аккаунт водителя, заполните профиль и отправьте его на рассмотрение.",
  ],
  generalSupport: ["General support", "ზოგადი მხარდაჭერა", "Общая поддержка"],
  generalSupportBody: [
    "For other questions, use the message form, phone, email, WhatsApp or Viber.",
    "სხვა კითხვებზე მოგვმართეთ შეტყობინების ფორმით, ტელეფონით, ელფოსტით, WhatsApp-ით ან Viber-ით.",
    "По другим вопросам используйте форму, телефон, почту, WhatsApp или Viber.",
  ],
  availableChannels: [
    "Prefer a direct message?",
    "პირდაპირი შეტყობინება გირჩევნიათ?",
    "Предпочитаете написать напрямую?",
  ],
  faqLabel: ["Useful to know", "სასარგებლო ინფორმაცია", "Полезно знать"],
  faqTitle: [
    "Questions before you get started",
    "კითხვები დაწყებამდე",
    "Вопросы перед началом",
  ],
  faq1: [
    "How do I request vehicle transportation?",
    "როგორ მოვითხოვო ავტომობილის გადაზიდვა?",
    "Как подать заявку на перевозку автомобиля?",
  ],
  answer1: [
    "Open Book transportation, select your vehicle category, choose a preferred driver or dispatcher assistance, and add the vehicle, contact and route details. Review and submit the form. Keep the reference shown on your receipt; the team reviews and confirms the assignment separately.",
    "გახსენით დაჯავშნის გვერდი, აირჩიეთ კატეგორია, მიუთითეთ სასურველი მძღოლი ან დისპეტჩერის დახმარება და შეავსეთ ავტომობილის, საკონტაქტო და მარშრუტის დეტალები. გადაამოწმეთ და გაგზავნეთ ფორმა. შეინახეთ მიღებული მოთხოვნის ნომერი — გუნდი დანიშვნას ცალკე განიხილავს და ადასტურებს.",
    "Откройте форму перевозки, выберите категорию, предпочтительного водителя или помощь диспетчера и добавьте автомобиль, контакты и маршрут. Проверьте и отправьте форму. Сохраните номер: команда отдельно рассмотрит заявку и подтвердит назначение.",
  ],
  faq2: [
    "Can I choose a driver?",
    "შემიძლია მძღოლის არჩევა?",
    "Можно ли выбрать водителя?",
  ],
  answer2: [
    "Yes. The booking process shows eligible, available public drivers for the selected category. You can indicate a preference or leave the choice to the dispatcher. Selecting a preferred driver does not guarantee or confirm the final assignment.",
    "დიახ. დაჯავშნისას არჩეული კატეგორიის შესაბამისი, ხელმისაწვდომი საჯარო მძღოლები გამოჩნდება. შეგიძლიათ მიუთითოთ სასურველი მძღოლი ან შერჩევა დისპეტჩერს მიანდოთ. სასურველი მძღოლის მითითება საბოლოო დანიშვნას არ ადასტურებს და არ იძლევა მისი გარანტიას.",
    "Да. При оформлении видны доступные публичные водители, подходящие выбранной категории. Укажите пожелание или доверьте выбор диспетчеру. Предпочтение не гарантирует и не подтверждает окончательное назначение.",
  ],
  faq3: [
    "Do customers need to register?",
    "სჭირდება მომხმარებელს რეგისტრაცია?",
    "Нужна ли клиенту регистрация?",
  ],
  answer3: [
    "No. Customers can submit a transportation request without creating an account. Provide accurate contact details so the team can discuss the arrangements with you.",
    "არა. მომხმარებელს გადაზიდვის მოთხოვნის გაგზავნა ანგარიშის შექმნის გარეშე შეუძლია. მიუთითეთ ზუსტი საკონტაქტო ინფორმაცია, რათა გუნდმა პირობები შეგითანხმოთ.",
    "Нет. Клиент может отправить заявку без создания аккаунта. Укажите точные контакты, чтобы команда могла согласовать с вами условия.",
  ],
  faq4: [
    "How can I ask about an existing booking?",
    "როგორ დავსვა კითხვა არსებულ ჯავშანზე?",
    "Как уточнить существующую заявку?",
  ],
  answer4: [
    "Call, email or send a message using this page. Include the request reference and a short description of your question. The reference is shown after a successful transportation request.",
    "დაგვირეკეთ, მოგვწერეთ ელფოსტაზე ან გამოიყენეთ ამ გვერდის ფორმა. მიუთითეთ მოთხოვნის ნომერი და მოკლედ აღწერეთ კითხვა. ნომერი გადაზიდვის მოთხოვნის წარმატებით გაგზავნის შემდეგ გამოჩნდება.",
    "Позвоните, напишите на почту или воспользуйтесь формой на этой странице. Укажите номер заявки и кратко опишите вопрос. Номер отображается после успешной отправки заявки.",
  ],
  faq5: [
    "How can I join as a driver?",
    "როგორ შემოვუერთდე პლატფორმას მძღოლად?",
    "Как присоединиться в качестве водителя?",
  ],
  answer5: [
    "Use Driver registration to create your account and access your cabinet. Complete your profile and supported vehicle categories. Account approval and public-profile publication require management review; registration alone does not make your profile public.",
    "მძღოლის რეგისტრაციის გვერდზე შექმენით ანგარიში და შედით პირად კაბინეტში. შეავსეთ პროფილი და მიუთითეთ მომსახურების კატეგორიები. ანგარიშის დამტკიცებასა და საჯარო პროფილის გამოქვეყნებას გუნდის განხილვა სჭირდება — მხოლოდ რეგისტრაცია პროფილს საჯაროს არ ხდის.",
    "Создайте аккаунт через регистрацию водителя и войдите в кабинет. Заполните профиль и категории перевозимых автомобилей. Одобрение аккаунта и публикация требуют рассмотрения командой; сама регистрация не делает профиль публичным.",
  ],
} as const;

export function companyPageCopy(language: Locale) {
  const index = language === "en" ? 0 : language === "ka" ? 1 : 2;
  return (key: keyof typeof copy): string => copy[key][index];
}
export type CompanyPageKey = keyof typeof copy;
