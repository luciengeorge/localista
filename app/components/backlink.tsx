import {ArrowLeft01Icon} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {type RemixLinkProps} from '@remix-run/react/dist/components'
import {useEffect, useState} from 'react'
import {cn} from '~/utils/misc/misc'

export default function BackLink(
	props: Omit<RemixLinkProps, 'to'> & {to?: string},
) {
	const [previousUrl, setPreviousUrl] = useState<string | null>(null)

	useEffect(() => {
		const referrer = document.referrer
		if (referrer && new URL(referrer).origin === window.location.origin) {
			setPreviousUrl(referrer)
		}
	}, [])

	return (
		<Link
			{...props}
			to={props.to || previousUrl || '..'}
			className={cn(props.className, 'flex items-center gap-1')}
		>
			<ArrowLeft01Icon className="size-4" />
			<span>{props.children ?? 'Back'}</span>
		</Link>
	)
}
