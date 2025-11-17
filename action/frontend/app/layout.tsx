import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "ClimateWitness · Proof of Weather",
  description:
    "极端天气见证存证 dApp：本地使用 FHEVM Mock，测试网使用 Relayer SDK，与 ClimateWitness 合约加密交互。",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
