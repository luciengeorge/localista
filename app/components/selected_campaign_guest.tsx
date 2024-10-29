import {Cancel01Icon} from '@hugeicons/react'
import {Await, Link, useLoaderData, useSearchParams} from '@remix-run/react'
import {Suspense} from 'react'
import {type loader as campaignLoader} from '~/routes/events+/$id_+/campaign_.summary'
import {ContactAvatar} from './contact_avatar'
// import {Badge} from './ui/badge'

export function SelectedCampaignGuest() {
	const {selectedContact} = useLoaderData<typeof campaignLoader>()
	const [, setSearchParams] = useSearchParams()

	return (
		<Suspense fallback={<div>Loading...</div>}>
			<Await resolve={selectedContact} errorElement={<div>Error</div>}>
				{contact =>
					!contact ? null : (
						<div className="relative flex flex-col gap-3">
							<div className="top-0 right-0 absolute">
								<button
									type="button"
									onClick={() =>
										setSearchParams(prev => {
											prev.delete('guestId')
											prev.set('override', '1')
											return prev
										})
									}
								>
									<span className="sr-only">Unselect guest</span>
									<Cancel01Icon className="size-4 text-gray-500 hover:text-black" />
								</button>
							</div>
							<div className="flex items-center gap-3">
								<ContactAvatar contact={contact} className="size-14" />
								<span>
									{contact.firstName} {contact.lastName}
								</span>
							</div>
							<span className="font-semibold text-secondary-500">
								About the contact
							</span>
							<div className="flex flex-col">
								<span className="font-semibold">Email</span>
								<span>{contact.email}</span>
							</div>
							<div className="flex flex-col">
								<span className="font-semibold">Phone Number</span>
								<span>{contact.phone || 'N/A'}</span>
							</div>
							<div className="flex flex-col">
								<span className="font-semibold">Instagram</span>
								{contact.instagramHandle ? (
									<Link
										to={`https://instagram.com/${
											contact.instagramHandle?.startsWith('@')
												? contact.instagramHandle.slice(1)
												: contact.instagramHandle
										}`}
										target="_blank"
									>
										{contact.instagramHandle?.startsWith('@')
											? contact.instagramHandle
											: `@${contact.instagramHandle}`}
									</Link>
								) : (
									<span>N/A</span>
								)}
							</div>
							<div className="flex flex-col">
								<span className="font-semibold">Preferred Channel</span>
								<span>{contact.preferredCommunicationChannel}</span>
							</div>
							<div className="flex flex-col">
								<span className="font-semibold">Tags</span>
								<div className="flex flex-wrap gap-3">
									{/* {contact.contactTags.length > 0 ? (
										contact.contactTags.map(contactTag => (
											<Badge key={contactTag.id}>{contactTag.tag.name}</Badge>
										))
									) : (
										<span>No tags</span>
									)} */}
								</div>
							</div>
						</div>
					)
				}
			</Await>
		</Suspense>
	)
}
