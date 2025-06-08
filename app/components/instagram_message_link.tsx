import {type loader as linksLoader} from '@/routes/api+/links'
import {CameraOff01Icon} from '@hugeicons/react'
import {useEffect} from 'react'
import {Link, useFetcher} from 'react-router'
import {useDebounce} from 'use-debounce'
import {type LinkType} from './instagram_template_fieldset'

export function InstagramMessageLink({link}: {link: LinkType}) {
	const fetcher = useFetcher<typeof linksLoader>()
	const [debouncedLink] = useDebounce(link, 300)

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data && debouncedLink.isLink) {
			const searchParams = new URLSearchParams({
				href: debouncedLink.href,
			})
			const url = ['/api/links', searchParams.toString()].join('?')
			fetcher.load(url)
		}
	}, [debouncedLink.href, debouncedLink.isLink, fetcher])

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
			to={debouncedLink.href}
			target="_blank"
			rel="noreferrer"
			className="flex min-h-[157px] w-[300px] flex-col rounded-[18px] bg-gray-200"
		>
			{imageUrl ? (
				<img
					src={imageUrl}
					alt="link"
					className="grow rounded-t-[18px]"
					loading="lazy"
				/>
			) : (
				<div className="flex grow items-center justify-center rounded-t-[18px]">
					<CameraOff01Icon className="size-12 text-gray-700" />
				</div>
			)}
			<div className="border-t border-gray-300 p-3">
				<p className="text-xs font-semibold text-black">
					{fetcher.data.result.ogDescription
						? fetcher.data.result.ogTitle
						: debouncedLink.href}
				</p>
				<p className="text-xs text-[#65686C]">
					{fetcher.data.result.ogDescription}
				</p>
			</div>
		</Link>
	)
}
