import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {MultiplicationSignIcon} from '@hugeicons/react'
import {useQueryState} from 'nuqs'
import {useRef} from 'react'
import {Form, useNavigate} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {useIsPending} from '~/utils/misc'
import {Field} from './forms'
import {Spinner} from './spinner'

const SearchFormSchema = z.object({
	q: z.string().optional(),
})

export function SearchForm({
	showClearButton,
	placeholder,
}: {
	showClearButton?: boolean
	placeholder?: string
}) {
	const navigate = useNavigate()
	const [q, setQ] = useQueryState('q')

	const fieldRef = useRef<HTMLInputElement | null>(null)
	const [form, fields] = useForm({
		id: 'search-form',
		constraint: getZodConstraint(SearchFormSchema),
		defaultValue: {q},
		onSubmit: function (event: React.FormEvent<HTMLFormElement>) {
			event.preventDefault()

			const formElement = event.currentTarget
			const formData = new FormData(formElement)

			const url = new URL(window.location.href)
			const queryValue = formData.get('q')?.toString().trim() || null
			if (queryValue) {
				url.searchParams.set('q', queryValue)
			} else {
				url.searchParams.delete('q')
			}

			navigate(`${url.pathname}?${url.searchParams.toString()}`, {
				replace: true,
			})
		},
	})
	const isPending = useIsPending({formMethod: 'GET'})
	const isLoading = useSpinDelay(isPending)

	function clearSearch() {
		if (fieldRef.current) {
			fieldRef.current.value = ''
			if (q) setQ(null)
		}
	}

	return (
		<Form
			method="GET"
			className="flex w-full flex-wrap items-center justify-center gap-2"
			{...getFormProps(form)}
		>
			<div className="w-full relative">
				<Field
					ref={fieldRef}
					labelProps={{children: 'Search', className: 'sr-only'}}
					inputProps={{
						...getInputProps(fields.q, {type: 'text'}),
						placeholder: placeholder ?? 'Search',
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
				{showClearButton && fields.q.value ? (
					<button
						type="button"
						className="z-10 absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-destructive transition-colors"
						onClick={clearSearch}
					>
						<span className="sr-only">clear fields</span>
						<MultiplicationSignIcon className="size-4" />
					</button>
				) : null}
			</div>
		</Form>
	)
}
