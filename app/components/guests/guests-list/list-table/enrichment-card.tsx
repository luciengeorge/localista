import {Badge} from '@/components/ui/badge'
import {Card} from '@/components/ui/card'
import {useIsMobile} from '@/hooks/use-mobile'
import {cn} from '@/utils/misc/misc'
import {CorporateIcon} from '@hugeicons/react'
import {LoaderCircle} from 'lucide-react'
import {Link} from 'react-router'
import {EnrichmentStatus, type Enrichment} from '~/prisma/client'

export function EnrichmentCard({
	enrichment,
}: {
	enrichment: Pick<
		Enrichment,
		| 'id'
		| 'firstName'
		| 'lastName'
		| 'companyName'
		| 'companyPosition'
		| 'eventId'
		| 'status'
	>
}) {
	const isMobile = useIsMobile()

	return (
		<Card
			className={cn(
				'cursor-pointer hover:ring-1 hover:border-border hover:ring-border transition-all relative isolate',
				{'bg-white': isMobile},
			)}
		>
			{enrichment.status === EnrichmentStatus.PENDING ? (
				<div className="absolute top-3 right-3 text-muted-foreground text-xs italic flex items-center gap-x-2">
					enriching...{' '}
					<LoaderCircle className="size-5 text-primary animate-spin" />
				</div>
			) : (
				<div className="absolute top-3 right-3 text-muted-foreground flex items-center gap-x-2">
					<Badge variant="destructive" size="sm">
						enrichment failed
					</Badge>
				</div>
			)}
			<div className="flex flex-col justify-between h-full gap-y-2 p-3">
				<div className="flex items-center gap-x-2">
					<div className="flex items-center justify-center rounded-full bg-secondary-100 shrink-0 size-10">
						{enrichment.firstName?.[0]}
						{enrichment.lastName?.[0]}
					</div>
					<div>
						<p>
							<Link
								to={`/events/${enrichment.eventId}/guests/enrichments/${enrichment.id}`}
								prefetch="intent"
								preventScrollReset
								className="!text-foreground text-lg"
							>
								<span className="absolute inset-0" />
								{`${enrichment.firstName} ${enrichment.lastName}`}
							</Link>
						</p>
						{enrichment.companyName ? (
							<p className="flex items-center gap-x-2 text-sm font-medium font-heading text-foreground/90 uppercase">
								<CorporateIcon className="size-4" strokeWidth={2} />
								<span className="text-inherit font-heading">
									{enrichment.companyName}
								</span>
							</p>
						) : null}
						<p className="text-xs text-muted-foreground font-heading uppercase">
							{enrichment.companyPosition}
						</p>
					</div>
				</div>
			</div>
		</Card>
	)
}
