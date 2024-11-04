import {type Template, type User} from '@prisma/client'
import {Link} from '@remix-run/react'
import {useState} from 'react'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {AspectRatio} from './ui/aspect-ratio'
import {Badge} from './ui/badge'
import {Button, buttonVariants} from './ui/button'
import {Card, CardFooter} from './ui/card'

export function TemplateCard({
	template,
	user,
}: {
	template: Pick<Template, 'id' | 'channel' | 'body' | 'name'>
	user?: Pick<User, 'admin'>
}) {
	const [open, setOpen] = useState(false)

	return (
		<Card className="relative w-full flex flex-col">
			<Badge
				className="absolute top-2 left-2 z-50"
				variant="primary"
				size="large"
			>
				{template.channel}
			</Badge>
			<AspectRatio ratio={3 / 4} className="w-full rounded-t-xl">
				<iframe
					srcDoc={template.body}
					title="template"
					className="w-full h-full rounded-t-xl"
				/>
			</AspectRatio>
			{user?.admin ? (
				<CardFooter className="pt-6 flex-col items-start grow justify-between gap-3">
					<div className="grow">
						<h3>{template.name}</h3>
					</div>
					<div className="flex items-center w-full justify-end gap-3">
						<Link
							to={`/admin/templates/${template.id}/edit`}
							className={buttonVariants({variant: 'primary'})}
						>
							edit
						</Link>
						<Button
							type="button"
							onClick={() => setOpen(true)}
							variant="destructive"
						>
							delete
						</Button>
					</div>
					<ConfirmDeleteDialog
						open={open}
						setOpen={setOpen}
						resource="template"
						path={`/admin/templates/${template.id}`}
						id={template.id}
					/>
				</CardFooter>
			) : null}
		</Card>
	)
}
