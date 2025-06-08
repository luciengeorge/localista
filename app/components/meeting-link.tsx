import {useIsPending} from '@/hooks/use-is-pending'
import {type LoaderReturnType} from '@/routes/settings+/integrations'
import {ExternalLinkIcon} from 'lucide-react'
import {Link} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {Form} from './forms'
import {Button} from './ui/button'
import {Card, CardContent, CardHeader} from './ui/card'

export function MeetingLink({
	meetingLink,
}: {
	meetingLink: Awaited<LoaderReturnType['meetingLinks']>[0]
}) {
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	return (
		<Card className="flex flex-col !p-3" key={meetingLink.id}>
			<CardHeader className="!p-0 font-heading uppercase">
				<Link
					to={meetingLink.link}
					target="_blank"
					rel="noreferrer"
					className="flex items-baseline gap-1 text-foreground"
				>
					{meetingLink.name} <ExternalLinkIcon className="size-[13px]" />
				</Link>
			</CardHeader>
			<CardContent className="flex w-full items-center justify-between !p-0">
				<span className="relative -top-px font-heading !text-xs !font-normal leading-normal text-muted-foreground">
					{meetingLink.event.title}
				</span>
				<Form
					method="post"
					navigate={false}
					action={`/api/hubspot/meeting-links/${meetingLink.id}`}
					className="shrink-0"
				>
					<Button
						type="submit"
						variant="link-destructive"
						size="sm"
						disabled={isLoading}
						loading={isLoading}
					>
						Remove link
					</Button>
				</Form>
			</CardContent>
		</Card>
	)
}
