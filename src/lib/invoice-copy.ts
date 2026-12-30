import type { Locale } from "./platform-i18n";
/** Texts printed on the invoice PDF and shown in the booking's invoice panel. */
const copy: Record<string, [string, string, string]> = {
  invoiceTitle: ["Invoice", "ინვოისი", "Счёт"],
  invoiceSection: ["Invoice", "ინვოისი", "Счёт"],
  invoiceFrom: ["From", "გამცემი", "Исполнитель"],
  invoiceBillTo: ["Bill to", "მიმღები", "Плательщик"],
  invoiceNumber: ["Invoice No.", "ინვოისის №", "Счёт №"],
  invoiceRegistration: [
    "Registration No.",
    "საიდენტიფიკაციო კოდი",
    "Рег. номер",
  ],
  invoiceBooking: ["Booking", "ჯავშანი", "Заказ"],
  invoicePayment: ["Payment", "გადახდა", "Оплата"],
  invoiceTimeline: ["Service timeline", "შესრულების ეტაპები", "Этапы услуги"],
  orderPlaced: ["Order placed", "შეკვეთა მიღებულია", "Заказ принят"],
  driverAssigned: ["Driver assigned", "მძღოლი დაინიშნა", "Водитель назначен"],
  serviceCompleted: [
    "Service completed",
    "მომსახურება შესრულდა",
    "Услуга выполнена",
  ],
  invoiceDescription: ["Description", "აღწერა", "Описание"],
  invoiceRoute: ["Route", "მარშრუტი", "Маршрут"],
  invoiceServiceDate: ["Transport date", "გადაზიდვის თარიღი", "Дата перевозки"],
  invoiceAmount: ["Amount", "თანხა", "Сумма"],
  invoiceSubtotal: ["Subtotal", "ჯამი", "Подытог"],
  invoiceTotalDue: ["Total", "სულ გადასახდელი", "Итого к оплате"],
  invoiceTax: ["Tax", "გადასახადი", "Налог"],
  invoiceNote: [
    "Additional invoice details",
    "ინვოისის დამატებითი დეტალები",
    "Дополнительные сведения в счёте",
  ],
  invoiceNoteHint: [
    "Printed on the invoice under the service table: payment terms, bank details, extra work, remarks.",
    "იბეჭდება ინვოისზე მომსახურების ცხრილის ქვემოთ: გადახდის პირობები, საბანკო რეკვიზიტები, დამატებითი სამუშაო, შენიშვნები.",
    "Печатается в счёте под таблицей услуг: условия оплаты, реквизиты, доп. работы, примечания.",
  ],
  invoiceNoteReissue: [
    "An invoice has already been issued. Saving new details voids it, and the next download issues a corrected invoice with a new number.",
    "ინვოისი უკვე გაცემულია. ახალი დეტალების შენახვა მას გააუქმებს და შემდეგი ჩამოტვირთვისას ახალი ნომრით შესწორებული ინვოისი გაიცემა.",
    "Счёт уже выставлен. Сохранение новых сведений аннулирует его, и при следующей загрузке будет выставлен исправленный счёт с новым номером.",
  ],
  saveInvoiceDetails: [
    "Save invoice details",
    "დეტალების შენახვა",
    "Сохранить сведения",
  ],
  downloadInvoicePdf: [
    "Download invoice (PDF)",
    "ინვოისის ჩამოტვირთვა (PDF)",
    "Скачать счёт (PDF)",
  ],
  invoiceIssuedAs: ["Issued", "გაცემულია", "Выставлен"],
  invoiceNotIssued: [
    "Not issued yet: the first download issues the invoice with the current details.",
    "ჯერ არ გაცემულა: პირველი ჩამოტვირთვა ინვოისს მიმდინარე დეტალებით გასცემს.",
    "Ещё не выставлен: первая загрузка выставит счёт с текущими сведениями.",
  ],
  invoiceDownloaded: [
    "The invoice has been downloaded.",
    "ინვოისი ჩამოიტვირთა.",
    "Счёт загружен.",
  ],
  invoiceThanks: [
    "Thank you for choosing GATDISPECH.GE.",
    "გმადლობთ, რომ GATDISPECH.GE აირჩიეთ.",
    "Спасибо, что выбрали GATDISPECH.GE.",
  ],
  invoiceQuestions: [
    "Questions about this invoice?",
    "კითხვები ინვოისთან დაკავშირებით?",
    "Вопросы по этому счёту?",
  ],
  invoicePage: ["Page", "გვერდი", "Стр."],
  INVOICE_DETAILS_UPDATED: [
    "Invoice details updated",
    "ინვოისის დეტალები განახლდა",
    "Сведения счёта обновлены",
  ],
  INVOICE_ISSUED: ["Invoice issued", "ინვოისი გაიცა", "Счёт выставлен"],
  INVOICE_VOIDED: ["Invoice voided", "ინვოისი გაუქმდა", "Счёт аннулирован"],
};
export function invoiceTranslation(
  key: string,
  language: Locale,
): string | undefined {
  return copy[key]?.[language === "en" ? 0 : language === "ka" ? 1 : 2];
}
