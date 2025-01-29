import {useEffect, useState} from 'react'

export function useSupportedCss(property: string) {
	const [supported, setSupported] = useState<boolean | null>(null)

	useEffect(() => {
		setSupported(CSS.supports(property))
	}, [property])

	return supported
}
