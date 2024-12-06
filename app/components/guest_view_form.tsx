import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Link, useFetcher} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useEffect} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {
	GuestViewSchema,
	type action as guestViewAction,
	type loader as guestViewLoader,
} from '~/routes/api+/guestViews+/route'
import {serialize} from '~/routes/events+/$id+/guests'
import {cn} from '~/utils/misc'
import {Field} from './forms'
import {Spinner} from './spinner'
import {Button, buttonVariants} from './ui/button'
import {SheetFooter} from './ui/sheet'
import {ViewFieldFieldset} from './view_field_fieldset'

export function GuestViewForm() {
	const customFieldsFetcher = useFetcher<typeof guestViewLoader>()
	const fetcher = useFetcher<typeof guestViewAction>()
	const [guestId] = useQueryState('guestId')
	const [tab] = useQueryState('tab')
	const [query] = useQueryState('q')

	const [form, fields] = useForm({
		constraint: getZodConstraint(GuestViewSchema),
		lastResult:
			fetcher.data?.status === 'error' ? fetcher.data.result : undefined,
		defaultValue: {
			name: '',
			fields: [{}],
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: GuestViewSchema})
		},
	})

	const viewFields = fields.fields.getFieldList()
	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)

	useEffect(() => {
		if (customFieldsFetcher.state === 'idle' && !customFieldsFetcher.data) {
			customFieldsFetcher.load('/api/guestViews')
		}
	}, [customFieldsFetcher])

	return (
		<fetcher.Form
			method="post"
			action="/api/guestViews"
			{...getFormProps(form)}
			className="flex flex-col grow gap-3 justify-between overflow-y-auto px-1"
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
				<ul className="space-y-3">
					{viewFields.map((field, index) => (
						<li key={field.key}>
							<ViewFieldFieldset
								config={field}
								form={form}
								fields={fields}
								index={index}
								customFields={customFieldsFetcher.data?.customFields || []}
							/>
						</li>
					))}
				</ul>
				<div className="flex justify-end">
					<Button
						type="button"
						onClick={() => form.insert({name: fields.fields.name})}
						variant="link"
						className="group flex gap-3 items-center !outline-none !border-0 !ring-0"
					>
						<span>add a field</span>
					</Button>
				</div>
			</div>
			<SheetFooter className="flex flex-row gap-3 items-center">
				<Link
					to={serialize({guestId, tab, q: query, detailsTab: 'about'})}
					className={cn(buttonVariants({variant: 'default'}), 'flex-1')}
				>
					Cancel
				</Link>
				<Button type="submit" className="flex-1" disabled={isPending}>
					Add <Spinner className="size-4" active={isLoading} />
				</Button>
			</SheetFooter>
		</fetcher.Form>
	)
}
