import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "HitBoy AI Lab",
  description: "A local-first WebGPU AI playground for text, code, image generation and browser-composited video."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
