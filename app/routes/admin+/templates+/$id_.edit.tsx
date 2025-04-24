import {invariantResponse} from '@epic-web/invariant'
import {ArrowLeft01Icon} from '@hugeicons/react'
import mailyStylesheet from '@maily-to/core/style.css?url'
import {Link} from 'react-router'
import overrideDialogStylesheet from '~/assets/stylesheets/override-dialog.css?url'
import {prisma} from '~/utils/data/db.server'
import type {Route} from './+types/$id_.edit'
import {TemplateForm, action} from './__template_form'

export const links: Route.LinksFunction = () => {
	return [
		{rel: 'stylesheet', href: mailyStylesheet},
		{rel: 'stylesheet', href: overrideDialogStylesheet},
	]
}

export {action}

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: (data: LoaderReturnType) => data.template?.name,
}

export async function loader({params}: Route.LoaderArgs) {
	const templateId = params.id
	invariantResponse(templateId, 'Template ID is required', {status: 400})

	const template = await prisma.template.findUnique({
		where: {id: templateId},
		select: {name: true, channel: true, id: true, body: true, rawBody: true},
	})
	invariantResponse(template, 'Template not found', {status: 404})

	return {template}
}

export default function EditTemplate({loaderData}: Route.ComponentProps) {
	const {template} = loaderData
	return (
		<div className="space-y-3">
			<Link to="/admin/templates" className="flex items-center gap-1">
				<ArrowLeft01Icon className="size-4" />
				<span>back to templates</span>
			</Link>
			<h1>Edit template</h1>
			<TemplateForm template={template} />
		</div>
	)
}
