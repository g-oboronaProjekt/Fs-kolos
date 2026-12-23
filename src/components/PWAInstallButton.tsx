import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        onClick={handleClick}
        className={`flex items-center justify-center gap-2 rounded-xl border font-semibold transition-colors ${
          compact
            ? 'px-3.5 py-2 text-xs bg-emerald-700/90 hover:bg-emerald-600 border-emerald-500/60 text-white'
            : 'px-4 py-3 text-sm bg-emerald-700/90 hover:bg-emerald-600 border-emerald-500/60 text-white shadow-lg'
        }`}
        title="Встановити STAV 3D на телефон або ПК"
      >
        {isInstallable ? <Download className="w-4 h-4 shrink-0" /> : <Smartphone className="w-4 h-4 shrink-0" />}
        <span>{isInstallable ? 'Встановити додаток' : 'На телефон / APK'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl bg-stone-900 border border-stone-700 p-5 sm:p-6 shadow-2xl space-y-4 text-left">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-emerald-400 shrink-0" />
                <h3 className="font-display text-lg font-bold text-white">Встановлення STAV 3D на телефон</h3>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg hover:bg-stone-800 text-stone-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs leading-relaxed">
              Браузер не може сам зібрати підписаний файл <strong>.apk</strong>, але ви можете встановити гру як повноцінний додаток (на весь екран і з офлайн-кешем) або спакувати її в <strong>.apk</strong> через опубліковане посилання.
            </div>

            {isIOS ? (
              <div className="p-3.5 rounded-xl bg-stone-950 border border-stone-800 text-xs text-stone-200 space-y-1.5 leading-relaxed">
                <div className="font-semibold text-white">iPhone / iPad (Safari):</div>
                <div>1. Натисніть кнопку <strong>«Поділитися»</strong> унизу Safari.</div>
                <div>2. Оберіть <strong>«На початковий екран»</strong> → <strong>«Додати»</strong>.</div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-stone-950 border border-stone-800 text-xs text-stone-200 space-y-1.5 leading-relaxed">
                <div className="font-semibold text-emerald-300">
                  {isAndroid ? 'Швидке встановлення на Android (Chrome):' : 'Android / Chrome / Edge:'}
                </div>
                <div>1. Відкрийте опубліковане посилання гри в окремій вкладці браузера Chrome.</div>
                <div>2. Натисніть меню <strong>⋮</strong> (три крапки) → <strong>«Встановити додаток»</strong> або <strong>«Додати на головний екран»</strong>.</div>
                <div>3. На екрані зʼявиться іконка <strong>STAV 3D</strong> — гра запускатиметься на весь екран як APK і працюватиме офлайн.</div>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-stone-950 border border-stone-800 text-xs text-stone-300 space-y-1.5 leading-relaxed">
              <div className="font-semibold text-white">Якщо потрібен саме файл .apk:</div>
              <div>1. Опублікуйте гру та скопіюйте її HTTPS-посилання.</div>
              <div>2. Вставте це посилання на сервісі <strong>PWABuilder</strong> (безкоштовно пакує PWA у підписаний Android APK) або відкрийте папку <strong>/unity-project/</strong> у Unity Editor.</div>
            </div>

            <button
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition-colors"
            >
              Зрозуміло
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600/95 px-3 py-1.5 text-xs font-semibold text-stone-950 shadow-lg pointer-events-none">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Офлайн-режим — гра працює з кешу</span>
    </div>
  );
};
