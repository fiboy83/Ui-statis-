'use client';

import { PrivyProvider } from '@privy-io/react-auth';
import { defineChain } from 'viem';
import { useState, useEffect } from 'react';

export const pharosTestnet = defineChain({
  id: 688689,
  name: 'Pharos Atlantic Testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'PHAROS',
    symbol: 'PHRS',
  },
  rpcUrls: {
    default: {
      http: [process.env.NEXT_PUBLIC_RPC_URL || 'https://atlantic.dplabs-internal.com'],
    },
  },
  blockExplorers: {
    default: { name: 'Pharos Scan', url: 'https://pharos-testnet.socialscan.io' },
  },
  testnet: true,
});

export function PrivyClientProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const privyAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;

  if (!privyAppId || privyAppId === 'YOUR_PRIVY_APP_ID') {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        backgroundColor: '#050505',
        color: 'white',
        fontFamily: 'monospace',
        padding: '2rem',
        textAlign: 'center',
      }}>
        <h1 style={{ fontSize: '1.5rem', color: '#f87171' }}>Privy App ID is not configured.</h1>
        <p style={{ marginTop: '1rem', color: '#cbd5e1' }}>Please set <code style={{ background: '#333', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>NEXT_PUBLIC_PRIVY_APP_ID</code> in your <code style={{ background: '#333', padding: '0.2rem 0.4rem', borderRadius: '4px' }}>.env</code> file.</p>
      </div>
    );
  }

  return (
    <PrivyProvider
      appId={privyAppId}
      config={{
        appearance: {
          theme: 'dark',
          accentColor: '#FFFFFF',
          showWalletLoginFirst: true,
        },
        loginMethods: ['wallet'],
        embeddedWallets: {
          createOnLogin: 'users-without-wallets',
        },
        defaultChain: pharosTestnet,
        supportedChains: [pharosTestnet],
      }}
    >
      {children}
    </PrivyProvider>
  );
}
