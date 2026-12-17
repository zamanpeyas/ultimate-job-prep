import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        id="pwa-install-btn"
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 px-2.5 py-1 bg-primary hover:bg-primary-hover text-white rounded-full border border-primary/80 cursor-pointer transition-all duration-200 shadow-2xs shrink-0"
        title="Install Ultimate Job Prep on your device"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="text-[11px] font-bold select-none whitespace-nowrap">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          id="pwa-ios-install-btn"
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-[#192721] text-text-primary dark:text-[#ECF3EE] rounded-full border border-border dark:border-[#25372F] hover:border-primary/40 cursor-pointer transition-all duration-200 shadow-2xs shrink-0"
          title="Install on iOS"
        >
          <Smartphone className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-[11px] font-bold select-none whitespace-nowrap">Install</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#192721] border border-border dark:border-[#25372F] p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-text-primary dark:text-[#ECF3EE]">
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-text-secondary hover:bg-secondary dark:hover:bg-[#20322A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-text-secondary dark:text-[#95AA9E] leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-primary hover:bg-primary-hover text-white py-2 text-xs font-bold cursor-pointer transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
