import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {ExternalLinkIcon} from 'lucide-react'
import {useEffect, useRef, useState} from 'react'
import {Link, useFetcher} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {
	type action as hubspotMeetingLinksAction,
	type loader as hubspotMeetingLinksLoader,
} from '~/routes/api+/hubspot+/meeting-links'
import {HubspotCreateMeetingLinkSchema} from '~/utils/hubspot/schemas'
import {cn} from '~/utils/misc/misc'
import {ErrorList} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {Spinner} from './spinner'
import {Button, buttonVariants} from './ui/button'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from './ui/command'
import {Label} from './ui/label'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'
import {ResponsiveSheetClose} from './ui/responsive-sheet'
export function ConnectHubspotMeetingForm({
	connectionId,
}: {
	connectionId: string
}) {
	const [meetingLinkOpen, setMeetingLinkOpen] = useState(false)
	const [eventOpen, setEventOpen] = useState(false)
	const meetingLinkContainerRef = useRef<HTMLDivElement | null>(null)
	const eventContainerRef = useRef<HTMLDivElement | null>(null)
	const fetcher = useFetcher<typeof hubspotMeetingLinksLoader>()
	const submitFetcher = useFetcher<typeof hubspotMeetingLinksAction>()
	const [form, fields] = useForm({
		id: `connect-hubspot-meeting-${connectionId}`,
		constraint: getZodConstraint(HubspotCreateMeetingLinkSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: HubspotCreateMeetingLinkSchema})
		},
	})
	const isPending = submitFetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)
	const selectedMeetingLinkId = useInputControl(fields.meetingLinkId)
	const selectedEventId = useInputControl(fields.eventId)
	const meetingLinks =
		fetcher.data?.status === 'success'
			? fetcher.data.result.meetingLinks || []
			: []
	const events =
		fetcher.data?.status === 'success' ? fetcher.data.result.events || [] : []
	const selectedMeetingLink = meetingLinks.find(
		meetingLink => meetingLink.id === selectedMeetingLinkId.value,
	)
	const selectedEvent = events.find(event => event.id === selectedEventId.value)

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data) {
			fetcher.load('/api/hubspot/meeting-links')
		}
	}, [fetcher])

	return (
		<submitFetcher.Form
			{...getFormProps(form)}
			method="POST"
			action="/api/hubspot/meeting-links"
			className="space-y-2"
		>
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<input
				{...getInputProps(fields.meetingLinkId, {type: 'hidden', value: false})}
				value={selectedMeetingLinkId.value}
			/>
			<input
				{...getInputProps(fields.eventId, {type: 'hidden', value: false})}
				value={selectedEventId.value}
			/>
			<div ref={meetingLinkContainerRef}>
				<Label htmlFor={fields.meetingLinkId.id}>Meeting Link</Label>
				<Popover open={meetingLinkOpen} onOpenChange={setMeetingLinkOpen}>
					<PopoverTrigger asChild>
						<Button
							variant="outline"
							className="w-full justify-start mt-2"
							onClick={() => setMeetingLinkOpen(true)}
						>
							{selectedMeetingLink
								? selectedMeetingLink.name
								: 'Select a meeting calendar'}
						</Button>
					</PopoverTrigger>
					<PopoverContent
						className="w-[var(--radix-popover-trigger-width)] max-w-full p-0"
						align="start"
						container={meetingLinkContainerRef.current}
					>
						<Command>
							<CommandInput placeholder="Find your meeting calendar" />
							<CommandList className="p-1 max-h-96">
								<CommandEmpty
									className={cn({
										'text-destructive':
											fetcher.state === 'idle' &&
											fetcher.data?.status === 'error',
									})}
								>
									{fetcher.state === 'idle' &&
									fetcher.data?.status === 'success'
										? 'No results found'
										: fetcher.state === 'idle' &&
											  fetcher.data?.status === 'error'
											? fetcher.data.message
											: 'Fetching meeting links...'}
								</CommandEmpty>
								<CommandGroup>
									{fetcher.data?.status === 'success'
										? meetingLinks.map(meetingLink => (
												<CommandItem
													key={meetingLink.id}
													onSelect={() => {
														selectedMeetingLinkId.change(meetingLink.id)
														setMeetingLinkOpen(false)
													}}
													className="flex-col items-start gap-2"
												>
													<p className="font-heading uppercase">
														{meetingLink.name}
													</p>
													<Link
														to={meetingLink.link}
														target="_blank"
														rel="noreferrer"
														className="text-muted-foreground flex items-baseline gap-1"
														onClick={e => e.stopPropagation()}
													>
														<span className="leading-normal !text-xs !font-normal relative -top-px">
															{meetingLink.link}
														</span>
														<ExternalLinkIcon className="size-[13px]" />
													</Link>
												</CommandItem>
											))
										: null}
								</CommandGroup>
							</CommandList>
						</Command>
					</PopoverContent>
				</Popover>
			</div>

			<InputErrorWrapper>
				<ErrorList errors={fields.meetingLinkId.errors} />
			</InputErrorWrapper>

			<div ref={eventContainerRef}>
				<Label htmlFor={fields.eventId.id}>Event</Label>
				<Popover open={eventOpen} onOpenChange={setEventOpen}>
					<PopoverTrigger asChild>
						<Button
							variant="outline"
							className="w-full justify-start mt-2"
							onClick={() => setEventOpen(true)}
						>
							{selectedEvent ? selectedEvent.title : 'Select an event'}
						</Button>
					</PopoverTrigger>
					<PopoverContent
						className="w-[var(--radix-popover-trigger-width)] max-w-full p-0"
						align="start"
						container={eventContainerRef.current}
					>
						<Command>
							<CommandInput placeholder="Search for an event" />
							<CommandList className="p-1 max-h-96">
								<CommandEmpty
									className={cn({
										'text-destructive':
											fetcher.state === 'idle' &&
											fetcher.data?.status === 'error',
									})}
								>
									{fetcher.state === 'idle' &&
									fetcher.data?.status === 'success'
										? 'No results found'
										: fetcher.state === 'idle' &&
											  fetcher.data?.status === 'error'
											? fetcher.data.message
											: 'Fetching events...'}
								</CommandEmpty>
								<CommandGroup>
									{fetcher.data?.status === 'success'
										? events.map(event => (
												<CommandItem
													key={event.id}
													onSelect={() => {
														selectedEventId.change(event.id)
														setEventOpen(false)
													}}
													className="flex-col items-start gap-2"
												>
													<p className="font-heading uppercase">
														{event.title}
													</p>
												</CommandItem>
											))
										: null}
								</CommandGroup>
							</CommandList>
						</Command>
					</PopoverContent>
				</Popover>
			</div>

			<InputErrorWrapper>
				{fields.eventId.errors?.length ? (
					<ErrorList errors={fields.eventId.errors} />
				) : form.errors ? (
					<ErrorList errors={form.errors} />
				) : null}
			</InputErrorWrapper>
			<div className="flex items-center justify-between gap-3">
				<ResponsiveSheetClose
					type="button"
					className={cn(
						buttonVariants({variant: 'default', className: 'flex-1'}),
					)}
					disabled={isPending}
				>
					Cancel
				</ResponsiveSheetClose>
				<Button type="submit" className="flex-1" disabled={isPending}>
					Add meeting calendar
					<Spinner active={isLoading} />
				</Button>
			</div>
		</submitFetcher.Form>
	)
}
