import {useId} from 'react'

export function useCssSafeId() {
	return 'id-' + useId().replace(/:/g, '-')
}
