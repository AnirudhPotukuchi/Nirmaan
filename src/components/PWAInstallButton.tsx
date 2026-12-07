import { useState } from 'react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

export function PWAInstallButton({
  variant = 'header',
}: {
  variant?: 'header' | 'sidebar' | 'signin';
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
    } else {
      setShowGuide(true);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const buttonClasses =
    variant === 'sidebar'
      ? 'w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-emerald-100 bg-emerald-800/70 hover:bg-emerald-800 border border-emerald-700/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap'
      : variant === 'signin'
      ? 'inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{isInstallable ? 'Install Android App' : 'Get Mobile App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="bg-white border border-[#D4E2DA] rounded-xl w-full max-w-md overflow-hidden shadow-lg">
            <div className="bg-[#092E26] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Smartphone
                  className="w-4 h-4 text-emerald-300"
                  aria-hidden="true"
                />
                <h3
                  id="pwa-guide-title"
                  className="font-display text-base font-semibold"
                >
                  Install Nirmaan One on Android
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1.5 text-emerald-200 hover:text-white rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-slate-700">
              {isIOS ? (
                <div className="space-y-2">
                  <p className="font-medium text-slate-900">
                    Install on iPhone or iPad (Safari):
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 leading-relaxed">
                    <li>Open this app URL directly in Safari.</li>
                    <li>
                      Tap the <strong>Share</strong> icon in the bottom toolbar.
                    </li>
                    <li>
                      Scroll down and select{' '}
                      <strong>Add to Home Screen</strong>.
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="font-medium text-slate-900">
                    Install directly on Android (Chrome / Edge):
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 leading-relaxed">
                    <li>
                      Open the app link below directly in{' '}
                      <strong>Google Chrome</strong> on your Android phone (outside preview frames).
                    </li>
                    <li>
                      Tap the <strong>Install Android App</strong> banner or Chrome menu (⋮) →{' '}
                      <strong>Install app</strong> / <strong>Add to Home screen</strong>.
                    </li>
                    <li>
                      Nirmaan One launches full-screen from your Android launcher with offline caching.
                    </li>
                  </ol>
                </div>
              )}

              <div className="p-3 rounded-lg bg-[#F2F7F4] border border-[#D4E2DA] flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-700 truncate">
                  {typeof window !== 'undefined' ? window.location.origin : ''}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-900 bg-white border border-[#D4E2DA] hover:bg-emerald-50 rounded-md cursor-pointer shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#092E26] hover:bg-[#0D4035] rounded-lg cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
