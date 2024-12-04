import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Link, useFetcher} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {
	GuestViewSchema,
	type action as guestViewAction,
} from '~/routes/api+/guestViews+/route'
import {serialize} from '~/routes/events+/$id+/guests'
import {cn} from '~/utils/misc'
import {Field} from './forms'
import {Button, buttonVariants} from './ui/button'
import {SheetFooter} from './ui/sheet'

export function EventViewForm() {
	const fetcher = useFetcher<typeof guestViewAction>()
	const [guestId] = useQueryState('guestId')
	const [tab] = useQueryState('tab')
	const [query] = useQueryState('q')
	const [form, fields] = useForm({
		constraint: getZodConstraint(GuestViewSchema),
		lastResult:
			fetcher.data?.status === 'error' ? fetcher.data.result : undefined,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: GuestViewSchema})
		},
	})

	return (
		<fetcher.Form
			method="post"
			action="/api/guestViews"
			{...getFormProps(form)}
			className="flex flex-col grow gap-3 justify-between"
		>
			<div>
				<AuthenticityTokenInput />
				<HoneypotInputs />
				<Field
					inputProps={{
						...getInputProps(fields.name, {type: 'text'}),
						placeholder: 'Enter a name',
					}}
					labelProps={{children: 'Name', htmlFor: fields.name.id}}
					errors={fields.name.errors}
				/>
			</div>
			<SheetFooter className="flex flex-row gap-3 items-center">
				<Link
					to={serialize({guestId, tab, q: query, detailsTab: 'about'})}
					type="submit"
					className={cn(buttonVariants({variant: 'default'}), 'flex-1')}
				>
					Cancel
				</Link>
				<Button type="submit" className="flex-1">
					Add
				</Button>
			</SheetFooter>
		</fetcher.Form>
	)
}
// 	</div>
