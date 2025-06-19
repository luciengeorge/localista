import tailwindForms from '@tailwindcss/forms'
import typography from '@tailwindcss/typography'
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
				input: {
					DEFAULT: 'hsl(var(--input))',
					invalid: 'hsl(var(--input-invalid))',
				},
				ring: {
					DEFAULT: 'hsl(var(--ring))',
					invalid: 'hsl(var(--destructive-500))',
				},
				background: 'hsl(var(--background))',
				'background-secondary': 'hsl(var(--background-secondary))',
				foreground: {
					DEFAULT: 'hsl(var(--foreground))',
					destructive: 'hsl(var(--destructive-500))',
				},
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
					DEFAULT: 'hsl(var(--primary-600))',
					foreground: 'hsl(var(--white))',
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
					DEFAULT: 'hsl(var(--secondary-600))',
					foreground: 'hsl(var(--foreground))',
				},
				success: {
					'50': 'hsl(var(--success-50))',
					'100': 'hsl(var(--success-100))',
					'200': 'hsl(var(--success-200))',
					'300': 'hsl(var(--success-300))',
					'400': 'hsl(var(--success-400))',
					'500': 'hsl(var(--success-500))',
					'600': 'hsl(var(--success-600))',
					'700': 'hsl(var(--success-700))',
					'800': 'hsl(var(--success-800))',
					'900': 'hsl(var(--success-900))',
					'950': 'hsl(var(--success-950))',
					DEFAULT: 'hsl(var(--success))',
					foreground: 'hsl(var(--white))',
				},
				destructive: {
					'50': 'hsl(var(--destructive-50))',
					'100': 'hsl(var(--destructive-100))',
					'200': 'hsl(var(--destructive-200))',
					'300': 'hsl(var(--destructive-300))',
					'400': 'hsl(var(--destructive-400))',
					'500': 'hsl(var(--destructive-500))',
					'600': 'hsl(var(--destructive-600))',
					'700': 'hsl(var(--destructive-700))',
					'800': 'hsl(var(--destructive-800))',
					'900': 'hsl(var(--destructive-900))',
					'950': 'hsl(var(--destructive-950))',
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))',
				},
				warning: {
					'50': 'hsl(var(--warning-50))',
					'100': 'hsl(var(--warning-100))',
					'200': 'hsl(var(--warning-200))',
					'300': 'hsl(var(--warning-300))',
					'400': 'hsl(var(--warning-400))',
					'500': 'hsl(var(--warning-500))',
					'600': 'hsl(var(--warning-600))',
					'700': 'hsl(var(--warning-700))',
					'800': 'hsl(var(--warning-800))',
					'900': 'hsl(var(--warning-900))',
					'950': 'hsl(var(--warning-950))',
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
				gold: 'hsl(var(--gold))',
				silver: 'hsl(var(--silver))',
				bronze: 'hsl(var(--bronze))',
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
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)',
			},
			fontFamily: {
				sans: ['var(--font-sans)', ...defaultTheme.fontFamily.sans],
				heading: ['var(--font-heading)', ...defaultTheme.fontFamily.sans],
				body: ['var(--font-body)', ...defaultTheme.fontFamily.sans],
				unbounded: ['var(--font-unbounded)', ...defaultTheme.fontFamily.sans],
			},
			fontSize: {
				mega: ['5rem', {lineHeight: '5.25rem', fontWeight: '700'}],
				h1: ['3.5rem', {lineHeight: '3.875rem', fontWeight: '700'}],
				h2: ['2.5rem', {lineHeight: '3rem', fontWeight: '700'}],
				h3: ['2rem', {lineHeight: '2.25rem', fontWeight: '700'}],
				h4: ['1.75rem', {lineHeight: '2.25rem', fontWeight: '700'}],
				h5: ['1.5rem', {lineHeight: '2rem', fontWeight: '700'}],
				h6: ['1rem', {lineHeight: '1.25rem', fontWeight: '700'}],
				'body-2xl': ['2rem', {lineHeight: '2.25rem'}],
				'body-xl': ['1.75rem', {lineHeight: '2.25rem'}],
				'body-lg': ['1.5rem', {lineHeight: '2rem'}],
				'body-md': ['1.25rem', {lineHeight: '1.75rem'}],
				'body-sm': ['1rem', {lineHeight: '1.25rem'}],
				'body-xs': ['0.875rem', {lineHeight: '1.125rem'}],
				'body-2xs': ['0.75rem', {lineHeight: '1rem'}],
				xxs: '0.5rem',
				caption: ['1.125rem', {lineHeight: '1.5rem', fontWeight: '600'}],
				button: ['0.75rem', {lineHeight: '1rem', fontWeight: '700'}],
			},
			screens: {
				'3xl': '1920px',
				'4xl': '2560px',
			},
			height: {
				xs: '20rem', // 320px
				sm: '24rem', // 384px
				md: '28rem', // 448px
				lg: '32rem', // 512px
				xl: '36rem', // 576px
				'2xl': '42rem', // 672px
				'3xl': '48rem', // 768px
				'4xl': '56rem', // 896px
			},
			maxHeight: {
				xs: '20rem', // 320px
				sm: '24rem', // 384px
				md: '28rem', // 448px
				lg: '32rem', // 512px
				xl: '36rem', // 576px
				'2xl': '42rem', // 672px
				'3xl': '48rem', // 768px
				'4xl': '56rem', // 896px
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
				scan: {
					'0%, 100%': {top: '0%'},
					'50%': {top: '100%', transform: 'translateY(-100%)'},
				},
				'focus-point-pulse': {
					'0%, 100%': {transform: 'scale(1)'},
					'50%': {transform: 'scale(1.03)'},
				},
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'caret-blink': 'caret-blink 1.25s ease-out infinite',
				scan: 'scan 2s ease infinite',
				'focus-point-pulse': 'focus-point-pulse 1.2s ease infinite',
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
						'shadow-pulse': {
							'0%': {
								boxShadow: '0px 0px 3px 2px transparent',
							},
							'50%': {
								boxShadow: '0px 0px 3px 2px hsl(var(--primary-500))',
							},
							'100%': {
								boxShadow: '0px 0px 3px 2px transparent',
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
						'shadow-pulse': 'shadow-pulse 3s ease-in-out infinite',
						'border-pulse': 'border-pulse 1s infinite alternate',
						'border-pulse-green': 'border-pulse-green 1s infinite alternate',
					},
				},
			},
		},
	],
	plugins: [animatePlugin, tailwindForms, typography],
} satisfies Config
