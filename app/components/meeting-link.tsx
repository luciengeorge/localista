import {ExternalLinkIcon} from 'lucide-react'
import {Link} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {useIsPending} from '~/hooks/use-is-pending'
import {type LoaderReturnType} from '~/routes/settings+/integrations'
import {Form} from './forms'
import {Spinner} from './spinner'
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
			<CardHeader className="font-heading uppercase !p-0">
				<Link
					to={meetingLink.link}
					target="_blank"
					rel="noreferrer"
					className="flex items-baseline gap-1 text-foreground"
				>
					{meetingLink.name} <ExternalLinkIcon className="size-[13px]" />
				</Link>
			</CardHeader>
			<CardContent className="!p-0 flex items-center justify-between w-full">
				<span className="leading-normal text-muted-foreground font-heading !text-xs !font-normal relative -top-px">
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
					>
						Remove link
						<Spinner active={isLoading} className="text-destructive" />
					</Button>
				</Form>
			</CardContent>
		</Card>
	)
}
