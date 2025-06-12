import {useIsPending} from '@/hooks/use-is-pending'
import {cn} from '@/utils/misc/misc'
import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint} from '@conform-to/zod'
import {Search01Icon} from '@hugeicons/react'
import {LoaderCircle} from 'lucide-react'
import {useQueryState} from 'nuqs'
import {Form, useNavigate} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {Field} from './forms'

const SearchFormSchema = z.object({
	q: z.string().optional(),
})

export function SearchForm({
	placeholder,
	showClearButton = true,
	className,
	id = 'search-form',
}: {
	placeholder?: string
	showClearButton?: boolean
	className?: string
	id?: string
}) {
	const navigate = useNavigate()
	const [q, setQ] = useQueryState('q')
	const [form, fields] = useForm({
		id,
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

	return (
		<Form
			method="GET"
			className={cn(
				'flex w-full flex-wrap items-center justify-center gap-2',
				className,
			)}
			{...getFormProps(form)}
		>
			<div className="relative w-full">
				<Field
					labelProps={{children: 'Search', className: 'sr-only'}}
					inputProps={{
						...getInputProps(fields.q, {type: 'text'}),
						placeholder: placeholder ?? 'Search',
						className: '!rounded-xl',
					}}
					className="flex-1"
					errorWrapperClassName="!min-h-0 !pb-0 !pt-0"
					inputWrapperClassName="!mt-0"
					prefix={<Search01Icon className="size-4 shrink-0" />}
					suffix={
						isLoading ? (
							<LoaderCircle className="size-5 animate-spin text-primary" />
						) : null
					}
					showClearButton={showClearButton}
					onClear={() => setQ(null)}
				/>
				<button type="submit" className="sr-only">
					search
				</button>
			</div>
		</Form>
	)
}
