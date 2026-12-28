// Field names and text keys shared by the contact form's server wrapper and client part.
export const contactNames = [
  "fullName",
  "phone",
  "email",
  "subject",
  "message",
] as const;
export const contactTextKeys = [
  ...contactNames,
  "contactSuccess",
  "error",
  "namePlaceholder",
  "phonePlaceholder",
  "emailPlaceholder",
  "subjectPlaceholder",
  "messagePlaceholder",
  "emailError",
  "phoneError",
  "fieldError",
  "validation",
  "formNote",
  "sending",
  "sendMessage",
] as const;
export type ContactText = Record<(typeof contactTextKeys)[number], string>;
