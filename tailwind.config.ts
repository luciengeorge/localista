import tailwindForms from '@tailwindcss/forms'
import typography from '@tailwindcss/typography'
import tailwindScrollbarHide from 'tailwind-scrollbar-hide'
import type {Config} from 'tailwindcss'
import animatePlugin from 'tailwindcss-animate'
import defaultTheme from 'tailwindcss/defaultTheme.js'

export default {
	content: ['./app/**/*.{js,jsx,ts,tsx}'],
	darkMode: ['class', 'class'],
	theme: {
		container: {
			center: true,
			padding: '2rem',
		},
		extend: {
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					'50': 'hsl(var(--primary-50))',
					'100': 'hsl(var(--primary-100))',
					'200': 'hsl(var(--primary-200))',
					'300': 'hsl(var(--primary-300))',
					'400': 'hsl(var(--primary-400))',
					'500': 'hsl(var(--primary-500))',
					'600': 'hsl(var(--primary-600))',
					'700': 'hsl(var(--primary-700))',
					'800': 'hsl(var(--primary-800))',
					'900': 'hsl(var(--primary-900))',
					'950': 'hsl(var(--primary-950))',
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))',
				},
				secondary: {
					'50': 'hsl(var(--secondary-50))',
					'100': 'hsl(var(--secondary-100))',
					'200': 'hsl(var(--secondary-200))',
					'300': 'hsl(var(--secondary-300))',
					'400': 'hsl(var(--secondary-400))',
					'500': 'hsl(var(--secondary-500))',
					'600': 'hsl(var(--secondary-600))',
					'700': 'hsl(var(--secondary-700))',
					'800': 'hsl(var(--secondary-800))',
					'900': 'hsl(var(--secondary-900))',
					'950': 'hsl(var(--secondary-950))',
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))',
				},
				success: {
					DEFAULT: 'hsl(var(--success))',
				},
				destructive: {
					'600': 'hsl(var(--destructive-600))',
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))',
				},
				warning: {
					DEFAULT: 'hsl(var(--warning))',
					foreground: 'hsl(var(--warning-foreground))',
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))',
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))',
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))',
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))',
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))',
				},
				chart: {
					'1': 'hsl(var(--chart-1))',
					'2': 'hsl(var(--chart-2))',
					'3': 'hsl(var(--chart-3))',
					'4': 'hsl(var(--chart-4))',
					'5': 'hsl(var(--chart-5))',
				},
				brand: {
					DEFAULT: 'hsl(var(--brand))',
					foreground: 'hsl(var(--brand-foreground))',
				},
				highlight: {
					DEFAULT: 'hsl(var(--highlight))',
					foreground: 'hsl(var(--highlight-foreground))',
				},
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)',
			},
			fontFamily: {
				sans: [
					'var(--font-sans)',
					'ui-sans-serif',
					'-apple-system',
					'BlinkMacSystemFont',
					'Segoe UI Variable Display',
					'Segoe UI',
					'Helvetica',
					'Apple Color Emoji',
					'Arial',
					'sans-serif',
					'Segoe UI Emoji',
					'Segoe UI Symbol',
					'Noto Color Emoji',
				],
				heading: [
					'var(--font-heading)',
					'ui-sans-serif',
					'-apple-system',
					'BlinkMacSystemFont',
					'Segoe UI Variable Display',
					'Segoe UI',
					'Helvetica',
					'Apple Color Emoji',
					'Arial',
					'sans-serif',
					'Segoe UI Emoji',
					'Segoe UI Symbol',
					'Noto Color Emoji',
				],
				body: ['var(--font-body)', ...defaultTheme.fontFamily.sans],
				unbounded: ['var(--font-unbounded)', ...defaultTheme.fontFamily.sans],
				mono: [
					'var(--font-mono)',
					...require('tailwindcss/defaultTheme').fontFamily.mono,
				],
			},
			fontSize: {
				mega: [
					'5rem',
					{
						lineHeight: '5.25rem',
						fontWeight: '700',
					},
				],
				h1: [
					'3.5rem',
					{
						lineHeight: '3.875rem',
						fontWeight: '700',
					},
				],
				h2: [
					'2.5rem',
					{
						lineHeight: '3rem',
						fontWeight: '700',
					},
				],
				h3: [
					'2rem',
					{
						lineHeight: '2.25rem',
						fontWeight: '700',
					},
				],
				h4: [
					'1.75rem',
					{
						lineHeight: '2.25rem',
						fontWeight: '700',
					},
				],
				h5: [
					'1.5rem',
					{
						lineHeight: '2rem',
						fontWeight: '700',
					},
				],
				h6: [
					'1rem',
					{
						lineHeight: '1.25rem',
						fontWeight: '700',
					},
				],
				'body-2xl': [
					'2rem',
					{
						lineHeight: '2.25rem',
					},
				],
				'body-xl': [
					'1.75rem',
					{
						lineHeight: '2.25rem',
					},
				],
				'body-lg': [
					'1.5rem',
					{
						lineHeight: '2rem',
					},
				],
				'body-md': [
					'1.25rem',
					{
						lineHeight: '1.75rem',
					},
				],
				'body-sm': [
					'1rem',
					{
						lineHeight: '1.25rem',
					},
				],
				'body-xs': [
					'0.875rem',
					{
						lineHeight: '1.125rem',
					},
				],
				'body-2xs': [
					'0.75rem',
					{
						lineHeight: '1rem',
					},
				],
				caption: [
					'1.125rem',
					{
						lineHeight: '1.5rem',
						fontWeight: '600',
					},
				],
				button: [
					'0.75rem',
					{
						lineHeight: '1rem',
						fontWeight: '700',
					},
				],
			},
			screens: {
				'3xl': '1920px',
				'4xl': '2560px',
				'main-hover': {
					raw: '(hover: hover)',
				},
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0',
					},
					to: {
						height: 'var(--radix-accordion-content-height)',
					},
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)',
					},
					to: {
						height: '0',
					},
				},
				'caret-blink': {
					'0%,70%,100%': {
						opacity: '1',
					},
					'20%,50%': {
						opacity: '0',
					},
				},
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'caret-blink': 'caret-blink 1.25s ease-out infinite',
			},
		},
	},
	presets: [
		{
			theme: {
				extend: {
					keyframes: {
						'roll-reveal': {
							from: {transform: 'rotate(12deg) scale(0)', opacity: '0'},
							to: {transform: 'rotate(0deg) scale(1)', opacity: '1'},
						},
						'slide-left': {
							from: {transform: 'translateX(20px)', opacity: '0'},
							to: {transform: 'translateX(0px)', opacity: '1'},
						},
						'slide-top': {
							from: {transform: 'translateY(20px)', opacity: '0'},
							to: {transform: 'translateY(0px)', opacity: '1'},
						},
						'bg-pulse': {
							'0%': {
								backgroundColor: 'hsl(var(--secondary-50))',
							},
							'100%': {
								backgroundColor: 'hsl(var(--secondary-100))',
							},
						},
						'border-pulse': {
							'0%': {
								borderColor: 'hsl(var(--primary-500))',
							},
							'100%': {
								borderColor: 'hsl(var(--primary-300))',
							},
						},
						'border-pulse-green': {
							'0%': {
								borderColor: 'hsl(var(--primary-300))',
							},
							'100%': {
								borderColor: 'hsl(var(--success))',
							},
						},
					},
					animation: {
						'roll-reveal': 'roll-reveal 0.4s cubic-bezier(.22,1.28,.54,.99)',
						'slide-left': 'slide-left 0.3s ease-out',
						'slide-top': 'slide-top 0.3s ease-out',
						'bg-pulse': 'bg-pulse 1.5s infinite alternate',
						'border-pulse': 'border-pulse 1s infinite alternate',
						'border-pulse-green': 'border-pulse-green 1s infinite alternate',
					},
				},
			},
		},
	],
	plugins: [animatePlugin, tailwindForms, typography, tailwindScrollbarHide],
} satisfies Config
