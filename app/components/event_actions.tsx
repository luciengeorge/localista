import {UserMultipleIcon} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {PencilEditIcon} from './icons/pencil_edit_icon'
import {SendIcon} from './icons/send_icon'
import {Card, CardContent, CardFooter, CardHeader} from './ui/card'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

export function EventActions({eventId}: {eventId: string}) {
	return (
		<div className="border p-6 rounded-lg flex flex-col gap-10">
			<h3 className="shrink-0">Actions</h3>
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
				<Link to="./guests" prefetch="intent">
					<Card className="flex flex-col justify-between">
						<CardHeader className="items-end">
							<Select defaultValue="not-started">
								<SelectTrigger className="max-w-[180px]">
									<SelectValue placeholder="Status" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="not-started">Not Started</SelectItem>
									<SelectItem value="in-progress">In Progress</SelectItem>
									<SelectItem value="completed">Completed</SelectItem>
								</SelectContent>
							</Select>
						</CardHeader>
						<CardContent className="flex flex-col items-center justify-center gap-10">
							<div className="flex w-full flex-col items-center justify-center gap-6">
								<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
									<UserMultipleIcon
										className="size-10 text-primary"
										aria-hidden="true"
									/>
								</div>
								<h4 className="text-center">Guest List</h4>
							</div>
						</CardContent>
						<CardFooter className="bg-secondary-50 rounded-b-xl items-center justify-center pt-6 text-center">
							Start building your guest list now
						</CardFooter>
					</Card>
				</Link>
				<Link
					to={{pathname: './templates', search: `?eventId=${eventId}`}}
					prefetch="intent"
				>
					<Card className="flex flex-col justify-between">
						<CardHeader className="items-end">
							<Select defaultValue="not-started">
								<SelectTrigger className="max-w-[180px]">
									<SelectValue placeholder="Status" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="not-started">Not Started</SelectItem>
									<SelectItem value="in-progress">In Progress</SelectItem>
									<SelectItem value="completed">Completed</SelectItem>
								</SelectContent>
							</Select>
						</CardHeader>
						<CardContent className="flex flex-col items-center justify-center gap-10">
							<div className="flex w-full flex-col items-center justify-center gap-6">
								<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
									<PencilEditIcon
										className="size-10 text-primary"
										aria-hidden="true"
									/>
								</div>
								<h4 className="text-center">Templates</h4>
							</div>
						</CardContent>
						<CardFooter className="bg-secondary-50 rounded-b-xl items-center justify-center pt-6 text-center">
							Share templates with your team
						</CardFooter>
					</Card>
				</Link>
				<Link to="./campaigns" prefetch="intent">
					<Card className="flex flex-col justify-between">
						<CardHeader className="items-end">
							<Select defaultValue="not-started">
								<SelectTrigger className="max-w-[180px]">
									<SelectValue placeholder="Status" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="not-started">Not Started</SelectItem>
									<SelectItem value="in-progress">In Progress</SelectItem>
									<SelectItem value="completed">Completed</SelectItem>
								</SelectContent>
							</Select>
						</CardHeader>
						<CardContent className="flex flex-col items-center justify-center gap-10 grow">
							<div className="flex w-full flex-col items-center justify-center gap-6">
								<div className="mx-auto flex size-20 flex-shrink-0 items-center justify-center rounded-full bg-background sm:mx-0">
									<SendIcon
										className="size-10 text-primary"
										aria-hidden="true"
									/>
								</div>
								<h4 className="text-center">Campaign Builder</h4>
							</div>
						</CardContent>
						<CardFooter className="bg-secondary-50 rounded-b-xl items-center justify-center pt-6 text-center">
							Invite your guests seamlessly
						</CardFooter>
					</Card>
				</Link>
			</div>
		</div>
	)
}
