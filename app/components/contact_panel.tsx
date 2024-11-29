import {useNavigate} from '@remix-run/react'
import {parseAsBoolean, parseAsInteger, useQueryState} from 'nuqs'
import {useCallback} from 'react'
import {serialize, type LoaderReturnType} from '~/routes/contacts+'
import {Contact} from './contact'
import {ContactEdit} from './contact_edit'
import {ContactNew} from './contact_new'
import {Sheet, SheetContent} from './ui/sheet'
export function ContactPanel({
	contact,
	formCustomFields,
}: {
	contact: LoaderReturnType['contact']
	formCustomFields: LoaderReturnType['formCustomFields']
}) {
	const [contactIdParam] = useQueryState('contactId')
	const [editParam] = useQueryState('edit', parseAsBoolean)
	const [newParam] = useQueryState('new', parseAsBoolean)
	const [page] = useQueryState('page', parseAsInteger.withDefault(1))
	const navigate = useNavigate()

	const onOpenChange = useCallback(
		(open: boolean) => {
			if (!open) {
				navigate(serialize({contactId: null, edit: null, new: null, page}))
			}
		},
		[navigate, page],
	)

	return (
		<Sheet
			open={Boolean(
				contactIdParam || (contactIdParam && editParam) || newParam,
			)}
			onOpenChange={onOpenChange}
		>
			<SheetContent className="overflow-y-auto">
				{editParam && contactIdParam && contact ? (
					<ContactEdit contact={contact} />
				) : contactIdParam && contact ? (
					<Contact contact={contact} />
				) : newParam ? (
					<ContactNew customFields={formCustomFields} />
				) : null}
			</SheetContent>
		</Sheet>
	)
}
