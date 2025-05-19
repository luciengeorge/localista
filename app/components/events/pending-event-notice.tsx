import {Card} from '@/components/ui/card'
import {Calendar03Icon} from '@hugeicons/react'

export default function PendingEventNotice({visible}: {visible: boolean}) {
	return visible ? (
		<Card className="fixed bottom-3 right-3 flex items-center gap-x-2 p-2 rounded-lg bg-primary-100 text-primary-800">
			<Calendar03Icon className="size-4" />
			<p className="text-sm text-primary-800">
				Your event will be created after you signup/login!
			</p>
		</Card>
	) : null
}
