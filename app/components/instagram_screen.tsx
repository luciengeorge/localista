import instagramAvatarAssetUrl from '@/assets/images/avatar-instagram.webp'
import {cn} from '@/utils/misc/misc'
import {ArrowLeft02Icon} from '@hugeicons/react'
import {format} from 'date-fns'
import {InstagramHeartIcon} from './icons/instagram_heart_icon'
import {InstagramPictureIcon} from './icons/instagram_picture_icon'
import {InstagramMessageLink} from './instagram_message_link'
import {type LinkType} from './instagram_template_fieldset'

export function InstagramScreen({
	message,
	links,
}: {
	message?: string
	links: LinkType[]
}) {
	const now = new Date()
	const formattedTime = format(now, 'H:mm')

	return (
		<div className="flex h-full w-full flex-col">
			<div className="flex h-11 w-full shrink-0 items-center justify-between border-b border-b-[#DBDBDB] px-4">
				<div className="flex items-center">
					<ArrowLeft02Icon className="mr-3 size-6" />
					<div className="p-[6px]">
						<img
							src={instagramAvatarAssetUrl}
							alt="Instagram Avatar"
							className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gray-300"
							loading="lazy"
						/>
					</div>
					<span className="p-[6px] text-base text-black">Austin Evans</span>
				</div>
			</div>
			<div
				className={cn('flex grow flex-col overflow-scroll', {
					'scroll-snap-end': message,
				})}
			>
				<div className="mt-5 flex w-full flex-col items-center justify-center gap-2">
					<img
						src={instagramAvatarAssetUrl}
						alt="Instagram Avatar"
						className="my-4 flex size-14 shrink-0 items-center justify-center rounded-full bg-gray-300"
						loading="lazy"
					/>
					<div className="flex grow flex-col items-center justify-center">
						<div className="text-center text-base">Austin Evans</div>
						<div className="text-center text-sm text-[#888]">@austinevans</div>
						<div className="text-center text-sm text-[#888]">
							236 followers • 72 posts
						</div>
						<div className="text-center text-xs text-[#888]">
							You follow each other on instagram
						</div>
					</div>
					<button
						type="button"
						className="mb-8 mt-6 h-8 rounded-lg bg-[#EFEFEF] px-4 text-black"
					>
						View Profile
					</button>
				</div>
				<div className="flex w-full items-center justify-center px-5 py-4">
					{message ? (
						<span className="text-sm text-[#65686C]">{formattedTime}</span>
					) : null}
				</div>
				<div className="flex flex-col items-end gap-1 pl-20 pr-4">
					{links.map(link => (
						<InstagramMessageLink key={link.href} link={link} />
					))}
					<div className="flex items-end justify-end gap-3">
						{message ? (
							<div className="max-w-fit rounded-[18px] bg-[#3797F0] px-3 py-[7px]">
								<span className="whitespace-pre-line break-all text-[0.9375rem] text-white">
									{message}
								</span>
							</div>
						) : null}
					</div>
				</div>{' '}
			</div>
			<div className="m-4 mb-8 shrink-0">
				<label htmlFor="message" className="sr-only">
					message
				</label>
				<div className="flex items-center justify-between gap-2 rounded-full border border-[#f6f6f6] bg-[#f6f6f6] pr-4">
					<input
						type="text"
						name="message"
						id="message"
						placeholder="Message..."
						className="grow rounded-full border-0 bg-transparent px-4 placeholder:text-sm placeholder:font-normal focus:ring-0"
					/>
					<div className="flex items-center justify-end gap-4">
						<InstagramPictureIcon />
						<InstagramHeartIcon />
					</div>
				</div>
			</div>
		</div>
	)
}
