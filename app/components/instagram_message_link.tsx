import {Link, useFetcher} from '@remix-run/react'
import {useEffect} from 'react'
import {type loader as linksLoader} from '~/routes/api+/links'
import {CameraOffIcon} from './icons/camera_off_icon'
import {type LinkType} from './template_fieldset'

export function InstagramMessageLink({link}: {link: LinkType}) {
	const fetcher = useFetcher<typeof linksLoader>()
	const searchParams = new URLSearchParams({
		href: link.href,
	})
	const url = ['/api/links', searchParams.toString()].join('?')

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data && link.isLink) {
			fetcher.load(url)
		}
	}, [fetcher, link.isLink, url])

	if (
		!fetcher.data ||
		fetcher.data?.status === 'error' ||
		fetcher.state === 'loading' ||
		!fetcher.data.result
	) {
		return null
	}

	const imageUrl =
		fetcher.data.result.ogImage?.[0]?.url &&
		fetcher.data.result.ogImage[0].url.startsWith('/')
			? `${link.href}${fetcher.data.result.ogImage[0].url}`
			: fetcher.data.result.ogImage?.[0]?.url
				? fetcher.data.result.ogImage[0].url
				: null

	return (
		<Link
			to={link.href}
			target="_blank"
			className="rounded-[18px] w-[300px] min-h-[157px] bg-gray-200 flex flex-col"
		>
			{imageUrl ? (
				<img
					src={imageUrl}
					alt="link"
					className="rounded-t-[18px] grow"
					loading="lazy"
				/>
			) : (
				<div className="rounded-t-[18px] grow flex items-center justify-center">
					<CameraOffIcon className="size-12 text-gray-700" />
				</div>
			)}
			<div className="p-3 border-t border-gray-300">
				<p className="text-black text-xs font-semibold">
					{fetcher.data.result.ogDescription
						? fetcher.data.result.ogTitle
						: link.href}
				</p>
				<p className="text-[#65686C] text-xs">
					{fetcher.data.result.ogDescription}
				</p>
			</div>
		</Link>
	)
}
