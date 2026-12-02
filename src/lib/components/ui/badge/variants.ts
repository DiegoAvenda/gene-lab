import { tv, type VariantProps } from 'tailwind-variants';

export const badgeVariants = tv({
	base: 'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em]',
	variants: {
		variant: {
			default: 'border-accent/30 bg-accent/10 text-accent',
			neutral: 'border-lab-line bg-white/[0.04] text-lab-muted',
			good: 'border-good/30 bg-good/10 text-good',
			bad: 'border-bad/30 bg-bad/10 text-bad',
			amber: 'border-amber/30 bg-amber/10 text-amber',
			violet: 'border-violet/30 bg-violet/10 text-violet'
		}
	},
	defaultVariants: { variant: 'default' }
});

export type BadgeVariant = VariantProps<typeof badgeVariants>['variant'];
