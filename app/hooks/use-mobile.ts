import {useHints} from '~/utils/client-hints'

export function useIsMobile() {
	const {mobile: isMobile} = useHints()
	return !!isMobile
}
