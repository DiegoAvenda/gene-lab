import { tv, type VariantProps } from 'tailwind-variants';

export const buttonVariants = tv({
	base: 'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md border border-transparent text-sm font-medium transition-[color,background-color,border-color,transform,box-shadow] duration-150 disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0',
	variants: {
		variant: {
			default:
				'bg-accent text-lab-void shadow-[0_0_22px_-8px_rgba(69,224,200,0.8)] hover:bg-accent/90 active:translate-y-px',
			secondary:
				'border-lab-line bg-white/[0.04] text-lab-text hover:border-white/20 hover:bg-white/[0.07]',
			outline:
				'border-lab-line bg-transparent text-lab-text hover:border-accent/50 hover:bg-accent/[0.06] hover:text-accent',
			ghost: 'text-lab-muted hover:bg-white/[0.05] hover:text-lab-text',
			danger: 'border-bad/30 bg-bad/10 text-bad hover:bg-bad/20',
			success: 'border-good/30 bg-good/10 text-good hover:bg-good/20',
			link: 'text-accent underline-offset-4 hover:underline'
		},
		size: {
			sm: 'h-8 px-3 text-xs',
			default: 'h-10 px-4',
			lg: 'h-11 px-6 text-[0.95rem]',
			icon: 'size-9'
		}
	},
	defaultVariants: {
		variant: 'default',
		size: 'default'
	}
});

export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
export type ButtonSize = VariantProps<typeof buttonVariants>['size'];
