// "use client" is still required for hooks
"use client";

import React, { useState, useEffect } from 'react';

// --- WAGMI IMPORTS ---
import { 
  useAccount, 
  useConnect, 
  useDisconnect,
  useWriteContract
} from 'wagmi';
import { injected } from 'wagmi/connectors';

// --- OUR CONTRACT'S ABI ---
import badgeContractABI from './abi';

// --- FARCASTER SDK IMPORT ---
// @ts-ignore
const sdkModule = require('@farcaster/miniapp-sdk');
// We get the SDK *instance* from the '.default' property
const miniApp = (sdkModule as any)?.default;
// --- END FARCASTER SDK IMPORT ---


// --- CONSTANTS ---
const CONTRACT_ADDRESS = '0xF1E00cae97689A6513F3371587e3C2c38f5C8289';


// --- Wallet Connect Component (No Changes) ---
function ConnectWalletButton() {
  const [isClient, setIsClient] = useState(false);
  useEffect(() => {
    setIsClient(true);
  }, []);

  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();

  if (!isClient) {
    return null; 
  }

  if (isConnected) {
    return (
      <div className="text-center">
        <p className="text-sm text-green-400 mb-2">
          Connected: {address?.slice(0, 6)}...{address?.slice(-4)}
        </p>
        <button
          onClick={() => disconnect()}
          className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
        >
          Disconnect
        </button>
      </div>
    );
  }
  return (
    <button
      onClick={() => connect({ connector: injected() })}
      className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded"
    >
      Connect Wallet
    </button>
  );
}


// --- This is our main Page component (Final Version) ---
export default function Page() {
  
  // --- STATE HOOKS ---
  const { isConnected, address } = useAccount();
  const { data: hash, error: mintError, isPending: isMinting, writeContract } = useWriteContract();
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [apiMessage, setApiMessage] = useState('');
  
  // --- FARCASTER USER STATE ---
  const [fcUser, setFcUser] = useState<any | null>(null);

  // --- FARCASTER SDK 'useEffect' ---
  // This runs once to load the Farcaster user data
  useEffect(() => {
    // Safety check: Don't run any code if the SDK object isn't ready.
    if (!miniApp) {
      console.error("SDK 'miniApp' object not found.");
      return;
    }

    // This handles the "race condition"
    if (miniApp.user) {
      console.log('Got user from initial state (synchronous):', miniApp.user);
      setFcUser(miniApp.user);
    }

    // This sets up the listener for future changes
    const userChangedCallback = (user: any) => {
      console.log('--- SUCCESS! User data received from SDK (listener):', user);
      setFcUser(user);
    };

    miniApp.addListener('user', userChangedCallback);

    return () => {
      miniApp.removeListener('user', userChangedCallback);
    };
  }, []); // The empty '[]' is correct here
  // --- END OF FARCASTER LOGIC ---


  // This is our main function to call the API
  async function handleCheckIn(habit: string) {
    // --- FINAL CHECKS ---
    if (!isConnected || !address) {
      alert("Please connect your wallet first!");
      return;
    }
    // We now require a REAL Farcaster user to be loaded
    if (!fcUser) {
      // This is our test environment "hack"
      console.log("No Farcaster user found. Using fake FID 123 for testing.");
      // We'll allow the check-in to proceed with the fake FID
    }
    // --- END FINAL CHECKS ---

    setIsCheckingIn(true);
    setApiMessage('');
    
    // --- USING REAL FID (or fake one if not in Farcaster) ---
    const fidToUse = fcUser ? fcUser.fid : 123;
    console.log(`Calling API for FID ${fidToUse} and habit ${habit}...`);

    try {
      const response = await fetch('/api/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          fid: fidToUse, // Using the real Farcaster ID (or 123)
          habit: habit 
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong');
      }

      setApiMessage(`Success! Your new streak: ${data.streak}`);

      // --- THE FINAL CONNECTION ---
      if (data.eligibleToMint) {
        console.log(`Milestone hit! Minting badge ID: ${data.eligibleToMint}`);
        mintBadge(data.eligibleToMint);
      }
      // --- END OF FINAL CONNECTION ---

    } catch (error: any) {
      console.error("Error calling API: ", error);
      setApiMessage(`Error: ${error.message}`);
    }

    setIsCheckingIn(false);
  }

  // --- MINT FUNCTION (No changes) ---
  function mintBadge(badgeId: number) {
    if (!address) return; 
    console.log(`Calling smart contract to mint badge ${badgeId} for ${address}...`);
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: badgeContractABI,
      functionName: 'mintBadge',
      args: [
        address,
        BigInt(badgeId),
        1n,
      ],
    });
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-24">
      <div className="w-full max-w-md space-y-8">
        
        <h1 className="text-3xl font-bold text-center">
          Dopamine Socials
        </h1>
        
        {/* --- ADDING THE WELCOME MESSAGE BACK --- */}
        <p className="text-lg text-gray-400 text-center">
          Welcome, {fcUser ? fcUser.displayName : '[Loading Farcaster User...]'}!
        </p>
        
        <div className="flex justify-center">
          <ConnectWalletButton />
        </div>

        {/* --- HABIT LIST (Updated) --- */}
        <div className="space-y-4">
          <div className="bg-gray-800 p-4 rounded-lg flex justify-between items-center">
            <span className="text-lg">🏋️ Gym</span>
            <button
              onClick={() => handleCheckIn('gym')}
              // --- NEW DISABLED LOGIC ---
              // Button is disabled until the Farcaster user loads
              disabled={!fcUser || isCheckingIn || isMinting}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
            >
              {isCheckingIn ? "Checking..." : (isMinting ? "Minting..." : "Check In")}
            </button>
          </div>
          <div className="bg-gray-800 p-4 rounded-lg flex justify-between items-center">
            <span className="text-lg">📚 Study</span>
            <button
              onClick={() => handleCheckIn('study')}
              // --- NEW DISABLED LOGIC ---
              disabled={!fcUser || isCheckingIn || isMinting}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
            >
              {isCheckingIn ? "Checking..." : (isMinting ? "Minting..." : "Check In")}
            </button>
          </div>
        </div>

        {/* --- MESSAGE AREA (No changes) --- */}
        {apiMessage && (
          <div className="text-center text-green-400">
            <p>{apiMessage}</p>
          </div>
        )}
        {hash && (
          <div className="text-center text-green-400">
            <p>Mint Transaction Sent!</p>
            <a 
              href={`https://sepolia.basescan.org/tx/${hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              View on Basescan
            </a>
          </div>
        )}
        {mintError && (
          <div className="text-center text-red-400 p-4 bg-red-900/20 rounded-lg">
            <p> **Mint Error:** {mintError.message} </p>
          </div>
        )}

      </div>
    </main>
  );
}