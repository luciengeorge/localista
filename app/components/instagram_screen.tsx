import {ArrowLeftIcon} from '@heroicons/react/24/outline'
import {format} from 'date-fns'
import instagramAvatarAssetUrl from '~/assets/images/avatar-instagram.webp'
import {cn} from '~/utils/misc'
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
		<div className="flex flex-col h-full w-full">
			<div className="shrink-0 flex items-center w-full justify-between px-4 h-11 border-b border-b-[#DBDBDB]">
				<div className="flex items-center">
					<ArrowLeftIcon className="size-6 mr-3" />
					<div className="p-[6px]">
						<img
							src={instagramAvatarAssetUrl}
							alt="Instagram Avatar"
							className="size-6 shrink-0 rounded-full bg-gray-300  flex items-center justify-center"
							loading="lazy"
						/>
					</div>
					<span className="text-base text-black p-[6px]">Austin Evans</span>
				</div>
			</div>
			<div
				className={cn('grow overflow-scroll flex flex-col', {
					'scroll-snap-end': message,
				})}
			>
				<div className="flex flex-col gap-2 items-center justify-center mt-5 w-full">
					<img
						src={instagramAvatarAssetUrl}
						alt="Instagram Avatar"
						className="size-14 shrink-0 rounded-full bg-gray-300 my-4 flex items-center justify-center"
						loading="lazy"
					/>
					<div className="grow flex flex-col items-center justify-center">
						<div className="text-base text-center">Austin Evans</div>
						<div className="text-sm text-center text-[#888]">@austinevans</div>
						<div className="text-sm text-center text-[#888]">
							236 followers • 72 posts
						</div>
						<div className="text-xs text-center text-[#888]">
							You follow each other on instagram
						</div>
					</div>
					<button
						type="button"
						className="mt-6 mb-8 text-black bg-[#EFEFEF] h-8 px-4 rounded-lg"
					>
						View Profile
					</button>
				</div>
				<div className="py-4 px-5 w-full flex items-center justify-center">
					{message ? (
						<span className="text-sm text-[#65686C]">{formattedTime}</span>
					) : null}
				</div>
				<div className="flex flex-col items-end pr-4 pl-20 gap-1">
					{links.map(link => (
						<InstagramMessageLink key={link.href} link={link} />
					))}
					<div className="flex items-end justify-end gap-3">
						{message ? (
							<div className="bg-[#3797F0] py-[7px] px-3 rounded-[18px] max-w-fit">
								<span className="text-white text-[0.9375rem] break-all whitespace-pre-line">
									{message}
								</span>
							</div>
						) : null}
					</div>
				</div>{' '}
			</div>
			<div className="m-4 shrink-0 mb-8">
				<label htmlFor="message" className="sr-only">
					message
				</label>
				<div className="flex items-center justify-between border border-[#f6f6f6] bg-[#f6f6f6] rounded-full pr-4 gap-2">
					<input
						type="text"
						name="message"
						id="message"
						placeholder="Message..."
						className="grow rounded-full bg-transparent border-0 placeholder:font-normal placeholder:text-sm px-4 focus:ring-0"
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
