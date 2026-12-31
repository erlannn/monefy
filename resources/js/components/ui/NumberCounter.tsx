import { useEffect, useState } from 'react';
import { formatRupiah } from '@/lib/formatters';

interface NumberCounterProps {
    value: number;
    duration?: number;
    isCurrency?: boolean;
    className?: string;
}

export function NumberCounter({
    value,
    duration = 1000,
    isCurrency = true,
    className = '',
}: NumberCounterProps) {
    const [displayValue, setDisplayValue] = useState<number>(0);

    useEffect(() => {
        let startTime: number | null = null;
        let animationFrameId: number;

        const startVal = displayValue;
        const targetVal = value;
        const delta = targetVal - startVal;

        const animate = (timestamp: number) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            
            // EaseOutExpo smoothing
            const easeOutProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
            const current = startVal + delta * easeOutProgress;
            
            setDisplayValue(current);

            if (progress < 1) {
                animationFrameId = requestAnimationFrame(animate);
            } else {
                setDisplayValue(targetVal);
            }
        };

        animationFrameId = requestAnimationFrame(animate);

        return () => {
            if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
            }
        };
    }, [value, duration]);

    return (
        <span className={className}>
            {isCurrency ? formatRupiah(displayValue) : Math.round(displayValue).toLocaleString('id-ID')}
        </span>
    );
}
