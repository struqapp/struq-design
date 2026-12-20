// struq-ui kit: components/auth/copy.ts
// The words the auth screens print, nl first (D-271, D-143). Buttons are verbs, labels are at most two words, an error
// names its cause and its fix, and nothing carries a dash or an exclamation mark (copy.md). An app passes its own words
// through the props; these are the defaults and the English locale.

import type { Locale } from "../../meanings";

type Strings = {
  email: string;
  password: string;
  name: string;
  code: string;
  digit: (n: number, total: number) => string;
  showPassword: string;
  hidePassword: string;
  capsLock: string;
  strength: readonly [string, string, string, string, string];
  strengthName: string;
  or: string;
  withGoogle: string;
  withMicrosoft: string;
  withApple: string;
  withPasskey: string;
  withLink: string;
  resendIn: (s: number) => string;
  resend: string;
  resent: string;
  changeAddress: string;
  openMail: string;
  welcomeBack: (name: string) => string;
  signingIn: string;
  stageCount: (n: number, total: number) => string;
  stagePause: string;
  stagePlay: string;
  stageSlide: string;
  skipIntro: string;
  // Screens
  signIn: { title: string; lead: string; primary: string; forgot: string; create: string; noAccount: string };
  signUp: { title: string; lead: string; primary: string; haveAccount: string; signIn: string; hint: string };
  forgot: { title: string; lead: string; primary: string; back: string };
  notice: { title: string; lead: (address: string) => [string, string, string]; hint: string; code: string };
  otp: { title: string; lead: (address: string) => [string, string, string]; primary: string; back: string };
  // Errors: the cause and the fix, once
  errors: {
    address: string;
    passwordEmpty: string;
    passwordShort: string;
    wrong: string;
    wrongCode: string;
    locked: (minutes: number) => string;
    tooMany: string;
    offline: string;
    expired: string;
  };
};

export const authCopy: Record<Locale, Strings> = {
  nl: {
    email: "E-mailadres",
    password: "Wachtwoord",
    name: "Naam",
    code: "Code",
    digit: (n, total) => `Cijfer ${n} van ${total}`,
    showPassword: "Wachtwoord tonen",
    hidePassword: "Wachtwoord verbergen",
    capsLock: "Caps Lock staat aan",
    strength: ["Te kort", "Zwak", "Redelijk", "Goed", "Sterk"],
    strengthName: "Sterkte",
    or: "of",
    withGoogle: "Doorgaan met Google",
    withMicrosoft: "Doorgaan met Microsoft",
    withApple: "Doorgaan met Apple",
    withPasskey: "Inloggen met passkey",
    withLink: "Inloglink sturen",
    resendIn: (s) => `Opnieuw sturen over ${s} s`,
    resend: "Opnieuw sturen",
    resent: "Verstuurd",
    changeAddress: "Ander adres",
    openMail: "Mail openen",
    welcomeBack: (name) => `Welkom terug, ${name}`,
    signingIn: "Je wordt ingelogd",
    stageCount: (n, total) => `${n} van ${total}`,
    stagePause: "Diavoorstelling pauzeren",
    stagePlay: "Diavoorstelling afspelen",
    stageSlide: "Dia",
    skipIntro: "Overslaan",
    signIn: { title: "Inloggen", lead: "Welkom terug. Log in om verder te gaan.", primary: "Inloggen", forgot: "Wachtwoord vergeten", create: "Account aanmaken", noAccount: "Nog geen account?" },
    signUp: { title: "Account aanmaken", lead: "Een account kost een minuut. Je kunt direct beginnen.", primary: "Account aanmaken", haveAccount: "Al een account?", signIn: "Inloggen", hint: "Minimaal 8 tekens" },
    forgot: { title: "Wachtwoord vergeten", lead: "Vul je adres in. Je krijgt een link om een nieuw wachtwoord te kiezen.", primary: "Link sturen", back: "Terug naar inloggen" },
    notice: { title: "Check je mail", lead: (a) => ["We stuurden een link naar ", a, ". Open die op dit apparaat om verder te gaan."], hint: "Niets ontvangen? Kijk ook bij ongewenste mail.", code: "Code invoeren" },
    otp: { title: "Voer je code in", lead: (a) => ["Zes cijfers, verstuurd naar ", a, "."], primary: "Code controleren", back: "Terug naar inloggen" },
    errors: {
      address: "Vul een geldig adres in, zoals naam@bedrijf.nl.",
      passwordEmpty: "Vul je wachtwoord in.",
      passwordShort: "Kies minimaal 8 tekens.",
      wrong: "Wachtwoord klopt niet. Probeer het opnieuw.",
      wrongCode: "Code klopt niet. Controleer de cijfers of vraag een nieuwe aan.",
      locked: (m) => `Account vergrendeld na te veel pogingen. Probeer het over ${m} min opnieuw.`,
      tooMany: "Te veel pogingen. Wacht even en probeer het opnieuw.",
      offline: "Geen verbinding. Controleer je netwerk en probeer het opnieuw.",
      expired: "Je sessie is verlopen. Log opnieuw in.",
    },
  },
  en: {
    email: "Email address",
    password: "Password",
    name: "Name",
    code: "Code",
    digit: (n, total) => `Digit ${n} of ${total}`,
    showPassword: "Show password",
    hidePassword: "Hide password",
    capsLock: "Caps Lock is on",
    strength: ["Too short", "Weak", "Fair", "Good", "Strong"],
    strengthName: "Strength",
    or: "or",
    withGoogle: "Continue with Google",
    withMicrosoft: "Continue with Microsoft",
    withApple: "Continue with Apple",
    withPasskey: "Sign in with passkey",
    withLink: "Send sign-in link",
    resendIn: (s) => `Resend in ${s} s`,
    resend: "Resend",
    resent: "Sent",
    changeAddress: "Other address",
    openMail: "Open mail",
    welcomeBack: (name) => `Welcome back, ${name}`,
    signingIn: "Signing you in",
    stageCount: (n, total) => `${n} of ${total}`,
    stagePause: "Pause slideshow",
    stagePlay: "Play slideshow",
    stageSlide: "Slide",
    skipIntro: "Skip",
    signIn: { title: "Sign in", lead: "Welcome back. Sign in to carry on.", primary: "Sign in", forgot: "Forgot password", create: "Create account", noAccount: "No account yet?" },
    signUp: { title: "Create account", lead: "An account takes a minute. You can start right away.", primary: "Create account", haveAccount: "Have an account?", signIn: "Sign in", hint: "At least 8 characters" },
    forgot: { title: "Forgot password", lead: "Enter your address. You get a link to choose a new password.", primary: "Send link", back: "Back to sign in" },
    notice: { title: "Check your mail", lead: (a) => ["We sent a link to ", a, ". Open it on this device to carry on."], hint: "Nothing yet? Check your spam folder too.", code: "Enter code" },
    otp: { title: "Enter your code", lead: (a) => ["Six digits, sent to ", a, "."], primary: "Check code", back: "Back to sign in" },
    errors: {
      address: "Enter a valid address, like name@company.com.",
      passwordEmpty: "Enter your password.",
      passwordShort: "Choose at least 8 characters.",
      wrong: "Password is wrong. Try again.",
      wrongCode: "Code is wrong. Check the digits or ask for a new one.",
      locked: (m) => `Account locked after too many tries. Try again in ${m} min.`,
      tooMany: "Too many tries. Wait a moment and try again.",
      offline: "No connection. Check your network and try again.",
      expired: "Your session has expired. Sign in again.",
    },
  },
};

/** A plain address check: something, an at sign, a domain with a dot. The server has the last word. */
export const isAddress = (v: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/** A password score from 0 (too short) to 4 (strong): length and variety, nothing the person has to decode. */
export function passwordScore(pw: string): 0 | 1 | 2 | 3 | 4 {
  if (pw.length < 8) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  const long = pw.length >= 12 ? 1 : 0;
  const longer = pw.length >= 16 ? 1 : 0;
  return Math.min(4, Math.max(1, kinds - 1 + long + longer)) as 1 | 2 | 3 | 4;
}
