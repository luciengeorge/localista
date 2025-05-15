import {TabsSchema} from '@/routes/events+/$id+/guests'
import {isValidUrl} from '@/utils/web-http/web'
import {format, isSameDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {type Meeting} from '~/prisma/client'
import {ContactAvatar} from './contacts/contact-avatar'
import {Badge} from './ui/badge'
import {buttonVariants} from './ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from './ui/card'
import {Link} from './ui/link'

type Props = {
	meeting: Pick<
		Meeting,
		| 'id'
		| 'title'
		| 'startTime'
		| 'endTime'
		| 'timezone'
		| 'outcome'
		| 'location'
	> & {
		meetingParticipants: {
			contact: {
				id: string
				firstName: string
				lastName: string
				guests: {
					id: string
				}[]
				image: {
					id: string
					variants: {
						url: string
					}[]
				} | null
				company: {
					name: string
				} | null
			}
		}[]
	}
	eventId: string
}
export function Meeting({meeting, eventId}: Props) {
	const startDate = toZonedTime(meeting.startTime, meeting.timezone)
	const endDate = toZonedTime(meeting.endTime, meeting.timezone)
	const sameDay = isSameDay(startDate, endDate)
	const startDateString = format(startDate, 'MMM d, yyyy H:mm')
	const endDateString = sameDay
		? format(endDate, 'H:mm')
		: format(endDate, 'MMM d, yyyy H:mm')
	return (
		<Card>
			<CardHeader>
				<div className="flex items-center gap-2 justify-between">
					<CardTitle>{meeting.title}</CardTitle>
					{meeting.outcome ? (
						<Badge
							variant={
								meeting.outcome.includes('SCHEDULED')
									? 'default'
									: 'destructive'
							}
						>
							{meeting.outcome}
						</Badge>
					) : null}
				</div>
				<CardDescription>
					{startDateString} - {endDateString}
				</CardDescription>
			</CardHeader>
			<CardContent>
				<div className="flex items-center justify-between">
					<div className="flex flex-col gap-2">
						{meeting.meetingParticipants.map(participant => (
							<Link
								key={participant.contact.id}
								to={
									participant.contact.guests[0]?.id
										? `/events/${eventId}/guests/${participant.contact.guests[0].id}?tab=${TabsSchema.Values.bookedMeetings}`
										: ''
								}
								className="flex items-center gap-2"
							>
								<ContactAvatar
									fallbackClassName="bg-secondary-100"
									contact={participant.contact}
								/>
								<div className="flex flex-col gap-1">
									<p className="text-sm font-medium">
										{participant.contact.firstName}{' '}
										{participant.contact.lastName}
									</p>
									<p className="text-sm text-muted-foreground">
										{participant.contact.company?.name}
									</p>
								</div>
							</Link>
						))}
					</div>
					{meeting.location && isValidUrl(meeting.location) ? (
						<Link
							to={meeting.location}
							target="_blank"
							rel="noreferrer"
							className={buttonVariants()}
						>
							Join meeting
						</Link>
					) : null}
				</div>
			</CardContent>
		</Card>
	)
}
