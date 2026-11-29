import { useEffect, useState } from 'react';
import { MonitorDown, Share } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function PwaInstallButton({
    variant = 'button',
}: {
    variant?: 'button' | 'link';
}) {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [isInstalled, setIsInstalled] = useState(false);
    const [isIosSafari, setIsIosSafari] = useState(false);
    const [showIosTip, setShowIosTip] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const standalone =
            window.matchMedia('(display-mode: standalone)').matches ||
            (window.navigator as { standalone?: boolean }).standalone === true;
        if (standalone) {
            setIsInstalled(true);
            return;
        }

        const ua = window.navigator.userAgent;
        const ios = /iPad|iPhone|iPod/.test(ua) && !(window as { MSStream?: unknown }).MSStream;
        const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
        if (ios && safari) {
            setIsIosSafari(true);
        }

        const onBeforeInstall = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e as BeforeInstallPromptEvent);
        };
        const onAppInstalled = () => {
            setIsInstalled(true);
            setDeferredPrompt(null);
        };

        window.addEventListener('beforeinstallprompt', onBeforeInstall);
        window.addEventListener('appinstalled', onAppInstalled);
        return () => {
            window.removeEventListener('beforeinstallprompt', onBeforeInstall);
            window.removeEventListener('appinstalled', onAppInstalled);
        };
    }, []);

    if (isInstalled || (!deferredPrompt && !isIosSafari)) {
        return null;
    }

    const handleClick = async () => {
        if (deferredPrompt) {
            await deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            if (choice.outcome === 'accepted') {
                setDeferredPrompt(null);
            }
            return;
        }
        if (isIosSafari) {
            setShowIosTip((prev) => !prev);
        }
    };

    if (variant === 'link') {
        return (
            <button
                type="button"
                onClick={handleClick}
                className="hover:text-slate-900 transition-colors inline-flex items-center gap-1.5 font-medium cursor-pointer"
            >
                <MonitorDown className="h-3.5 w-3.5" />
                <span>Install Web App</span>
            </button>
        );
    }

    return (
        <div className="relative inline-flex">
            <button
                type="button"
                onClick={handleClick}
                className="btn-editorial-outline w-full sm:w-auto cursor-pointer"
            >
                <MonitorDown className="h-4 w-4 text-slate-600" />
                <span>Install Web App</span>
            </button>
            {showIosTip && (
                <div className="absolute left-0 top-full mt-2 z-20 w-64 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-lg font-sans">
                    Tap <Share className="inline h-3.5 w-3.5 mx-0.5 text-slate-900" /> <strong>Share</strong> in Safari, then choose <strong>Add to Home Screen</strong>.
                </div>
            )}
        </div>
    );
}
