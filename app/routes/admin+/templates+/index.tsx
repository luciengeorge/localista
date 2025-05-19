import {TemplateCard} from '@/components/template_card'
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert'
import {buttonVariants} from '@/components/ui/button'
import {useRouteData} from '@/hooks/use-route-data'
import {type LoaderReturnType} from '@/routes/admin'
import {prisma} from '@/utils/data/db.server'
import {Alert01Icon} from '@hugeicons/react'
import {Link} from 'react-router'
import type {Route} from './+types/index'

export async function loader() {
	const templates = await prisma.template.findMany({
		where: {eventId: null, type: null},
		select: {id: true, rawBody: true, channel: true, name: true},
	})
	return {templates}
}

export default function Templates({loaderData}: Route.ComponentProps) {
	const {templates} = loaderData
	const adminRoute = useRouteData<LoaderReturnType>('routes/admin')
	const user = adminRoute?.user

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between">
				<h1>Templates</h1>
				<Link
					to="/admin/templates/new"
					className={buttonVariants({variant: 'primary'})}
				>
					New template
				</Link>
			</div>
			{templates.length === 0 ? (
				<Alert variant="warning">
					<Alert01Icon />
					<AlertTitle>No templates found</AlertTitle>
					<AlertDescription>
						You can create a new template by clicking{' '}
						<Link to="/admin/templates/new">here</Link>
					</AlertDescription>
				</Alert>
			) : (
				<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
					{templates.map(template => (
						<TemplateCard key={template.id} template={template} user={user} />
					))}
				</div>
			)}
		</div>
	)
}
