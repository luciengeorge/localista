import {useEffect, useState} from 'react'

export function useHydrated() {
	const [hydrated, setHydrated] = useState(false)

	useEffect(() => {
		if (typeof window !== 'undefined') {
			setHydrated(true)
		}
	}, [])

	return hydrated
}
