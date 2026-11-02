import type { Metadata, Viewport } from "next";
import { DM_Sans, JetBrains_Mono, Lora } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { site } from "@/lib/site";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Lora({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.portfolio }],
  creator: site.name,
  publisher: site.name,
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    title: site.title,
    description: site.description,
    url: "/",
    siteName: site.name,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${site.name} blog` }],
  },
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description: site.description,
    images: ["/opengraph-image"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#080b09",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#22c55e",
          colorBackground: "#101612",
          colorText: "#f1f5f9",
          colorTextSecondary: "#cbd5e1",
          colorNeutral: "#cbd5e1",
          colorInputBackground: "#080b09",
          colorInputText: "#f8fafc",
        },
        elements: {
          modalBackdrop: "bg-black/80 backdrop-blur-sm",
          modalContent: "bg-transparent",
          card: "!border !border-white/15 !bg-[#101612] !shadow-2xl",
          headerTitle: "!text-slate-50",
          headerSubtitle: "!text-slate-300",
          formFieldLabel: "!text-slate-200",
          formFieldInput: "!border-white/20 !bg-[#080b09] !text-slate-50 placeholder:!text-slate-500 focus:!border-green-400",
          formFieldHintText: "!text-slate-400",
          formFieldErrorText: "!text-rose-300",
          formButtonPrimary: "!bg-green-600 !text-white hover:!bg-green-500",
          socialButtonsBlockButton: "!border-white/15 !bg-white/[0.06] !text-slate-100 hover:!bg-white/[0.1]",
          socialButtonsBlockButtonText: "!text-slate-100",
          dividerLine: "!bg-white/15",
          dividerText: "!text-slate-400",
          footerActionText: "!text-slate-300",
          footerActionLink: "!text-green-400 hover:!text-green-300",
          identityPreviewText: "!text-slate-100",
          identityPreviewEditButton: "!text-green-400 hover:!text-green-300",
          formFieldAction: "!text-green-400 hover:!text-green-300",
        },
      }}
    >
      <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
        <body className="flex min-h-dvh flex-col">
          <a href="#main-content" className="skip-link">Skip to content</a>
          <Navbar />
          <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>
          <Footer />
        </body>
      </html>
    </ClerkProvider>
  );
}
