import {type HugeiconsProps} from '@hugeicons/react'
import {useLocation, useMatches} from 'react-router'
import {z} from 'zod'
import {useIsMobile} from './use-mobile'

const ActionsArraySchema = z.array(
	z.object({
		to: z.string(),
		label: z.string(),
		icon: z
			.custom<
				React.FC<
					Omit<HugeiconsProps, 'ref'> & React.RefAttributes<SVGSVGElement>
				>
			>()
			.optional(),
		variant: z
			.enum([
				'primary',
				'success',
				'default',
				'destructive',
				'warning',
				'outline',
				'outline-muted',
				'secondary',
				'ghost',
				'link',
				'link-destructive',
			])
			.optional(),
	}),
)

const ActionsSchema = z
	.function()
	.args(z.any())
	.returns(ActionsArraySchema)
	.or(ActionsArraySchema)

const BreadcrumbSchema = z.object({
	handle: z.object({
		breadcrumb: z
			.function()
			.args(z.any())
			.returns(z.string())
			.or(z.string())
			.optional(),
		to: z.string().optional(),
		actions: ActionsSchema.optional().default([]),
	}),
	data: z.record(z.string(), z.any()).optional().nullable(),
})

export function useBreadcrumbs() {
	const matches = useMatches()
	const {pathname} = useLocation()
	const isMobile = useIsMobile()

	let breadcrumbs = matches
		.map(match => {
			const breadcrumbFunction = BreadcrumbSchema.safeParse(match)
			const breadcrumb = breadcrumbFunction.success
				? typeof breadcrumbFunction.data.handle.breadcrumb === 'function'
					? breadcrumbFunction.data.handle.breadcrumb(
							breadcrumbFunction.data.data,
						)
					: breadcrumbFunction.data.handle.breadcrumb
				: null
			const to = breadcrumbFunction.success
				? (breadcrumbFunction.data.handle.to ?? match.pathname)
				: match.pathname
			return breadcrumb
				? {
						id: match.id,
						to,
						label: breadcrumb,
					}
				: null
		})
		.filter(Boolean) as {id: string; to: string; label: string}[]
	const currentMatch = matches.find(match => match.pathname === pathname)
	const parsedHandle = BreadcrumbSchema.safeParse(currentMatch)
	const actions = parsedHandle.success
		? typeof parsedHandle.data.handle.actions === 'function'
			? parsedHandle.data.handle.actions(parsedHandle.data.data)
			: parsedHandle.data.handle.actions
		: []
	if ((isMobile && breadcrumbs.length > 3) || breadcrumbs.length > 4) {
		breadcrumbs = [
			breadcrumbs[0]!,
			{
				id: 'ellipsis',
				to: breadcrumbs[breadcrumbs.length - 3]!.to,
				label: '...',
			},
			breadcrumbs[breadcrumbs.length - 2]!,
			breadcrumbs[breadcrumbs.length - 1]!,
		]
	}

	return {breadcrumbs, actions}
}
