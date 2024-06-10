import {
	Dialog,
	DialogPanel,
	Transition,
	TransitionChild,
} from '@headlessui/react'
import {XMarkIcon} from '@heroicons/react/24/outline'
import {Link, useFetcher} from '@remix-run/react'
import clsx from 'clsx'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {useEffect, useState} from 'react'
import {Fragment} from 'react/jsx-runtime'
import {type loader} from '~/routes/events+/$id'
import {formatAddress} from '~/utils/event_address'
import {formatDateTime} from '~/utils/misc'
import {Badge} from './badge'
import {buttonVariants} from './button'
import {LocalistaEnvelope} from './icons/localista_envelope'

export function EventPanel({
	eventId,
	setEventId,
}: {
	eventId: string | null
	setEventId: React.Dispatch<React.SetStateAction<string | null>>
}) {
	const fetcher = useFetcher<typeof loader>()

	useEffect(() => {
		if (!eventId) return
		if (
			fetcher.state === 'idle' &&
			(!fetcher.data || fetcher.data.event.id !== eventId)
		) {
			fetcher.load(`/events/${eventId}`)
		}
	}, [eventId, fetcher])

	const data = fetcher.data
	const event = data?.event
	const loading =
		fetcher.state === 'loading' ||
		!event ||
		(fetcher.data?.event.id !== eventId && eventId !== null)
	const formattedAddress = event?.address ? formatAddress(event.address) : null

	const startDate = event ? toZonedTime(event.startDate, event.timezone) : null
	const endDate = event ? toZonedTime(event.endDate, event.timezone) : null
	const [imageLoaded, setImageLoaded] = useState(false)

	return (
		<Transition show={!!eventId} as={Fragment}>
			<Dialog className="relative z-10" onClose={() => setEventId(null)}>
				<TransitionChild
					as={Fragment}
					enter="ease-in-out duration-300"
					enterFrom="opacity-0"
					enterTo="opacity-100"
					leave="ease-in-out duration-300"
					leaveFrom="opacity-100"
					leaveTo="opacity-0"
				>
					<div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
				</TransitionChild>

				<div className="fixed inset-0 overflow-hidden">
					<div className="absolute inset-0 overflow-hidden">
						<div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10 sm:pl-16">
							<TransitionChild
								as={Fragment}
								enter="transform transition ease-in-out duration-300"
								enterFrom="translate-x-full"
								enterTo="translate-x-0"
								leave="transform transition ease-in-out duration-300"
								leaveFrom="translate-x-0"
								leaveTo="translate-x-full"
							>
								<DialogPanel className="pointer-events-auto w-screen max-w-md">
									<div className="flex h-full flex-col overflow-y-scroll bg-background shadow-xl">
										<div className="px-4 py-6 sm:px-6 border-b">
											<div className="flex items-center justify-between">
												{loading ? (
													<div className="h-5 grow bg-secondary-300 rounded-full animate-pulse"></div>
												) : (
													<h2
														id="slide-over-heading"
														className="text-base font-semibold leading-6 text-secondary-950"
													>
														{event.title}
													</h2>
												)}
												<div className="ml-3 flex h-7 items-center">
													<button
														type="button"
														className="relative rounded-md text-gray-400 hover:text-secondary-500 focus:ring-2 focus:ring-primary-500"
														onClick={() => setEventId(null)}
													>
														<span className="absolute -inset-2.5" />
														<span className="sr-only">Close panel</span>
														<XMarkIcon className="h-6 w-6" aria-hidden="true" />
													</button>
												</div>
											</div>
										</div>
										<div className="pb-1 sm:pb-6">
											<div className="mt-6 px-4 sm:mt-8 sm:flex sm:items-end sm:px-6">
												<div className="sm:flex-1">
													<div className="flex items-center justify-between">
														{loading ? (
															<>
																<div className="h-5 w-48 bg-secondary-300 rounded-full animate-pulse" />
																<div className="h-5 w-10 bg-secondary-300 rounded-full animate-pulse" />
															</>
														) : (
															<>
																<h3 className="text-xl font-bold text-secondary-950 sm:text-2xl">
																	{event.title}
																</h3>
																<Badge
																	variant={event.draft ? 'default' : 'success'}
																>
																	{event.draft ? 'Draft' : 'Live'}
																</Badge>
															</>
														)}
													</div>

													{loading ? (
														<div className="h-96 w-full bg-secondary-300 rounded-lg my-4 animate-pulse" />
													) : event.image?.variants[0]?.url ? (
														<img
															src={event.image.variants[0].url}
															alt={event.title}
															onLoad={() => setImageLoaded(true)}
															className={clsx(
																'w-full h-96 object-cover object-center my-4 rounded-lg',
																{
																	'animate-bg-pulse': !imageLoaded,
																},
															)}
														/>
													) : (
														<div className="h-96 w-full bg-primary-300 rounded-lg my-4  flex items-center justify-center">
															<LocalistaEnvelope className="size-1/4" />
														</div>
													)}
												</div>
											</div>
											<div className="px-4 pb-5 pt-5 sm:px-0 sm:pt-0">
												<dl className="space-y-8 px-4 sm:space-y-6 sm:px-6">
													<div>
														<dt className="text-sm font-medium text-secondary-500 sm:w-40 sm:flex-shrink-0">
															Description
														</dt>
														<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
															{loading ? (
																<div className="flex flex-col gap-2">
																	<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse"></div>
																	<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse"></div>
																	<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse"></div>
																	<div className="h-3 w-3/4 bg-secondary-300 rounded-full animate-pulse"></div>
																</div>
															) : (
																<p>{event.description}</p>
															)}
														</dd>
													</div>
													<div>
														<dt className="text-sm font-medium text-secondary-500 sm:w-40 sm:flex-shrink-0">
															Location
														</dt>
														{loading ? (
															<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse"></div>
														) : formattedAddress ? (
															<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
																{formattedAddress}
															</dd>
														) : (
															<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
																Not Provided
															</dd>
														)}
													</div>
													<div>
														<dt className="text-sm font-medium text-secondary-500 sm:w-40 sm:flex-shrink-0">
															Starts at
														</dt>
														{loading ? (
															<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse"></div>
														) : startDate ? (
															<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
																<time
																	dateTime={format(
																		startDate,
																		'yyyy-MM-dd HH:mm',
																	)}
																>
																	{formatDateTime(startDate)}
																</time>
															</dd>
														) : (
															<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
																Not Provided
															</dd>
														)}
													</div>
													<div>
														<dt className="text-sm font-medium text-secondary-500 sm:w-40 sm:flex-shrink-0">
															Ends at
														</dt>
														{loading ? (
															<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse"></div>
														) : endDate ? (
															<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
																<time
																	dateTime={format(endDate, 'yyyy-MM-dd HH:mm')}
																>
																	{formatDateTime(endDate)}
																</time>
															</dd>
														) : (
															<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
																Not Provided
															</dd>
														)}
													</div>
													<div>
														<dt className="text-sm font-medium text-secondary-500 sm:w-40 sm:flex-shrink-0">
															Max Capacity
														</dt>
														<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
															{loading ? (
																<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse"></div>
															) : (
																<p>{event.capacity}</p>
															)}
														</dd>
													</div>
													<div>
														<dt className="text-sm font-medium text-secondary-500 sm:w-40 sm:flex-shrink-0">
															Public Guest List
														</dt>
														<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
															{loading ? (
																<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse"></div>
															) : (
																<Badge
																	variant={
																		event.publicGuestList
																			? 'success'
																			: 'default'
																	}
																>
																	{event.publicGuestList ? 'Yes' : 'No'}
																</Badge>
															)}
														</dd>
													</div>
													<div>
														<dt className="text-sm font-medium text-secondary-500 sm:w-40 sm:flex-shrink-0">
															Guest List Approval
														</dt>
														<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
															{loading ? (
																<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse"></div>
															) : (
																<Badge
																	variant={
																		event.guestListApproval
																			? 'success'
																			: 'default'
																	}
																>
																	{event.guestListApproval ? 'Yes' : 'No'}
																</Badge>
															)}
														</dd>
													</div>
													{/* <div>
														<dt className="text-sm font-medium text-secondary-500 sm:w-40 sm:flex-shrink-0">
															Questions
														</dt>
														<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2">
															{loading ? (
																<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse"></div>
															) : event.questions.length > 0 ? (
																<ul className="list-disc pl-6">
																	{event.questions.map(question => (
																		<li key={question.id}>
																			{question.question}
																		</li>
																	))}
																</ul>
															) : (
																<p className="text-gray-500">No questions</p>
															)}
														</dd>
													</div> */}
													{event ? (
														<div>
															<dt className="text-sm font-medium text-secondary-500 sm:w-40 sm:flex-shrink-0">
																<p className="sr-only">View event details</p>
															</dt>
															<dd className="mt-1 text-sm text-secondary-950 sm:col-span-2 flex justify-end">
																<Link
																	to={`/events/${event.id}`}
																	className={buttonVariants({
																		variant: 'default',
																	})}
																>
																	View event details
																</Link>
															</dd>
														</div>
													) : null}
												</dl>
											</div>
										</div>
									</div>
								</DialogPanel>
							</TransitionChild>
						</div>
					</div>
				</div>
			</Dialog>
		</Transition>
	)
}
