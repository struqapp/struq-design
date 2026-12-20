// struq-ui native kit (React Native): AuthExample.tsx
// The auth flow end to end: sign in, sign up, forgotten password, "Check je mail", the code, and the reveal into the app's first
// screen. Fixture handlers stand in for the provider (Clerk, Supabase, your own API): each one resolves or throws an AuthError.
// It is typechecked with the kit, so it stays honest.

import { useState } from "react";
import { ScrollView, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  AuthError,
  CheckMailScreen,
  CodeScreen,
  StruqThemeProvider,
  ForgotPasswordScreen,
  KpiTile,
  Panel,
  RevealRise,
  RevealTarget,
  SignInReveal,
  SignInScreen,
  SignUpScreen,
  useStruqTheme,
  type AuthBrand,
} from "./index";

// What the stage shows: the app's own tiles from fixture data. The ids match the RevealTarget ids of the dashboard below.
const brand: AuthBrand = {
  appName: "Struq",
  promise: "Je werk, je cijfers en je volgende stap op een plek.",
  tiles: [
    { id: "open", label: "Openstaand", glyph: "receipt", value: "€ 14.200", spark: [3, 4, 4, 6, 5, 8, 9], caption: "12 facturen" },
    { id: "paid", label: "Betaald", glyph: "done", value: "27", spark: [2, 3, 5, 4, 6, 7, 8], caption: "deze maand" },
    { id: "tasks", label: "Taken", glyph: "check", value: "18", spark: [9, 8, 8, 6, 7, 5, 4], caption: "open" },
    { id: "hours", label: "Uren", glyph: "clock", value: "126", spark: [5, 6, 5, 7, 8, 8, 9], caption: "deze week" },
  ],
};

type Step = "signIn" | "signUp" | "forgot" | "mail" | "code";

function Dashboard() {
  const { c } = useStruqTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c["surface-0"] }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <RevealRise index={0}>
          <Panel title="Deze maand" glyph="analytics" meta="vs vorige maand">
            <RevealTarget id="open"><KpiTile label="Openstaand" glyph="receipt" value="€ 14.200" delta={{ text: "+3,0%", direction: "up", good: false }} spark={[3, 4, 4, 6, 5, 8, 9]} caption="12 facturen" /></RevealTarget>
            <RevealTarget id="paid"><KpiTile label="Betaald" glyph="done" value="27" spark={[2, 3, 5, 4, 6, 7, 8]} caption="deze maand" /></RevealTarget>
          </Panel>
        </RevealRise>
        <RevealRise index={1}>
          <Panel title="Vandaag" glyph="calendar">
            <RevealTarget id="tasks"><KpiTile label="Taken" glyph="check" value="18" spark={[9, 8, 8, 6, 7, 5, 4]} caption="open" /></RevealTarget>
          </Panel>
        </RevealRise>
      </ScrollView>
    </View>
  );
}

function Flow() {
  const [signedIn, setSignedIn] = useState(false);
  const [step, setStep] = useState<Step>("signIn");
  const [email, setEmail] = useState("");
  const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  const auth =
    step === "signUp" ? (
      <SignUpScreen brand={brand} showSuccess={false} onSignIn={() => setStep("signIn")} onSubmit={async (address) => { await wait(400); setEmail(address); setStep("mail"); }} />
    ) : step === "forgot" ? (
      <ForgotPasswordScreen brand={brand} defaultEmail={email} onBack={() => setStep("signIn")} onSubmit={async (address) => { await wait(400); setEmail(address); setStep("mail"); }} />
    ) : step === "mail" ? (
      <CheckMailScreen brand={brand} email={email} onResend={() => wait(400)} onChangeAddress={() => setStep("forgot")} onOpenMail={() => setStep("code")} />
    ) : step === "code" ? (
      <CodeScreen
        brand={brand}
        email={email}
        onResend={() => wait(400)}
        onChangeAddress={() => setStep("forgot")}
        onVerify={async (code) => {
          await wait(400);
          if (code !== "123456") throw new AuthError("wrong");
          setSignedIn(true);
        }}
      />
    ) : (
      <SignInScreen
        brand={brand}
        onForgot={() => setStep("forgot")}
        onSignUp={() => setStep("signUp")}
        onMagicLink={async (address) => { await wait(400); setEmail(address); setStep("mail"); }}
        onSubmit={async (address, password) => {
          await wait(400);
          if (password !== "correct horse battery") throw new AuthError("wrong");
          setEmail(address);
          setSignedIn(true);
        }}
      />
    );

  return (
    <SignInReveal signedIn={signedIn} auth={auth}>
      <Dashboard />
    </SignInReveal>
  );
}

export function AuthExampleApp() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StruqThemeProvider>
          <Flow />
        </StruqThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
