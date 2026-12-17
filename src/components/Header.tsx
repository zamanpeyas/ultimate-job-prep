import React, { useState, useEffect } from 'react';
import { Sun, Moon, Menu, X } from 'lucide-react';
import appBookIcon from '../assets/images/app_book_icon_1787144206817.jpg';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
}

export default function Header({ onToggleSidebar, isSidebarOpen }: HeaderProps) {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme_mode') === 'dark';
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme_mode', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme_mode', 'light');
    }
  }, [isDarkMode]);

  return (
    <header className="print:hidden h-12 border-b border-border dark:border-[#25372F] bg-white/85 dark:bg-[#131E19]/90 backdrop-blur-md sticky top-0 z-40 flex items-center justify-between gap-2 px-3 sm:px-5 select-none shadow-2xs transition-colors">
      {/* Left: Mobile Menu Toggle & App Logo */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
        {onToggleSidebar && (
          <button
            id="mobile-sidebar-toggle"
            onClick={onToggleSidebar}
            className="md:hidden shrink-0 p-1.5 rounded-lg border border-border dark:border-[#25372F] bg-white dark:bg-[#192721] text-text-primary dark:text-[#ECF3EE] hover:bg-secondary dark:hover:bg-[#20322A] cursor-pointer shadow-2xs transition-colors"
            title="Toggle Menu"
            aria-label="Toggle navigation menu"
          >
            {isSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        )}

        <div className="w-7 h-7 rounded-lg overflow-hidden border border-border dark:border-[#25372F] shadow-2xs flex items-center justify-center bg-secondary dark:bg-[#192721] shrink-0">
          <img src={appBookIcon} alt="Ultimate Job Prep" className="w-full h-full object-cover" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xs sm:text-sm md:text-base font-black tracking-tight text-text-primary dark:text-[#ECF3EE] leading-tight truncate">
            Ultimate Job Prep
          </h1>
          <p className="text-[7px] sm:text-[8px] text-text-secondary dark:text-[#95AA9E] font-mono tracking-wider uppercase hidden sm:block truncate">
            Vocabulary & Study Engine
          </p>
        </div>
      </div>

      {/* Right: PWA Install & Dark/Light Mode Switch */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <PWAInstallButton />
        <button
          id="theme-toggle-btn"
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#192721] text-text-primary dark:text-[#ECF3EE] rounded-full border border-border dark:border-[#25372F] hover:border-primary/40 dark:hover:border-emerald-600/50 cursor-pointer transition-all duration-200 shadow-2xs group"
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme mode"
        >
          <span className="flex items-center justify-center">
            {isDarkMode ? (
              <Moon className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400/20" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            )}
          </span>
          <span className="text-[11px] font-bold select-none text-text-primary dark:text-[#ECF3EE] hidden sm:inline">
            {isDarkMode ? 'Dark' : 'Light'}
          </span>
        </button>
      </div>
    </header>
  );
}
