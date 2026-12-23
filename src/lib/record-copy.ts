import type { Locale } from "./platform-i18n";
const copy: Record<string, [string, string, string]> = {
  recordPrice: ["Price", "ფასი", "Цена"],
  driverFullName: ["Full name", "სახელი და გვარი", "Полное имя"],
  requestedStart: [
    "Scheduled start",
    "დაგეგმილი დაწყება",
    "Запланированное начало",
  ],
  requestedEnd: [
    "Scheduled end",
    "დაგეგმილი დასრულება",
    "Запланированное окончание",
  ],
  cancellationReason: [
    "Cancellation reason",
    "გაუქმების მიზეზი",
    "Причина отмены",
  ],
  bookingCustomer: [
    "Booking / Customer",
    "ჯავშანი / მომხმარებელი",
    "Заявка / Клиент",
  ],
  currentWorkload: [
    "Current workload",
    "მიმდინარე დატვირთვა",
    "Текущая нагрузка",
  ],
  generalInformation: [
    "General information",
    "ზოგადი ინფორმაცია",
    "Общая информация",
  ],
  vehicleInformation: [
    "Vehicle information",
    "ავტომობილის ინფორმაცია",
    "Информация об автомобиле",
  ],
  documentsPhotos: [
    "Documents and photos",
    "დოკუმენტები და ფოტოები",
    "Документы и фото",
  ],
  bookingHistory: ["Booking history", "ჯავშნის ისტორია", "История заявки"],
  personalInformation: [
    "Personal information",
    "პირადი ინფორმაცია",
    "Личная информация",
  ],
  vehicleCategoriesTab: [
    "Vehicle and categories",
    "ავტომობილი და კატეგორიები",
    "Автомобиль и категории",
  ],
  financialStatistics: [
    "Financial statistics",
    "ფინანსური სტატისტიკა",
    "Финансовая статистика",
  ],
  recordDetails: ["Record details", "ჩანაწერის დეტალები", "Подробности записи"],
  closeDetails: ["Close details", "დეტალების დახურვა", "Закрыть подробности"],
  backToDetails: [
    "Back to details",
    "დეტალებზე დაბრუნება",
    "Вернуться к подробностям",
  ],
  restDay: ["Rest day", "დასვენების დღე", "Выходной"],
  restrictedSection: [
    "This section is restricted by your existing permissions.",
    "ამ განყოფილებაზე წვდომა შეზღუდულია თქვენი უფლებებით.",
    "Этот раздел ограничен вашими разрешениями.",
  ],
  noDocuments: [
    "No linked documents or photos",
    "დაკავშირებული დოკუმენტები ან ფოტოები არ არის",
    "Нет связанных документов или фото",
  ],
  unknownAvailability: [
    "Availability not configured",
    "ხელმისაწვდომობა არ არის მითითებული",
    "Доступность не настроена",
  ],
  moreActions: ["More actions", "სხვა მოქმედებები", "Другие действия"],
  allBookingHistory: [
    "Open full booking history",
    "ჯავშნების სრული ისტორია",
    "Открыть всю историю заявок",
  ],
};
export function recordTranslation(key: string, locale: Locale) {
  return copy[key]?.[locale === "en" ? 0 : locale === "ka" ? 1 : 2];
}
