import {useEffect, useState} from 'react'

export const breakpoints = {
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
	const [windowWidth, setWindowWidth] = useState<number | undefined>(undefined)

	useEffect(() => {
		const windowSizeHandler = () => {
			setWindowWidth(window.innerWidth)
		}
		window.addEventListener('resize', windowSizeHandler)
		windowSizeHandler()
		return () => {
			window.removeEventListener('resize', windowSizeHandler)
		}
	}, [])

	return {
		xs: !!windowWidth && windowWidth >= 0,
		sm: !!windowWidth && windowWidth >= breakpoints.sm,
		md: !!windowWidth && windowWidth >= breakpoints.md,
		lg: !!windowWidth && windowWidth >= breakpoints.lg,
		xl: !!windowWidth && windowWidth >= breakpoints.xl,
		'2xl': !!windowWidth && windowWidth >= breakpoints['2xl'],
	}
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
