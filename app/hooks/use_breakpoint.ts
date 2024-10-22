import {useEffect, useState} from 'react'

const breakpoints = {
	xs: 0,
	sm: 640,
	md: 768,
	lg: 1024,
	xl: 1280,
	'2xl': 1536,
}

interface BreakpointState {
	xs: boolean
	sm: boolean
	md: boolean
	lg: boolean
	xl: boolean
	'2xl': boolean
}

type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

export function useBreakpoint(): BreakpointState {
	const [breakpoint, setBreakpoint] = useState<BreakpointState>({
		xs: false,
		sm: false,
		md: false,
		lg: false,
		xl: false,
		'2xl': false,
	})

	useEffect(() => {
		const handleResize = () => {
			const width = window.innerWidth
			setBreakpoint({
				xs: width >= breakpoints.xs,
				sm: width >= breakpoints.sm,
				md: width >= breakpoints.md,
				lg: width >= breakpoints.lg,
				xl: width >= breakpoints.xl,
				'2xl': width >= breakpoints['2xl'],
			})
		}

		handleResize()

		window.addEventListener('resize', handleResize)

		return () => window.removeEventListener('resize', handleResize)
	}, [])

	return breakpoint
}

export function useCurrentBreakpoint() {
	const [currentBreakpoint, setCurrentBreakpoint] = useState<Breakpoint | null>(
		null,
	)

	useEffect(() => {
		const handleResize = () => {
			const width = window.innerWidth
			if (width >= breakpoints['2xl']) {
				setCurrentBreakpoint('2xl')
			} else if (width >= breakpoints.xl) {
				setCurrentBreakpoint('xl')
			} else if (width >= breakpoints.lg) {
				setCurrentBreakpoint('lg')
			} else if (width >= breakpoints.md) {
				setCurrentBreakpoint('md')
			} else if (width >= breakpoints.sm) {
				setCurrentBreakpoint('sm')
			} else {
				setCurrentBreakpoint('xs')
			}
		}

		handleResize()

		window.addEventListener('resize', handleResize)

		return () => window.removeEventListener('resize', handleResize)
	}, [])

	return currentBreakpoint
}
