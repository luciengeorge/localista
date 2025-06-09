import {Badge} from '@/components/ui/badge'
import {Card} from '@/components/ui/card'
import {useIsMobile} from '@/hooks/use-mobile'
import {cn} from '@/utils/misc/misc'
import {CorporateIcon} from '@hugeicons/react'
import {EnrichmentStatus, type Enrichment} from '@prisma/client'
import {LoaderCircle} from 'lucide-react'
import {Link} from 'react-router'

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
				'relative isolate cursor-pointer transition-all hover:border-border hover:ring-1 hover:ring-border',
				{'bg-white': isMobile},
			)}
		>
			{enrichment.status === EnrichmentStatus.PENDING ? (
				<div className="absolute right-3 top-3 flex items-center gap-x-2 text-xs italic text-muted-foreground">
					enriching...{' '}
					<LoaderCircle className="size-5 animate-spin text-primary" />
				</div>
			) : (
				<div className="absolute right-3 top-3 flex items-center gap-x-2 text-muted-foreground">
					<Badge variant="destructive" size="sm">
						enrichment failed
					</Badge>
				</div>
			)}
			<div className="flex h-full flex-col justify-between gap-y-2 p-3">
				<div className="flex items-center gap-x-2">
					<div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary-100">
						{enrichment.firstName?.[0]}
						{enrichment.lastName?.[0]}
					</div>
					<div>
						<p>
							<Link
								to={`/events/${enrichment.eventId}/guests/enrichments/${enrichment.id}`}
								prefetch="intent"
								preventScrollReset
								className="text-lg !text-foreground"
							>
								<span className="absolute inset-0" />
								{`${enrichment.firstName} ${enrichment.lastName}`}
							</Link>
						</p>
						{enrichment.companyName ? (
							<p className="flex items-center gap-x-2 font-heading text-sm font-medium uppercase text-foreground/90">
								<CorporateIcon className="size-4" strokeWidth={2} />
								<span className="c-text-inherit font-heading">
									{enrichment.companyName}
								</span>
							</p>
						) : null}
						<p className="font-heading text-xs uppercase text-muted-foreground">
							{enrichment.companyPosition}
						</p>
					</div>
				</div>
			</div>
		</Card>
	)
}
