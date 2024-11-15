import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {Form, useSearchParams} from '@remix-run/react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {useIsPending} from '~/utils/misc'
import {Field} from './forms'
import {Spinner} from './spinner'

const SearchFormSchema = z.object({
	q: z.string().optional(),
})

export function SearchForm() {
	const [searchParams] = useSearchParams()
	const q = searchParams.get('q') ?? ''
	const [form, fields] = useForm({
		id: 'search-form',
		constraint: getZodConstraint(SearchFormSchema),
		defaultValue: {q},
	})
	const isPending = useIsPending({formMethod: 'GET'})
	const isLoading = useSpinDelay(isPending)

	return (
		<Form
			method="GET"
			className="flex w-full flex-wrap items-center justify-center gap-2"
			{...getFormProps(form)}
		>
			<Field
				labelProps={{children: 'Search', className: 'sr-only'}}
				inputProps={{
					...getInputProps(fields.q, {type: 'text'}),
					placeholder: 'Search',
				}}
				className="flex-1"
				errorWrapperClassName="!min-h-0 !pb-0 !pt-0"
				inputWrapperClassName="!mt-0"
				suffix={
					<Spinner
						active={isLoading}
						className="text-primary [&>path]:fill-primary"
					/>
				}
			/>
			<button type="submit" className="sr-only">
				search
			</button>
		</Form>
	)
}
