// "use client" is still required for hooks
"use client";

// We need the QueryClient and its provider
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// We import the Wagmi provider and our new config file
import { WagmiProvider } from 'wagmi';
import { config } from './wagmi'; // Look in the CURRENT folder

// This is the standard Next.js layout stuff
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

// We create a new "client" for our query cache
const queryClient = new QueryClient();

export default function RootLayout({
  children,
}: Readonly<{
  // --- THIS IS THE FIXED LINE ---
  children: React.ReactNode; 
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {/*
          This is the final, correct wrapper hierarchy.
        */}
        <QueryClientProvider client={queryClient}>
          <WagmiProvider config={config}>
            {children}
          </WagmiProvider>
        </QueryClientProvider>
      </body>
    </html>
  );
}