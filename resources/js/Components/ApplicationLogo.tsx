import { Link } from '@inertiajs/react';

interface ApplicationLogoProps {
    href?: string;
    onClick?: () => void;
    theme?: 'dark' | 'light'; // dark = dark text/icon bg, light = light text/icon bg
    size?: 'sm' | 'md' | 'lg' | 'xl';
    showSubtitle?: boolean;
    interactive?: boolean; // hover scale effects & focus rings
    className?: string; // extra wrapper classes
}

export default function ApplicationLogo({
    href = '/',
    onClick,
    theme = 'dark',
    size = 'md',
    showSubtitle = false,
    interactive = false,
    className = ''
}: ApplicationLogoProps) {
    
    // 1. Resolve Theme
    const isDark = theme === 'dark';
    const iconColor = isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900';
    const titleColor = isDark ? 'text-slate-900' : 'text-white';
    const subtitleColor = isDark ? 'text-slate-500' : 'text-slate-400';

    // 2. Resolve Size
    let gap = 'gap-3';
    let iconSize = 'h-8 w-8 text-lg';
    let titleSize = 'text-lg';
    let subtitleSize = 'text-[9px]';

    switch (size) {
        case 'sm': // AppLayout
            gap = 'gap-2';
            iconSize = 'h-8 w-8 text-sm';
            titleSize = 'text-base';
            break;
        case 'md': // SidebarDock, Guest Mobile
            gap = 'gap-3';
            iconSize = 'h-8 w-8 text-lg';
            titleSize = 'text-lg';
            subtitleSize = 'text-[9px]';
            break;
        case 'lg': // Navbar
            gap = 'gap-3';
            iconSize = 'h-8 w-8 text-lg';
            titleSize = 'text-xl';
            break;
        case 'xl': // Guest Desktop
            gap = 'gap-3';
            iconSize = 'h-9 w-9 text-lg';
            titleSize = 'text-xl';
            subtitleSize = 'text-[10px]';
            break;
    }

    // 3. Resolve Interactive (focus ring always; scale animation only when interactive)
    const interactiveWrapper =
        'group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs';
        
    const interactiveIcon = interactive ? 'transition-transform group-hover:scale-105' : '';

    return (
        <Link 
            href={href} 
            onClick={onClick} 
            className={`flex items-center ${gap} ${interactiveWrapper} ${className}`.trim()}
            aria-label="ZoraFund Home"
        >
            <div className={`font-serif font-bold flex items-center justify-center rounded-xs tracking-tighter ${iconColor} ${iconSize} ${interactiveIcon}`.trim()}>
                Z
            </div>
            {showSubtitle ? (
                <div>
                    <span className={`font-serif font-bold tracking-tight block ${titleColor} ${titleSize}`}>
                        ZoraFund
                    </span>
                    <span className={`font-mono tracking-widest uppercase block ${subtitleColor} ${subtitleSize}`}>
                        Personal Wealth Command Center
                    </span>
                </div>
            ) : (
                <span className={`font-serif font-bold tracking-tight ${titleColor} ${titleSize}`}>
                    ZoraFund
                </span>
            )}
        </Link>
    );
}
