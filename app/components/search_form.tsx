import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {MagnifyingGlassIcon} from '@heroicons/react/24/solid'
import {Form, useSearchParams} from '@remix-run/react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {useIsPending} from '~/utils/misc.ts'
import {Button} from './button.tsx'
import {Field} from './forms.tsx'
import {Spinner} from './spinner.tsx'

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
				labelWrapperClassName="!mt-0"
			/>
			<div>
				<Button
					type="submit"
					className="flex items-center justify-center"
					size="icon"
					disabled={isPending}
				>
					<Spinner active={isLoading} />
					{!isLoading && (
						<MagnifyingGlassIcon title="search" width={20} height={20} />
					)}
					<span className="sr-only">Search</span>
				</Button>
			</div>
		</Form>
	)
}
