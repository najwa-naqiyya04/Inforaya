import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { InfoRayaMark } from './Navbar';

export function Footer() {
  const { navigate } = useRouter();
  const { resetDemoData } = useApp();

  return (
    <footer className="border-t border-white/15 bg-[#0F0F0F] text-white">
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <InfoRayaMark light />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-300">
              InfoRaya is a Civic Awareness &amp; Public Access Platform built to help people
              understand public actions, monitor reported area impacts, explore alternative routes,
              and check public facility accessibility.
            </p>
            <p className="mt-5 rounded-md border border-white/15 bg-white/5 px-4 py-3 text-xs leading-relaxed text-neutral-300">
              <strong className="font-semibold text-white">Prototype Note:</strong> Jakarta civic
              scenario records in this preview are simulated interface data and do not represent
              live operational feeds.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm font-medium text-neutral-300">
              <li>
                <a
                  href="/beranda"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/beranda');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Beranda
                </a>
              </li>
              <li>
                <a
                  href="/peta"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/peta');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Situation Map
                </a>
              </li>
              <li>
                <a
                  href="/ringkasan"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/ringkasan');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Situation Briefs
                </a>
              </li>
              <li>
                <a
                  href="/rute"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/rute');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Alternative Routes
                </a>
              </li>
              <li>
                <a
                  href="/fasilitas"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/fasilitas');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Public Facilities
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm font-medium text-neutral-300">
              <li>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/', { hash: 'hero' });
                  }}
                  className="hover:text-white transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="/#about"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/', { hash: 'about' });
                  }}
                  className="hover:text-white transition-colors"
                >
                  About InfoRaya
                </a>
              </li>
              <li>
                <a
                  href="/komunitas"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/komunitas');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Community Reports
                </a>
              </li>
              <li>
                <a
                  href="/notifikasi"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/notifikasi');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Impact Alerts
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Account &amp; Demo
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm font-medium text-neutral-300">
              <li>
                <a
                  href="/masuk"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/masuk');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Sign In to InfoRaya
                </a>
              </li>
              <li>
                <a
                  href="/daftar"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/daftar');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Create Resident Account
                </a>
              </li>
              <li>
                <a
                  href="/admin"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/admin');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Moderation Panel
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="text-left text-white underline decoration-[#E60012] decoration-2 underline-offset-4 hover:text-neutral-200 transition-colors"
                >
                  Reset Preferensi Lokasi
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/15 pt-6 text-xs text-neutral-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 InfoRaya. Civic Awareness &amp; Public Access Platform.</p>
          <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
            SDG 16 · Smart Governance &amp; Public Service
          </p>
        </div>
      </div>
    </footer>
  );
}
