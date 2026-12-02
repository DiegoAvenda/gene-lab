import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export function formatPercent(value: number, digits = 0): string {
	return `${value.toFixed(digits)}%`;
}

export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function formatDate(iso: string): string {
	try {
		return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(iso));
	} catch {
		return '—';
	}
}
