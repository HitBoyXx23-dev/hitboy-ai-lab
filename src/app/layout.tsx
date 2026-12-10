import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "HitBoy AI Lab",
  description: "A multi-model playground for text, code, images and video."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
