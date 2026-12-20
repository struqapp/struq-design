// struq-ui kit: components/auth/index.ts
// The auth screens of D-271 to D-274: layouts, the stage, the form parts and the sign-in reveal. Import from the kit's
// components/index.ts, never from a file here.

export { AuthLayout, type AuthLayoutProps } from "./AuthLayout";
export { AuthStage, estimateTileWidth, type AuthSlide, type AuthStageProps, type StageAnswer, type StageVariant } from "./AuthStage";
export { AuthBanner, AuthForm, AuthLink, AuthSwitch, type AuthBannerMeaning, type AuthFormProps } from "./AuthForm";
export { PasswordField, type PasswordFieldProps } from "./PasswordField";
export { PasswordMeter } from "./PasswordMeter";
export { OtpField, type OtpFieldProps } from "./OtpField";
export { AuthDivider, SignInLinkButton, PasskeyButton, SsoButtons, type SsoButtonsProps, type SsoProvider } from "./SsoButtons";
export { ResendLink, type ResendLinkProps } from "./ResendLink";
export { AuthNotice, type AuthNoticeProps } from "./AuthNotice";
export { AuthSuccess, type AuthSuccessProps } from "./AuthSuccess";
export { SignInReveal, type SignInRevealProps } from "./SignInReveal";
export { REVEAL, clearReveal, consumeReveal, markRevealPending, playSignInReveal, type RevealHandle } from "./reveal";
export { authCopy, isAddress, passwordScore } from "./copy";
export { stageTiles } from "./stageData";
