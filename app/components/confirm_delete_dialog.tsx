import {ExclamationTriangleIcon} from '@heroicons/react/24/outline'
import {Form} from '@remix-run/react'
import {capitalCase, sentenceCase} from 'change-case'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {Dialog, DialogContent, DialogHeader, DialogTitle} from './ui/dialog'

export function ConfirmDeleteDialog({
	id,
	open,
	setOpen,
	resource,
	action = 'delete',
	path,
}: {
	id: string
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
	resource:
		| 'contact'
		| 'event'
		| 'group'
		| 'member'
		| 'customField'
		| 'task'
		| 'guest'
	action?: string
	path?: string
}) {
	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent>
				<div className="sm:flex sm:items-start">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
						<ExclamationTriangleIcon
							className="size-6 text-red-600"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>
								{capitalCase(action)} this {sentenceCase(resource)}?
							</DialogTitle>
						</DialogHeader>
						<div className="mt-2">
							<p className="text-sm text-gray-500">
								Are you sure you want to {action} this {sentenceCase(resource)}?
								This action is permanent and cannot be undone.
							</p>
						</div>
					</div>
				</div>
				<div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
					<Form
						method="POST"
						action={path || `/${resource}s/${id}`}
						id={`delete-${resource}-${id}`}
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<button
							type="submit"
							className="inline-flex w-full justify-center rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-500 sm:ml-3 sm:w-auto"
							onClick={() => setOpen(false)}
						>
							{capitalCase(action)}
						</button>
					</Form>
					<button
						type="button"
						className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:mt-0 sm:w-auto focus:outline-gray-500"
						onClick={() => setOpen(false)}
					>
						Cancel
					</button>
				</div>
			</DialogContent>
		</Dialog>
	)
}
