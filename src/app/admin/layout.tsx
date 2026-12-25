import type { Metadata, Viewport } from "next";
import PwaRegister from "@/components/admin/PwaRegister";

// Only the Books (/admin) are installable as an app; the public website stays a normal site.
export const metadata: Metadata = {
	manifest: "/books.webmanifest",
	applicationName: "KelightElectrical Books",
	appleWebApp: { capable: true, title: "KE Books", statusBarStyle: "default" },
	icons: { apple: "/icons/apple-touch-icon.png" },
	formatDetection: { telephone: false },
};

export const viewport: Viewport = {
	themeColor: "#2563eb",
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
	return (
		<>
			{children}
			<PwaRegister />
		</>
	);
}
