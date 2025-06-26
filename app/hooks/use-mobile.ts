import {useHints} from '@/utils/client/client-hints'

export function useIsMobile() {
	// @ts-expect-error - mobile will be present
	const {mobile: isMobile} = useHints()
	return !!isMobile
}
