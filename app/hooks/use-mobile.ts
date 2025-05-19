import {useHints} from '@/utils/client/client-hints'

export function useIsMobile() {
	const {mobile: isMobile} = useHints()
	return !!isMobile
}
