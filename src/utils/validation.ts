// Mirrors backend com.gms.gmsmvp.validation.ValidationPatterns

export const PATTERNS = {
  GYM_CODE: /^[A-Za-z0-9][A-Za-z0-9_-]{1,49}$/,
  USERNAME: /^[A-Za-z0-9._-]{3,100}$/,
  PERSON_NAME: /^[A-Za-z][A-Za-z .'-]{0,99}$/,
  PERSON_NAME_OPTIONAL: /^$|^[A-Za-z][A-Za-z .'-]{0,99}$/,
  PHONE: /^$|^[+]?[0-9][0-9\- ]{6,14}$/,
  MEMBER_PHONE: /^[0-9+\- ]*$/,
  EMAIL_OPTIONAL: /^$|^[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}$/,
  CURRENCY: /^(INR|USD|EUR)$/,
  DATE_FORMAT: /^(dd-MM-yyyy|MM-dd-yyyy|yyyy-MM-dd)$/,
  EXPIRY_THRESHOLDS: /^\d{1,3}(,\d{1,3}){0,9}$/,
  RECEIPT_PREFIX: /^[A-Za-z0-9_-]{1,20}$/,
  LOGO_URL: /^$|^(https?:\/\/).{3,250}$/,
  PASSWORD: /^(?=.*[A-Za-z])(?=.*\d).{8,100}$/,
  PASSWORD_OPTIONAL: /^$|^(?=.*[A-Za-z])(?=.*\d).{8,100}$/,
}
