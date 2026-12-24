import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Gagan AI Tutor — A little progress, every day", description: "A personal NEET learning companion for thoughtful explanations, practice and progress.", applicationName: "Gagan AI Tutor", manifest: "/manifest.webmanifest" };
export const viewport: Viewport = { themeColor: "#111119", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
