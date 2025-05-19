import overrideDialogStylesheet from '@/assets/stylesheets/override-dialog.css?url'
import {ArrowLeft01Icon} from '@hugeicons/react'
import mailyStylesheet from '@maily-to/core/style.css?url'
import {Link} from 'react-router'
import type {Route} from './+types/new'
import {TemplateForm, action} from './__template_form'

export const links: Route.LinksFunction = () => {
	return [
		{rel: 'stylesheet', href: mailyStylesheet},
		{rel: 'stylesheet', href: overrideDialogStylesheet},
	]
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
			<h1>Create a template</h1>
			<TemplateForm />
		</div>
	)
}
