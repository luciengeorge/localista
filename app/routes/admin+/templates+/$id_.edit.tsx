import {invariantResponse} from '@epic-web/invariant'
import {ArrowLeft01Icon} from '@hugeicons/react'
import mailyStylesheet from '@maily-to/core/style.css?url'
import {type LinksFunction, type LoaderFunctionArgs} from '@remix-run/node'
import {Link, useLoaderData} from '@remix-run/react'
import {H1} from '~/components/ui/heading'
import {prisma} from '~/utils/data/db.server'
import {TemplateForm, action} from './__template_form'

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: mailyStylesheet}]
}

export {action}

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: (data: LoaderReturnType) => data.template?.name,
}

export async function loader({params}: LoaderFunctionArgs) {
	const templateId = params.id
	invariantResponse(templateId, 'Template ID is required', {status: 400})

	const template = await prisma.template.findUnique({
		where: {id: templateId},
		select: {name: true, channel: true, id: true, body: true, rawBody: true},
	})
	invariantResponse(template, 'Template not found', {status: 404})

	return {template}
}

export default function EditTemplate() {
	const {template} = useLoaderData<typeof loader>()
	return (
		<div className="space-y-3">
			<Link to="/admin/templates" className="flex items-center gap-1">
				<ArrowLeft01Icon className="size-4" />
				<span>back to templates</span>
			</Link>
			<H1>Edit template</H1>
			<TemplateForm template={template} />
		</div>
	)
}
