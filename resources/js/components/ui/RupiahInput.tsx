import React from 'react';
import { X } from 'lucide-react';

export interface RupiahPreset {
    label: string;
    amount: number;
    mode?: 'add' | 'set';
}

interface RupiahInputProps {
    label?: string;
    value: string | number;
    onChange: (rawDigits: string) => void;
    placeholder?: string;
    required?: boolean;
    error?: string;
    presets?: RupiahPreset[];
    autoFocus?: boolean;
    id?: string;
}

function normalizeDigits(val: string | number): string {
    if (typeof val === 'number') {
        if (isNaN(val) || val <= 0) return '';
        return String(Math.round(val));
    }

    const trimmed = val.trim();
    if (!trimmed) return '';

    if (/^\d+\.\d+$/.test(trimmed)) {
        const rounded = Math.round(parseFloat(trimmed));
        return rounded > 0 ? String(rounded) : '';
    }

    const digits = trimmed.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    return digits === '0' ? '' : digits;
}

function formatThousands(digits: string): string {
    if (!digits) return '';
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function RupiahInput({
    label,
    value,
    onChange,
    placeholder = '0',
    required = false,
    error,
    presets,
    autoFocus = false,
    id,
}: RupiahInputProps) {
    const cleanDigits = normalizeDigits(value);
    const displayValue = formatThousands(cleanDigits);
    const currentNum = cleanDigits ? parseInt(cleanDigits, 10) : 0;

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
        onChange(digits);
    };

    const handlePresetClick = (preset: RupiahPreset) => {
        if (preset.mode === 'set') {
            onChange(String(Math.max(0, Math.round(preset.amount))));
            return;
        }
        onChange(String(currentNum + Math.round(preset.amount)));
    };

    return (
        <div>
            {label && (
                <label
                    htmlFor={id}
                    className="block text-xs font-semibold text-slate-700 mb-1.5 dark:text-slate-300"
                >
                    {label}
                </label>
            )}
            <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400 pointer-events-none dark:text-slate-500">
                    Rp
                </span>
                <input
                    id={id}
                    type="text"
                    inputMode="numeric"
                    autoFocus={autoFocus}
                    required={required}
                    placeholder={placeholder}
                    value={displayValue}
                    onChange={handleInputChange}
                    className={`w-full pl-11 pr-10 py-3 rounded-xl bg-white border text-lg font-extrabold text-slate-900 tabular-nums focus:outline-none focus:ring-2 transition-colors dark:bg-dark-elevated dark:text-slate-100 dark:placeholder-slate-500 ${
                        error
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500'
                            : 'border-slate-300 focus:border-brand-600 focus:ring-brand-600/15 dark:border-dark-border-strong dark:focus:border-brand-500'
                    }`}
                />
                {cleanDigits && (
                    <button
                        type="button"
                        onClick={() => onChange('')}
                        aria-label="Hapus nominal"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-dark-hover"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>
            {error && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

            {presets && presets.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                    {presets.map((preset) => (
                        <button
                            key={preset.label}
                            type="button"
                            onClick={() => handlePresetClick(preset)}
                            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-brand-50 hover:text-brand-700 hover:border-brand-200 text-slate-700 border border-slate-200 active:scale-95 transition-all dark:bg-dark-elevated dark:text-slate-300 dark:border-dark-border dark:hover:bg-brand-500/15 dark:hover:text-brand-300 dark:hover:border-brand-500/40"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
