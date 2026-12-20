// struq-ui kit: components/auth/brands/BrandMarks.tsx
// Third-party brand marks for the SSO buttons (icons.md section 10): inline vector, never a CDN. Vendor colours stay in the
// asset, so each colour literal below carries its own canon-allow waiver (the one place a raw colour is allowed, nothing
// else is). The mono form paints in currentColor for dense rows; the colour form is for the button.

import type { SVGProps } from "react";

export type BrandId = "google" | "microsoft" | "apple";

type MarkProps = { colour?: boolean } & Omit<SVGProps<SVGSVGElement>, "children" | "width" | "height" | "viewBox" | "fill">;

const VENDOR = {
  googleBlue: "#4285F4", // canon-allow: raw-colour Google brand colour, part of the vendor asset (icons.md section 10)
  googleGreen: "#34A853", // canon-allow: raw-colour Google brand colour, part of the vendor asset (icons.md section 10)
  googleYellow: "#FBBC05", // canon-allow: raw-colour Google brand colour, part of the vendor asset (icons.md section 10)
  googleRed: "#EA4335", // canon-allow: raw-colour Google brand colour, part of the vendor asset (icons.md section 10)
  microsoftRed: "#F25022", // canon-allow: raw-colour Microsoft brand colour, part of the vendor asset (icons.md section 10)
  microsoftGreen: "#7FBA00", // canon-allow: raw-colour Microsoft brand colour, part of the vendor asset (icons.md section 10)
  microsoftBlue: "#00A4EF", // canon-allow: raw-colour Microsoft brand colour, part of the vendor asset (icons.md section 10)
  microsoftYellow: "#FFB900", // canon-allow: raw-colour Microsoft brand colour, part of the vendor asset (icons.md section 10)
} as const;

export function GoogleMark({ colour = true, ...rest }: MarkProps) {
  const c = (v: string) => (colour ? v : "currentColor");
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true" {...rest}>
      <path fill={c(VENDOR.googleBlue)} d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill={c(VENDOR.googleGreen)} d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill={c(VENDOR.googleYellow)} d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill={c(VENDOR.googleRed)} d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
    </svg>
  );
}

export function MicrosoftMark({ colour = true, ...rest }: MarkProps) {
  const c = (v: string) => (colour ? v : "currentColor");
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true" {...rest}>
      <path fill={c(VENDOR.microsoftRed)} d="M2 2h9.5v9.5H2z" />
      <path fill={c(VENDOR.microsoftGreen)} d="M12.5 2H22v9.5h-9.5z" />
      <path fill={c(VENDOR.microsoftBlue)} d="M2 12.5h9.5V22H2z" />
      <path fill={c(VENDOR.microsoftYellow)} d="M12.5 12.5H22V22h-9.5z" />
    </svg>
  );
}

/** Apple's mark is one colour by the vendor's own rule, so it paints in the ink of the control in both forms. */
export function AppleMark(props: Omit<MarkProps, "colour">) {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path fill="currentColor" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

export const BRAND_MARKS = { google: GoogleMark, microsoft: MicrosoftMark, apple: AppleMark } as const;
