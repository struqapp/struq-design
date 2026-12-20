// struq-ui native kit (React Native): authCopy.ts
// The words the auth screens print, nl first (D-143, D-174, D-271). Errors name the cause and the fix and sit under their field;
// an account level failure is one banner above the form. No dashes, no exclamation marks (D-141). The SwiftUI and Compose kits
// carry the same strings (StruqAuthCopy.swift, StruqAuthCopy.kt); change one, change all three.

import type { Locale } from "./meanings";

export type AuthFailureKind = "wrong" | "locked" | "tooMany" | "offline" | "expired";

export type AuthStrings = {
  signInTitle: string;
  signInLead: string;
  signUpTitle: string;
  signUpLead: string;
  forgotTitle: string;
  forgotLead: string;
  email: string;
  emailPlaceholder: string;
  password: string;
  newPassword: string;
  showPassword: string;
  hidePassword: string;
  signIn: string;
  signUp: string;
  sendResetLink: string;
  passkey: string;
  magicLink: string;
  or: string;
  continueWith: (provider: string) => string;
  noAccount: string;
  createAccount: string;
  haveAccount: string;
  forgot: string;
  backToSignIn: string;
  strengthLabel: string;
  strength: readonly [string, string, string, string];
  passwordRule: string;
  checkMailTitle: string;
  checkMailLead: string;
  checkMailNext: string;
  resend: string;
  resendIn: (seconds: number) => string;
  resent: string;
  changeAddress: string;
  openMail: string;
  codeTitle: string;
  codeLead: string;
  codeBox: (index: number, count: number) => string;
  codeField: string;
  codeWrong: string;
  codeSending: string;
  successSignIn: string;
  successSignUp: string;
  successReset: string;
  successLead: string;
  invalidEmail: string;
  requiredField: string;
  passwordShort: string;
  failureTitle: Record<AuthFailureKind, string>;
  failureBody: (kind: AuthFailureKind, minutes?: number) => string;
  slideCount: (index: number, count: number) => string;
  slideshow: string;
  nextSlide: string;
};

export const authCopy: Record<Locale, AuthStrings> = {
  nl: {
    signInTitle: "Inloggen",
    signInLead: "Welkom terug. Log in om verder te gaan.",
    signUpTitle: "Account maken",
    signUpLead: "Een paar gegevens en je kunt beginnen.",
    forgotTitle: "Wachtwoord vergeten",
    forgotLead: "Vul je e-mailadres in. We sturen een link om een nieuw wachtwoord te kiezen.",
    email: "E-mailadres",
    emailPlaceholder: "naam@bedrijf.nl",
    password: "Wachtwoord",
    newPassword: "Nieuw wachtwoord",
    showPassword: "Toon wachtwoord",
    hidePassword: "Verberg wachtwoord",
    signIn: "Inloggen",
    signUp: "Account maken",
    sendResetLink: "Stuur link",
    passkey: "Inloggen met passkey",
    magicLink: "Mail me een inloglink",
    or: "of",
    continueWith: (provider) => `Doorgaan met ${provider}`,
    noAccount: "Nog geen account?",
    createAccount: "Maak er een",
    haveAccount: "Al een account?",
    forgot: "Wachtwoord vergeten?",
    backToSignIn: "Terug naar inloggen",
    strengthLabel: "Sterkte",
    strength: ["Zwak", "Matig", "Goed", "Sterk"],
    passwordRule: "Minstens 12 tekens. Een zin werkt goed.",
    checkMailTitle: "Check je mail",
    checkMailLead: "We stuurden een link naar",
    checkMailNext: "Open de link om door te gaan. Zie je niets, kijk dan ook in je spam.",
    resend: "Opnieuw sturen",
    resendIn: (s) => `Opnieuw sturen over ${s} s`,
    resent: "Nieuwe mail onderweg",
    changeAddress: "Ander adres gebruiken",
    openMail: "Open mail",
    codeTitle: "Voer je code in",
    codeLead: "We stuurden een code van zes cijfers naar",
    codeBox: (i, n) => `Cijfer ${i} van ${n}`,
    codeField: "Code van zes cijfers",
    codeWrong: "Die code klopt niet. Controleer de mail of vraag een nieuwe code aan.",
    codeSending: "Code controleren",
    successSignIn: "Je bent ingelogd",
    successSignUp: "Je account staat klaar",
    successReset: "Je wachtwoord is aangepast",
    successLead: "We openen je dashboard.",
    invalidEmail: "Vul een geldig e-mailadres in, zoals naam@bedrijf.nl.",
    requiredField: "Vul dit veld in om door te gaan.",
    passwordShort: "Kies een wachtwoord van minstens 12 tekens.",
    failureTitle: {
      wrong: "Inloggen is niet gelukt",
      locked: "Account tijdelijk vergrendeld",
      tooMany: "Te veel pogingen",
      offline: "Geen verbinding",
      expired: "Je sessie is verlopen",
    },
    failureBody: (kind, minutes) => {
      switch (kind) {
        case "wrong":
          return "Het e-mailadres of wachtwoord klopt niet. Controleer allebei of kies Wachtwoord vergeten.";
        case "locked":
          return `Na te veel pogingen is dit account vergrendeld. Probeer het over ${minutes ?? 15} minuten opnieuw.`;
        case "tooMany":
          return "Je probeerde het te vaak achter elkaar. Wacht een minuut en probeer het dan opnieuw.";
        case "offline":
          return "We kunnen de server niet bereiken. Controleer je verbinding en probeer het opnieuw.";
        default:
          return "Log opnieuw in om verder te gaan.";
      }
    },
    slideCount: (i, n) => `${i} van ${n}`,
    slideshow: "Over dit product",
    nextSlide: "Volgende slide",
  },
  en: {
    signInTitle: "Sign in",
    signInLead: "Welcome back. Sign in to continue.",
    signUpTitle: "Create account",
    signUpLead: "A few details and you can start.",
    forgotTitle: "Forgot password",
    forgotLead: "Enter your email address. We send a link to choose a new password.",
    email: "Email address",
    emailPlaceholder: "name@company.com",
    password: "Password",
    newPassword: "New password",
    showPassword: "Show password",
    hidePassword: "Hide password",
    signIn: "Sign in",
    signUp: "Create account",
    sendResetLink: "Send link",
    passkey: "Sign in with a passkey",
    magicLink: "Email me a sign in link",
    or: "or",
    continueWith: (provider) => `Continue with ${provider}`,
    noAccount: "No account yet?",
    createAccount: "Create one",
    haveAccount: "Already have an account?",
    forgot: "Forgot password?",
    backToSignIn: "Back to sign in",
    strengthLabel: "Strength",
    strength: ["Weak", "Fair", "Good", "Strong"],
    passwordRule: "At least 12 characters. A sentence works well.",
    checkMailTitle: "Check your mail",
    checkMailLead: "We sent a link to",
    checkMailNext: "Open the link to continue. If you see nothing, look in your spam folder too.",
    resend: "Send again",
    resendIn: (s) => `Send again in ${s} s`,
    resent: "A new mail is on its way",
    changeAddress: "Use another address",
    openMail: "Open mail",
    codeTitle: "Enter your code",
    codeLead: "We sent a six digit code to",
    codeBox: (i, n) => `Digit ${i} of ${n}`,
    codeField: "Six digit code",
    codeWrong: "That code is not right. Check the mail or ask for a new code.",
    codeSending: "Checking the code",
    successSignIn: "You are signed in",
    successSignUp: "Your account is ready",
    successReset: "Your password is changed",
    successLead: "Opening your dashboard.",
    invalidEmail: "Enter a valid email address, such as name@company.com.",
    requiredField: "Fill in this field to continue.",
    passwordShort: "Choose a password of at least 12 characters.",
    failureTitle: {
      wrong: "Sign in did not work",
      locked: "Account locked for now",
      tooMany: "Too many tries",
      offline: "No connection",
      expired: "Your session expired",
    },
    failureBody: (kind, minutes) => {
      switch (kind) {
        case "wrong":
          return "The email address or password is not right. Check both or choose Forgot password.";
        case "locked":
          return `After too many tries this account is locked. Try again in ${minutes ?? 15} minutes.`;
        case "tooMany":
          return "You tried too often in a row. Wait a minute and try again.";
        case "offline":
          return "We cannot reach the server. Check your connection and try again.";
        default:
          return "Sign in again to continue.";
      }
    },
    slideCount: (i, n) => `${i} of ${n}`,
    slideshow: "About this product",
    nextSlide: "Next slide",
  },
};

/** Password strength 0 to 4 (0 only for an empty field). Same rule on all three native kits. */
export function passwordLevel(password: string): 0 | 1 | 2 | 3 | 4 {
  const len = password.length;
  if (len === 0) return 0;
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter((r) => r.test(password)).length;
  let points = 0;
  if (len >= 8) points += 1;
  if (len >= 12) points += 1;
  if (classes >= 3) points += 1;
  if (len >= 16 && classes >= 2) points += 1;
  return Math.max(1, points) as 1 | 2 | 3 | 4;
}

/** A syntactic check only: one at sign, something on both sides, a dot in the domain. The server decides if it exists. */
export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}
