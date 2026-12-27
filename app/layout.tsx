import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";
import "./ui.css";
import "./saas.css";

const name = process.env.NEXT_PUBLIC_APP_NAME ?? "InterviewPilot";
const description =
  "Practice your next interview out loud. An AI interviewer asks role specific questions, listens to your answers and sends back a scorecard.";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${name}: practice interviews out loud`, template: `%s | ${name}` },
  description,
  openGraph: { title: `${name}: practice interviews out loud`, description, type: "website", siteName: name },
  twitter: { card: "summary_large_image", title: `${name}: practice interviews out loud`, description },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const theme = (await cookies()).get("ip-theme")?.value === "dark" ? "dark" : "light";
  return (
    <html lang="en" data-theme={theme}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- this rule targets the Pages Router; the App Router root layout is the right place */}
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
