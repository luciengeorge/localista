import {
	DashboardSquare01Icon,
	MailOpenIcon,
	UserMultipleIcon,
} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import pluralize from 'pluralize'
import {cn} from '~/utils/misc'
import {Badge} from './ui/badge'
import {Button, buttonVariants} from './ui/button'
import {Card, CardContent, CardFooter, CardHeader} from './ui/card'

export function EventActions({
	guestCount,
	templateCount,
}: {
	guestCount: number
	templateCount: number
}) {
	return (
		<div className="border p-6 rounded-xl flex flex-col gap-10">
			<h3 className="shrink-0">Actions</h3>
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
				<Card className="flex flex-col justify-between transition-shadow relative">
					<span className="absolute top-0 flex items-center justify-center right-6 text-9xl h-3/4 text-primary-600/70">
						1
					</span>
					<CardHeader className="items-end">
						{guestCount === 0 ? (
							<Badge variant="default">Not started</Badge>
						) : (
							<Badge variant="success">
								{pluralize('guest', guestCount, true)}
							</Badge>
						)}
					</CardHeader>
					<CardContent className="flex flex-col items-center justify-center gap-10 relative z-10">
						<div className="flex w-full flex-col items-center justify-center gap-6">
							<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
								<UserMultipleIcon
									className="size-10 text-primary"
									aria-hidden="true"
								/>
							</div>
							<div>
								<h4 className="text-center">Guest List</h4>
								<p className="text-center">
									{guestCount === 0 ? 'Start' : 'Continue'} building your guest
									list now
								</p>
							</div>
						</div>
					</CardContent>
					<CardFooter className="bg-secondary-50 rounded-b-xl items-center justify-center pt-6 text-center">
						<Link
							to={`./guests`}
							className={cn(buttonVariants({variant: 'primary'}), 'w-full')}
							prefetch="intent"
						>
							{guestCount === 0 ? 'Start' : 'Continue'} building
						</Link>
					</CardFooter>
				</Card>

				<Card
					className={cn(
						'flex flex-col justify-between transition-shadow relative',
						{grayscale: guestCount === 0},
					)}
				>
					<span
						className={cn(
							'absolute top-0 flex items-center justify-center right-6 text-9xl h-3/4',
							guestCount === 0
								? 'text-secondary-600/30'
								: 'text-primary-600/70',
						)}
					>
						2
					</span>
					<CardHeader className="items-end">
						{templateCount === 0 ? (
							<Badge variant="default">Not started</Badge>
						) : (
							<Badge variant="success">
								{pluralize('template', templateCount, true)}
							</Badge>
						)}
					</CardHeader>
					<CardContent className="flex flex-col items-center justify-center gap-10 relative z-10">
						<div className="flex w-full flex-col items-center justify-center gap-6">
							<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
								<MailOpenIcon
									className="size-10 text-primary"
									aria-hidden="true"
								/>
							</div>
							<div>
								<h4 className="text-center">Campaign</h4>
								<p className="text-center">
									{templateCount === 0 ? 'Start' : 'Continue'} building your
									campaign now
								</p>
							</div>
						</div>
					</CardContent>
					<CardFooter className="bg-secondary-50 rounded-b-xl items-center justify-center pt-6 text-center">
						{guestCount === 0 ? (
							<Button disabled className="w-full">
								{templateCount === 0 ? 'Start' : 'Continue'} designing
							</Button>
						) : (
							<Link
								to={`./campaign`}
								className={cn(buttonVariants({variant: 'primary'}), 'w-full')}
								prefetch="intent"
							>
								{templateCount === 0 ? 'Start' : 'Continue'} designing
							</Link>
						)}
					</CardFooter>
				</Card>

				<Card
					className={cn(
						'flex flex-col justify-between transition-shadow relative',
						{grayscale: guestCount === 0 || templateCount === 0},
					)}
				>
					<span
						className={cn(
							'absolute top-0 flex items-center justify-center right-6 text-9xl h-3/4 text-primary-600/70',
							guestCount === 0 || templateCount === 0
								? 'text-secondary-600/30'
								: 'text-primary-600/70',
						)}
					>
						3
					</span>
					<CardHeader className="items-end min-h-[68px]" />
					<CardContent className="flex flex-col items-center justify-center gap-10 grow relative z-10">
						<div className="flex w-full flex-col items-center justify-center gap-6">
							<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
								<DashboardSquare01Icon
									className="size-10 text-primary"
									aria-hidden="true"
								/>
							</div>
							<div>
								<h4 className="text-center">Campaign summary</h4>
								<p className="text-center">View your campaign summary here</p>
							</div>
						</div>
					</CardContent>
					<CardFooter className="bg-secondary-50 rounded-b-xl items-center justify-center pt-6 text-center">
						{guestCount === 0 || templateCount === 0 ? (
							<Button disabled className="w-full">
								View summary
							</Button>
						) : (
							<Link
								to={`./campaign/summary`}
								className={cn(buttonVariants({variant: 'primary'}), 'w-full')}
								prefetch="intent"
							>
								View summary
							</Link>
						)}
					</CardFooter>
				</Card>
			</div>
		</div>
	)
}
