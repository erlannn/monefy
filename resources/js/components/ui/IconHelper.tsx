import React from 'react';
import * as LucideIcons from 'lucide-react';

interface IconHelperProps {
    name?: string | null;
    className?: string;
    size?: number;
}

export function IconHelper({ name, className = 'w-5 h-5', size = 20 }: IconHelperProps) {
    if (!name) {
        return <LucideIcons.Wallet className={className} size={size} />;
    }

    // Try direct icon lookup
    const IconComponent = (LucideIcons as unknown as Record<string, React.ElementType>)[name];

    if (IconComponent) {
        return <IconComponent className={className} size={size} />;
    }

    // Fallbacks based on common terms
    const lower = name.toLowerCase();
    if (lower.includes('bank') || lower.includes('landmark')) return <LucideIcons.Landmark className={className} size={size} />;
    if (lower.includes('gopay') || lower.includes('phone')) return <LucideIcons.Smartphone className={className} size={size} />;
    if (lower.includes('cash') || lower.includes('uang') || lower.includes('tunai')) return <LucideIcons.Banknote className={className} size={size} />;
    if (lower.includes('invest') || lower.includes('trend')) return <LucideIcons.TrendingUp className={className} size={size} />;
    if (lower.includes('food') || lower.includes('makan') || lower.includes('utensils')) return <LucideIcons.Utensils className={className} size={size} />;
    if (lower.includes('shop') || lower.includes('belanja')) return <LucideIcons.ShoppingBag className={className} size={size} />;
    if (lower.includes('bill') || lower.includes('listrik') || lower.includes('zap')) return <LucideIcons.Zap className={className} size={size} />;
    if (lower.includes('car') || lower.includes('transport')) return <LucideIcons.Car className={className} size={size} />;
    if (lower.includes('game') || lower.includes('hiburan')) return <LucideIcons.Gamepad2 className={className} size={size} />;
    if (lower.includes('health') || lower.includes('sehat')) return <LucideIcons.HeartPulse className={className} size={size} />;
    if (lower.includes('plane') || lower.includes('liburan')) return <LucideIcons.Plane className={className} size={size} />;
    if (lower.includes('shield') || lower.includes('darurat')) return <LucideIcons.ShieldCheck className={className} size={size} />;
    if (lower.includes('gift') || lower.includes('bonus')) return <LucideIcons.Gift className={className} size={size} />;
    if (lower.includes('laptop') || lower.includes('kerja')) return <LucideIcons.Laptop className={className} size={size} />;
    if (lower.includes('motor') || lower.includes('servis') || lower.includes('wrench') || lower.includes('bengkel')) return <LucideIcons.Wrench className={className} size={size} />;
    if (lower.includes('oli') || lower.includes('droplet')) return <LucideIcons.Droplets className={className} size={size} />;

    return <LucideIcons.CircleDollarSign className={className} size={size} />;
}
