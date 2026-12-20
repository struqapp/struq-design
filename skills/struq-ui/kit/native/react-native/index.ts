// struq-ui native kit (React Native): index.ts
// The public surface of the React Native starter kit (D-270). Import from here.

export { Button, IconButton, MIN_TARGET, type ButtonProps, type IconButtonProps } from "./Button";
export { ConfirmHeavyHost, ConfirmTakeover, TAKEOVER_ITEMS, confirmHeavy, type ConfirmHeavyOptions, type ConfirmTakeoverProps } from "./ConfirmTakeover";
export { Meter, Spark, type MeterGood, type MeterProps, type SparkProps } from "./charts";
export { copy, dismissLabel } from "./copy";
export { Icon, type IconProps, type IconSizeName } from "./glyphs";
export { haptic, hapticsEnabled, setHapticsEnabled, type HapticKind } from "./haptics";
export { HoldButton, type HoldButtonProps, type HoldLevel } from "./HoldButton";
export { KpiTile, type KpiDelta, type KpiTileProps } from "./KpiTile";
export { ListRow, type ListRowProps } from "./ListRow";
export { createRegistry, defaultRegistry, kitMeanings, type GlyphName, type Locale, type Meaning, type Registry, type Tone } from "./meanings";
export { monotonePath, monotoneSegments } from "./curve";
export { Panel, type PanelLink, type PanelProps } from "./Panel";
export { Sheet, type SheetDetent, type SheetProps } from "./Sheet";
export { StatusMark, toneColor, type StatusMarkProps } from "./StatusMark";
export { StruqThemeProvider, SurfaceProvider, mix, rem, useStruqTheme, useReduceMotionLive, useSurface, weightFor, weightStyle, type StruqTheme, type DensityName, type FontMode, type Scheme, type TextRole } from "./theme";
export { ToastHost, notify, setKeepNotificationsOpen, type ToastHostProps } from "./Toast";
export { AuthLayout, useKeyboardVisible, type AuthLayoutProps, type AuthMode } from "./AuthLayout";
export { AuthStage, STAGE_FAINT, SLIDE_SECONDS, type AuthBrand, type AuthSlide, type AuthStageProps, type AuthStageState, type AuthStageTile, type AuthStageVariant } from "./AuthStage";
export { AuthField, OtpField, PasswordField, PasswordMeter, type AuthFieldKind, type AuthFieldProps, type OtpFieldProps, type PasswordFieldProps } from "./AuthFields";
export { AuthBanner, AuthError, AuthOr, CheckMailNotice, SsoButtons, openMailApp, toAuthFailure, useCountdown, type AuthFailure, type CheckMailNoticeProps, type SsoProvider } from "./AuthParts";
export { AuthSuccess, CheckMailScreen, CodeScreen, ForgotPasswordScreen, SignInScreen, SignUpScreen, type AuthSuccessKind, type CheckMailScreenProps, type CodeScreenProps, type ForgotPasswordScreenProps, type SignInScreenProps, type SignUpScreenProps } from "./AuthScreens";
export { authCopy, isEmail, passwordLevel, type AuthFailureKind, type AuthStrings } from "./authCopy";
export { REVEAL, RevealLeave, RevealRise, RevealSource, RevealTarget, SignInReveal, type RevealPhase, type SignInRevealProps } from "./reveal";
