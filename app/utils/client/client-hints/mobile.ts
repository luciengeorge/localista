import {type ClientHint} from '@epic-web/client-hints'
import {breakpoints} from '~/hooks/use-breakpoint'

export const mobileHint = {
	cookieName: 'CH-mobile',
	getValueCode: `!!window.matchMedia("(max-width: ${breakpoints.md - 1}px)")?.matches`,
	fallback: false,
	transform(value) {
		return value === 'true'
	},
} as const satisfies ClientHint<boolean>

export function subscribeToScreenSizeChange(
	subscriber: (value: boolean) => void,
	cookieName: string = mobileHint.cookieName,
) {
	const schemaMatch = window.matchMedia(`(max-width: ${breakpoints.md - 1}px)`)
	function handleScreenSizeChange() {
		const value = schemaMatch.matches
		document.cookie = `${cookieName}=${value}; Max-Age=31536000; Path=/`
		subscriber(value)
	}
	schemaMatch.addEventListener('change', handleScreenSizeChange)
	return function cleanupScreenSizeChange() {
		schemaMatch.removeEventListener('change', handleScreenSizeChange)
	}
}
