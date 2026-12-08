import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	title: "Recovery Journal",
	description: "A private daily journal with a 0-10 score and photo or video.",
	icons: { apple: "/icons/icon-180.png" },
	appleWebApp: { capable: true, title: "Journal" },
};

export const viewport: Viewport = { themeColor: "#2f6f5e" };

export default function RootLayout({ children }: LayoutProps<"/">) {
	return (
		<html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
			<body>{children}</body>
		</html>
	);
}
