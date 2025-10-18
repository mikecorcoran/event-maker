import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Event Maker MCP',
  description: 'Microsoft 365 calendar MCP server and Next.js dashboard'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
