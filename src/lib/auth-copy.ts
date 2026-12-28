import type { Locale } from "./platform-i18n";

// Customer and driver sign-in, account menu and public navigation. Order: en, ka, ru.
const copy = {
  chooseTitle: ["Sign in", "სისტემაში შესვლა", "Вход в систему"],
  chooseIntro: [
    "Choose how you want to sign in.",
    "აირჩიეთ, როგორ გსურთ შესვლა.",
    "Выберите, как вы хотите войти.",
  ],
  registerTitle: ["Create an account", "რეგისტრაცია", "Регистрация"],
  registerIntro: [
    "Choose the type of account.",
    "აირჩიეთ ანგარიშის ტიპი.",
    "Выберите тип аккаунта.",
  ],
  customerCard: [
    "Sign in as a customer",
    "შესვლა როგორც მომხმარებელი",
    "Войти как клиент",
  ],
  customerCardBody: [
    "Personal account and order history",
    "პირადი კაბინეტი და შეკვეთების ისტორია",
    "Личный кабинет и история заказов",
  ],
  driverCard: [
    "Sign in as a driver",
    "შესვლა როგორც მძღოლი",
    "Войти как водитель",
  ],
  driverCardBody: [
    "Driver account and job management",
    "მძღოლის კაბინეტი და დავალებების მართვა",
    "Кабинет водителя и управление заданиями",
  ],
  customerRegisterCard: [
    "Register as a customer",
    "რეგისტრაცია როგორც მომხმარებელი",
    "Регистрация клиента",
  ],
  customerRegisterBody: [
    "Keep all your orders in one account",
    "ყველა შეკვეთა ერთ ანგარიშში",
    "Все заказы в одном аккаунте",
  ],
  driverRegisterCard: [
    "Register as a driver",
    "მძღოლად რეგისტრაცია",
    "Регистрация водителя",
  ],
  driverRegisterBody: [
    "Profile, documents and approval",
    "პროფილი, დოკუმენტები და დადასტურება",
    "Профиль, документы и проверка",
  ],
  customerAuth: [
    "Customer sign-in",
    "მომხმარებლის ავტორიზაცია",
    "Вход для клиента",
  ],
  driverAuth: ["Driver sign-in", "მძღოლის ავტორიზაცია", "Вход для водителя"],
  email: ["Email", "ელფოსტა", "Эл. почта"],
  password: ["Password", "პაროლი", "Пароль"],
  showPassword: ["Show password", "პაროლის ჩვენება", "Показать пароль"],
  hidePassword: ["Hide password", "პაროლის დამალვა", "Скрыть пароль"],
  submit: ["Sign in", "სისტემაში შესვლა", "Войти"],
  submitting: ["Signing in…", "მიმდინარეობს შესვლა…", "Вход…"],
  forgot: ["Forgot password?", "დაგავიწყდათ პაროლი?", "Забыли пароль?"],
  register: ["Register", "რეგისტრაცია", "Регистрация"],
  driverRegister: [
    "Register as a driver",
    "მძღოლად რეგისტრაცია",
    "Регистрация водителя",
  ],
  back: ["Back", "უკან დაბრუნება", "Назад"],
  close: ["Close", "დახურვა", "Закрыть"],
  invalid: [
    "The email or password is incorrect.",
    "ელფოსტა ან პაროლი არასწორია.",
    "Неверная эл. почта или пароль.",
  ],
  wrongRoleCustomer: [
    "This is not a customer account. Go back and choose “Sign in as a driver”.",
    "ეს მომხმარებლის ანგარიში არ არის. დაბრუნდით და აირჩიეთ „შესვლა როგორც მძღოლი“.",
    "Это не аккаунт клиента. Вернитесь и выберите «Войти как водитель».",
  ],
  wrongRoleDriver: [
    "This is not a driver account. Go back and choose “Sign in as a customer”.",
    "ეს მძღოლის ანგარიში არ არის. დაბრუნდით და აირჩიეთ „შესვლა როგორც მომხმარებელი“.",
    "Это не аккаунт водителя. Вернитесь и выберите «Войти как клиент».",
  ],
  tooMany: [
    "Too many attempts. Please try again in a few minutes.",
    "ძალიან ბევრი მცდელობა. სცადეთ რამდენიმე წუთში.",
    "Слишком много попыток. Повторите через несколько минут.",
  ],
  failed: [
    "Sign-in failed. Please try again.",
    "შესვლა ვერ მოხერხდა. სცადეთ თავიდან.",
    "Не удалось войти. Попробуйте ещё раз.",
  ],
  login: ["Sign in", "სისტემაში შესვლა", "Вход в систему"],
  logout: ["Sign out", "გამოსვლა", "Выйти"],
  loggingOut: ["Signing out…", "გამოსვლა…", "Выход…"],
  myCabinet: ["My account", "ჩემი კაბინეტი", "Мой кабинет"],
  myOrders: ["My orders", "ჩემი შეკვეთები", "Мои заказы"],
  managementPanel: ["Management", "მართვის პანელი", "Панель управления"],
  accountMenu: ["Account", "ანგარიში", "Аккаунт"],
  guest: ["Guest", "სტუმარი", "Гость"],
  guestHint: [
    "Sign in to see your account",
    "შედით, რომ ნახოთ თქვენი კაბინეტი",
    "Войдите, чтобы открыть кабинет",
  ],
  roleCUSTOMER: ["Customer", "მომხმარებელი", "Клиент"],
  roleDRIVER: ["Driver", "მძღოლი", "Водитель"],
  roleSTAFF: ["Management", "მართვა", "Управление"],
  navHome: ["Home", "მთავარი გვერდი", "Главная"],
  navAbout: ["About us", "ჩვენ შესახებ", "О нас"],
  navDrivers: ["Drivers", "მძღოლები", "Водители"],
  navCabinet: ["My account", "ჩემი კაბინეტი", "Мой кабинет"],
  navContacts: ["Contacts", "კონტაქტები", "Контакты"],
} as const;

export type AuthCopyKey = keyof typeof copy;
export function authCopy(language: Locale) {
  const index = language === "en" ? 0 : language === "ka" ? 1 : 2;
  return (key: AuthCopyKey): string => copy[key][index];
}
