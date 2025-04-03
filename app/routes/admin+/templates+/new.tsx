import {ArrowLeft01Icon} from '@hugeicons/react'
import mailyStylesheet from '@maily-to/core/style.css?url'
import type {LinksFunction} from '@remix-run/node'
import {Link} from '@remix-run/react'
import {H1} from '~/components/ui/heading'
import {TemplateForm, action} from './__template_form'

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: mailyStylesheet}]
}

export {action}

export const handle = {
	breadcrumb: 'New',
}

export async function loader() {
	return {}
}

export default function NewTemplate() {
	return (
		<div className="space-y-3">
			<Link to="/admin/templates" className="flex items-center gap-1">
				<ArrowLeft01Icon className="size-4" />
				<span>back to templates</span>
			</Link>
			<H1>Create a template</H1>
			<TemplateForm />
		</div>
	)
}
