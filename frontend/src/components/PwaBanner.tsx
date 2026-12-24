import { useEffect, useState } from 'react';
import { Close, CloudOffline, Download } from './Icons';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaBannerProps {
  isOnline: boolean;
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    setIsInstalled(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return { canInstall: Boolean(deferredPrompt) && !isInstalled, isInstalled, install };
}

export function PwaBanner({ isOnline }: PwaBannerProps) {
  const [dismissedOffline, setDismissedOffline] = useState(false);
  const { canInstall, install } = usePwaInstall();
  const [dismissedInstall, setDismissedInstall] = useState(false);

  if (!isOnline && !dismissedOffline) {
    return (
      <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-xs text-amber-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CloudOffline size={16} className="shrink-0" />
          <span>当前处于离线模式，正在浏览本地 PWA 缓存的官方数据集。</span>
        </div>
        <button
          onClick={() => setDismissedOffline(true)}
          className="text-amber-300/80 hover:text-amber-100 p-0.5 cursor-pointer"
          aria-label="关闭提示"
        >
          <Close size={15} />
        </button>
      </div>
    );
  }

  if (canInstall && !dismissedInstall) {
    return (
      <div className="bg-indigo-500/15 border-b border-indigo-500/30 px-4 py-2 text-xs text-indigo-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Download size={16} className="text-amber-400 shrink-0" />
          <span>可将「UBStats」安装到桌面/主屏幕，离线秒开浏览球员数据。</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={install}
            className="px-3 py-1 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition cursor-pointer"
          >
            立即安装
          </button>
          <button
            onClick={() => setDismissedInstall(true)}
            className="text-slate-400 hover:text-slate-200 p-0.5 cursor-pointer"
            aria-label="忽略安装提示"
          >
            <Close size={15} />
          </button>
        </div>
      </div>
    );
  }

  return null;
}
