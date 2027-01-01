import React from 'react';
import { motion } from 'motion/react';

interface GlassCardProps {
    children: React.ReactNode;
    className?: string;
    hover?: boolean;
    onClick?: () => void;
}

export function GlassCard({
    children,
    className = '',
    hover = true,
    onClick,
}: GlassCardProps) {
    return (
        <motion.div
            whileHover={hover ? { y: -2, transition: { duration: 0.15 } } : undefined}
            onClick={onClick}
            className={`relative rounded-2xl bg-white border border-slate-200 p-6 shadow-sm overflow-hidden transition-all dark:bg-dark-card dark:border-dark-border dark:shadow-none ${
                hover
                    ? 'hover:shadow-md hover:border-slate-300 dark:hover:border-dark-border-strong'
                    : ''
            } ${className}`}
        >
            {children}
        </motion.div>
    );
}
