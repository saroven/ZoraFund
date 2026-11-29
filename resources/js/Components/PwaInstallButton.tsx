import { useEffect, useState } from 'react';
import { MonitorDown, Share, MoreVertical, X, CheckCircle2 } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
    interface Window {
        __zorafundInstallPrompt?: BeforeInstallPromptEvent | null;
    }
}

export default function PwaInstallButton({
    variant = 'button',
    className = '',
}: {
    variant?: 'button' | 'primary' | 'link';
    className?: string;
}) {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [isInstalled, setIsInstalled] = useState(false);
    const [showGuide, setShowGuide] = useState(false);
    const [isIos, setIsIos] = useState(false);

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
        setIsIos(/iPad|iPhone|iPod/.test(ua) && !(window as { MSStream?: unknown }).MSStream);

        if (window.__zorafundInstallPrompt) {
            setDeferredPrompt(window.__zorafundInstallPrompt);
        }

        const syncPrompt = () => {
            if (window.__zorafundInstallPrompt) {
                setDeferredPrompt(window.__zorafundInstallPrompt);
            }
        };

        const onBeforeInstall = (e: Event) => {
            e.preventDefault();
            window.__zorafundInstallPrompt = e as BeforeInstallPromptEvent;
            setDeferredPrompt(e as BeforeInstallPromptEvent);
        };

        const onAppInstalled = () => {
            setIsInstalled(true);
            setDeferredPrompt(null);
            window.__zorafundInstallPrompt = null;
            setShowGuide(false);
        };

        window.addEventListener('zorafund:installprompt', syncPrompt);
        window.addEventListener('beforeinstallprompt', onBeforeInstall);
        window.addEventListener('appinstalled', onAppInstalled);

        return () => {
            window.removeEventListener('zorafund:installprompt', syncPrompt);
            window.removeEventListener('beforeinstallprompt', onBeforeInstall);
            window.removeEventListener('appinstalled', onAppInstalled);
        };
    }, []);

    if (isInstalled) {
        if (variant === 'link') return null;
        return (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-700 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200">
                <CheckCircle2 className="h-4 w-4" />
                <span>App Installed</span>
            </span>
        );
    }

    const handleClick = async () => {
        const promptEvent = deferredPrompt ?? window.__zorafundInstallPrompt;
        if (promptEvent) {
            await promptEvent.prompt();
            const choice = await promptEvent.userChoice;
            if (choice.outcome === 'accepted') {
                setDeferredPrompt(null);
                window.__zorafundInstallPrompt = null;
            }
            return;
        }
        setShowGuide(true);
    };

    const trigger =
        variant === 'link' ? (
            <button
                type="button"
                onClick={handleClick}
                className={`hover:text-slate-900 transition-colors inline-flex items-center gap-1.5 font-medium cursor-pointer ${className}`}
            >
                <MonitorDown className="h-3.5 w-3.5" />
                <span>Install Web App</span>
            </button>
        ) : (
            <button
                type="button"
                onClick={handleClick}
                className={`${variant === 'primary' ? 'btn-editorial-primary' : 'btn-editorial-outline'} w-full sm:w-auto cursor-pointer ${className}`}
            >
                <MonitorDown className="h-4 w-4" />
                <span>Install Web App</span>
            </button>
        );

    return (
        <>
            {trigger}

            {showGuide && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
                    onClick={() => setShowGuide(false)}
                >
                    <div
                        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4 text-left"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">
                                    INSTALL WEB APP
                                </span>
                                <h3 className="font-serif text-xl font-normal text-slate-900 mt-0.5">
                                    Add ZoraFund to your device
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowGuide(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                                aria-label="Close install instructions"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {isIos ? (
                            <ol className="space-y-2.5 text-xs text-slate-700 font-sans list-decimal list-inside">
                                <li>
                                    Tap the <Share className="inline h-3.5 w-3.5 mx-0.5 text-slate-900" /> <strong>Share</strong> button in Safari&apos;s toolbar.
                                </li>
                                <li>
                                    Scroll down and tap <strong>Add to Home Screen</strong>.
                                </li>
                                <li>Tap <strong>Add</strong> in the top-right corner.</li>
                            </ol>
                        ) : (
                            <ol className="space-y-2.5 text-xs text-slate-700 font-sans list-decimal list-inside">
                                <li>
                                    In Chrome or Edge, look for the <strong>Install</strong> icon in the address bar, or open the browser menu (<MoreVertical className="inline h-3.5 w-3.5 text-slate-900" />).
                                </li>
                                <li>
                                    Select <strong>Install ZoraFund</strong> or <strong>Add to Home screen</strong>.
                                </li>
                                <li>Confirm to launch ZoraFund in its own app window.</li>
                            </ol>
                        )}

                        <div className="pt-2 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setShowGuide(false)}
                                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-mono font-bold hover:bg-slate-800 cursor-pointer"
                            >
                                Got it
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
