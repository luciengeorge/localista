import {getHintUtils} from '@epic-web/client-hints'
import {useRevalidator} from '@remix-run/react'
import {useEffect} from 'react'
import {useRequestInfo} from '~/hooks/use-request-info.ts'
import {mobileHint, subscribeToScreenSizeChange} from './client-hints/mobile'

const hintsUtils = getHintUtils({
	mobile: mobileHint,
})

export const {getHints} = hintsUtils

export function useHints() {
	const requestInfo = useRequestInfo()
	return requestInfo.hints
}

export function ClientHintCheck({nonce}: {nonce: string}) {
	const {revalidate} = useRevalidator()
	useEffect(() => subscribeToScreenSizeChange(() => revalidate()), [revalidate])

	return (
		<script
			nonce={nonce}
			dangerouslySetInnerHTML={{
				__html: hintsUtils.getClientHintCheckScript(),
			}}
		/>
	)
}
