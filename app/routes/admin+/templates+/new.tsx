import {ArrowLeft01Icon} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {H1} from '~/components/ui/heading'
import {TemplateForm, action} from './__template_form'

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
