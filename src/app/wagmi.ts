// This file sets up our "Web3" provider
import { http, createConfig } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';

// We are telling Wagmi that we want to support the "Base Sepolia" chain
// and that we want to allow "injected" wallets (like MetaMask)
export const config = createConfig({
  chains: [baseSepolia],
  connectors: [
    injected(), // This is the connector for MetaMask
  ],
  transports: {
    [baseSepolia.id]: http(), // This tells Wagmi how to talk to Base Sepolia
  },
});