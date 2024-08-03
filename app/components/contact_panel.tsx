import {
	Dialog,
	DialogPanel,
	DialogTitle,
	Menu,
	MenuButton,
	MenuItem,
	MenuItems,
	Transition,
	TransitionChild,
} from '@headlessui/react'
import {EllipsisVerticalIcon, XMarkIcon} from '@heroicons/react/24/outline'
import {Link, useFetcher} from '@remix-run/react'
import {capitalCase} from 'change-case'
import clsx from 'clsx'
import {Fragment, useEffect} from 'react'
import {type loader} from '~/routes/contacts+/$id'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {formatDate} from '~/utils/misc'
import {ContactAvatar} from './contact_avatar'
import {CustomField} from './custom_field'
import {MinusSignIcon} from './icons/minus_icon'
import {Button, buttonVariants} from './ui/button'

export function ContactPanel({
	contactId,
	setContactId,
}: {
	contactId: string | null
	setContactId: React.Dispatch<React.SetStateAction<string | null>>
}) {
	const fetcher = useFetcher<typeof loader>()

	useEffect(() => {
		if (!contactId) return
		if (
			fetcher.state === 'idle' &&
			(!fetcher.data || fetcher.data.contact.id !== contactId)
		) {
			fetcher.load(`/contacts/${contactId}`)
		}
	}, [contactId, fetcher])

	const data = fetcher.data
	const contact = data?.contact
	const loading =
		fetcher.state === 'loading' ||
		!contact ||
		(contact.id !== contactId && contactId !== null)

	return (
		<Transition show={!!contactId} as={Fragment}>
			<Dialog className="relative z-50" onClose={() => setContactId(null)}>
				<TransitionChild
					as={Fragment}
					enter="ease-in-out duration-300"
					enterFrom="opacity-0"
					enterTo="opacity-100"
					leave="ease-in-out duration-300"
					leaveFrom="opacity-100"
					leaveTo="opacity-0"
				>
					<div className="fixed inset-0 bg-black/80 bg-opacity-75 transition-opacity" />
				</TransitionChild>

				<div className="fixed inset-0 overflow-hidden">
					<div className="absolute inset-0 overflow-hidden">
						<div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10 sm:pl-16">
							<TransitionChild
								enter="transform transition ease-in-out duration-300"
								enterFrom="translate-x-full"
								enterTo="translate-x-0"
								leave="transform transition ease-in-out duration-300"
								leaveFrom="translate-x-0"
								leaveTo="translate-x-full"
							>
								<DialogPanel className="pointer-events-auto w-screen max-w-2xl">
									<div className="flex h-full flex-col overflow-y-scroll bg-white shadow-xl">
										<div className="px-4 py-6 sm:px-6">
											<div className="flex items-start justify-between">
												<DialogTitle className="text-base font-semibold leading-6 text-gray-900">
													Profile
												</DialogTitle>
												<div className="ml-3 flex h-7 items-center">
													<button
														type="button"
														className="relative rounded-md bg-white text-gray-400 hover:text-gray-500 focus:ring-2 focus:ring-primary-500"
														onClick={() => setContactId(null)}
													>
														<span className="absolute -inset-2.5" />
														<span className="sr-only">Close panel</span>
														<XMarkIcon className="h-6 w-6" aria-hidden="true" />
													</button>
												</div>
											</div>
										</div>
										<div className="divide-y divide-gray-200">
											<div className="pb-6">
												<div className="h-24 bg-background sm:h-20 lg:h-28" />
												<div className="-mt-12 flow-root px-4 sm:-mt-8 sm:flex sm:items-end sm:px-6 lg:-mt-16">
													<div>
														<div className="-m-1 flex">
															<div className="inline-flex overflow-hidden rounded-lg border-4 border-background h-24 w-24 flex-shrink-0 sm:h-40 sm:w-40 lg:h-48 lg:w-48 bg-white items-center justify-center">
																{loading ? null : (
																	<ContactAvatar
																		contact={contact}
																		className="bg-transparent !size-auto h-full w-full !text-mega text-secondary"
																	/>
																)}
															</div>
														</div>
													</div>
													<div className="mt-6 sm:ml-6 sm:flex-1">
														<div>
															<div className="flex items-center">
																{loading ? (
																	<div className="h-5 grow bg-secondary-300 rounded-full animate-pulse mb-3" />
																) : (
																	<h3
																		id="slide-over-heading"
																		className="text-xl font-bold text-gray-900 sm:text-2xl"
																	>
																		{capitalCase(
																			`${contact.firstName} ${contact.lastName}`,
																		)}
																	</h3>
																)}
															</div>
															{loading ? (
																<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
															) : (
																<Link
																	to={`mailto:${contact.email}`}
																	className="text-sm text-gray-500"
																>
																	{contact.email}
																</Link>
															)}
														</div>
														<div className="mt-5 flex flex-wrap space-y-3 sm:space-x-3 sm:space-y-0">
															<Button className="flex-1">Message</Button>
															<Button variant="default" className="flex-1">
																Call
															</Button>
															<div className="ml-3 inline-flex sm:ml-0">
																<Menu
																	as="div"
																	className="relative inline-block text-left"
																>
																	<MenuButton
																		className={clsx(
																			buttonVariants({
																				variant: 'default',
																			}),
																			'relative !p-2',
																		)}
																	>
																		<span className="absolute -inset-1" />
																		<span className="sr-only">
																			Open options menu
																		</span>
																		<EllipsisVerticalIcon
																			className="h-5 w-5"
																			aria-hidden="true"
																		/>
																	</MenuButton>
																	<Transition
																		enter="transition ease-out duration-100"
																		enterFrom="transform opacity-0 scale-95"
																		enterTo="transform opacity-100 scale-100"
																		leave="transition ease-in duration-75"
																		leaveFrom="transform opacity-100 scale-100"
																		leaveTo="transform opacity-0 scale-95"
																	>
																		<MenuItems className="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
																			<div className="py-1">
																				<MenuItem>
																					{({focus}) => (
																						<Link
																							to="#"
																							className={clsx(
																								focus
																									? 'bg-gray-100 text-gray-900'
																									: 'text-gray-700',
																								'block px-4 py-2 text-sm',
																							)}
																						>
																							View profile
																						</Link>
																					)}
																				</MenuItem>
																				<MenuItem>
																					{({focus}) => (
																						<Link
																							to="#"
																							className={clsx(
																								focus
																									? 'bg-gray-100 text-gray-900'
																									: 'text-gray-700',
																								'block px-4 py-2 text-sm',
																							)}
																						>
																							Copy profile link
																						</Link>
																					)}
																				</MenuItem>
																			</div>
																		</MenuItems>
																	</Transition>
																</Menu>
															</div>
														</div>
													</div>
												</div>
											</div>
											<div className="px-4 py-5 sm:px-0 sm:py-0">
												<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
													<div className="sm:flex sm:px-6 sm:py-5 items-center">
														<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
															Bio
														</dt>
														<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
															{loading ? (
																<div className="flex flex-col gap-2">
																	<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
																</div>
															) : (
																<p>
																	{contact.description || (
																		<MinusSignIcon className="text-gray-400" />
																	)}
																</p>
															)}
														</dd>
													</div>
													<div className="sm:flex sm:px-6 sm:py-5 items-center">
														<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
															Phone
														</dt>
														<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
															{loading ? (
																<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
															) : (
																<span>
																	{contact.phone || (
																		<MinusSignIcon className="text-gray-400" />
																	)}
																</span>
															)}
														</dd>
													</div>
													<div className="sm:flex sm:px-6 sm:py-5 items-center">
														<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
															Birthday
														</dt>
														<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
															{loading ? (
																<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
															) : (
																<span>
																	{contact.birthdate ? (
																		<time dateTime={contact.birthdate}>
																			{formatDate(contact.birthdate)}
																		</time>
																	) : (
																		<MinusSignIcon className="text-gray-400" />
																	)}
																</span>
															)}
														</dd>
													</div>
													<div className="sm:flex sm:px-6 sm:py-5 items-center">
														<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
															Instagram Handle
														</dt>
														<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
															{loading ? (
																<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
															) : (
																<span>
																	{contact.instagramHandle || (
																		<MinusSignIcon className="text-gray-400" />
																	)}
																</span>
															)}
														</dd>
													</div>
													{contact?.client.customFields.map(customField => (
														<CustomContactPanelData
															customField={customField}
															loading={loading}
															contactId={contact?.id}
															key={customField.id}
														/>
													))}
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

function CustomContactPanelData({
	customField,
	contactId,
	loading,
}: {
	customField: EditableContact['client']['customFields'][0]
	contactId: string
	loading: boolean
}) {
	return (
		<div className="sm:flex sm:px-6 sm:py-5 items-center" key={customField.id}>
			<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
				{customField.label}
			</dt>
			<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
				{loading ? (
					<div className="h-3 grow bg-secondary-300 rounded-full animate-pulse" />
				) : (
					<span>
						<CustomField customField={customField} contactId={contactId} />
					</span>
				)}
			</dd>
		</div>
	)
}
