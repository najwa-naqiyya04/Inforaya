import React from 'react';
import { LandingSectionsBottom } from '../../components/landing/LandingSectionsBottom';
import { LandingSectionsTop } from '../../components/landing/LandingSectionsTop';

export function LandingPage() {
  return (
    <main>
      <LandingSectionsTop />
      <LandingSectionsBottom />
    </main>
  );
}
