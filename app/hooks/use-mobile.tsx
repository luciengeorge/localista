import {useBreakpoint} from './use_breakpoint'

export function useIsMobile() {
	return !useBreakpoint().md
}
