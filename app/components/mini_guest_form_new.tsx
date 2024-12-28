import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {ViewFieldType} from '@prisma/client'
import {Link, useFetcher, useParams} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useEffect} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {
	MiniGuestFormSchema,
	type action as miniGuestFormAction,
	type loader as miniGuestFormLoader,
} from '~/routes/api+/mini_guest_forms+/route'
import {serialize} from '~/routes/events+/$id+/guests'
import {cn} from '~/utils/misc'
import {ErrorList, Field} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {MiniguestFormFieldFieldset} from './mini_guest_form_field_fieldset'
import {Spinner} from './spinner'
import {Button, buttonVariants} from './ui/button'
import {SheetFooter} from './ui/sheet'

export function NewMiniGuestForm() {
	const fetcher = useFetcher<typeof miniGuestFormAction>()
	const customFieldsFetcher = useFetcher<typeof miniGuestFormLoader>()
	const params = useParams()
	const [tab] = useQueryState('tab')
	const [query] = useQueryState('q')

	const [form, fields] = useForm({
		constraint: getZodConstraint(MiniGuestFormSchema),
		lastResult:
			fetcher.data?.status === 'error' ? fetcher.data.result : undefined,
		defaultValue: {
			title: '',
			eventId: params.id,
			guestId: params.guestId,
			fields: [{fieldType: ViewFieldType.CORE}],
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: MiniGuestFormSchema})
		},
	})

	const viewFields = fields.fields.getFieldList()
	const formAction = '/api/mini_guest_forms'
	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)

	useEffect(() => {
		console.log(customFieldsFetcher.state)

		if (customFieldsFetcher.state === 'idle' && !customFieldsFetcher.data) {
			customFieldsFetcher.load('/api/mini_guest_forms')
		}
	}, [customFieldsFetcher])

	return (
		<fetcher.Form
			method="post"
			action={formAction}
			{...getFormProps(form)}
			className="flex flex-col grow gap-3 justify-between overflow-y-auto px-1"
		>
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
			<input {...getInputProps(fields.guestId, {type: 'hidden'})} />
			<div>
				<Field
					inputProps={{
						...getInputProps(fields.title, {type: 'text'}),
						placeholder: 'Enter a title',
					}}
					labelProps={{children: 'Title', htmlFor: fields.title.id}}
					errors={fields.title.errors}
				/>
				<ul className="space-y-3">
					{viewFields.map((field, index) => (
						<li key={field.key}>
							<MiniguestFormFieldFieldset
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
						onClick={() =>
							form.insert({
								name: fields.fields.name,
								defaultValue: {fieldType: ViewFieldType.CORE},
							})
						}
						variant="link"
						className="group flex gap-3 items-center !outline-none !border-0 !ring-0"
					>
						<span>add a field</span>
					</Button>
				</div>
				<InputErrorWrapper>
					{fields.fields.errors ? (
						<ErrorList errors={fields.fields.errors} />
					) : null}
				</InputErrorWrapper>
			</div>
			<SheetFooter className="flex flex-row gap-3 items-center">
				<Link
					to={serialize({tab, q: query, detailsTab: 'about'})}
					className={cn(buttonVariants({variant: 'default'}), 'flex-1')}
				>
					Cancel
				</Link>
				<Button type="submit" className="flex-1 relative" disabled={isPending}>
					Add
					<Spinner
						className="size-4 absolute inset-y-0 h-full right-3"
						active={isLoading}
					/>
				</Button>
			</SheetFooter>
		</fetcher.Form>
	)
}
