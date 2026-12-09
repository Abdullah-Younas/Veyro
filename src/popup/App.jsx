import React from 'react';
import { BRAND } from '../shared/brand.js';

// Milestone 1 shell: proves the popup builds and loads inside the extension.
// The real dashboard, analyzer and settings screens arrive in Milestone 3.
export default function App() {
  return (
    <main className="flex min-h-[560px] flex-col gap-4 p-5">
      <header className="border-b border-ink-700 pb-4">
        <h1 className="text-base font-semibold tracking-tight">{BRAND.name}</h1>
        <p className="mt-1 text-xs text-sand-500">{BRAND.tagline}</p>
      </header>
      <section className="rounded-lg border border-ink-700 bg-ink-800 p-4">
        <p className="text-xs text-sand-300">
          Project foundation is in place. The analysis engine, analyzer
          screen and settings are built in the following milestones.
        </p>
      </section>
    </main>
  );
}
