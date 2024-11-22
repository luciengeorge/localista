import {QrCodeIcon} from '@hugeicons/react'
import {type CommandProps, type Editor, type Extension} from '@tiptap/core'
import {Image} from '@tiptap/extension-image'

export const QR_CODE_SLASH_COMMAND = {
	title: 'QR Code',
	description: "Insert your guest's QR code",
	searchTerms: ['qr', 'code', 'qrcode'],
	icon: <QrCodeIcon className="size-4" />,
	command({editor}: {editor: Editor}) {
		editor.commands.insertQrPlaceholder()
	},
}

interface QrPlaceholderOptions {
	initialData?: string
}

export const PLACEHOLDER_QR =
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIQAAACECAYAAABRRIOnAAAAAklEQVR4AewaftIAAAOeSURBVO3BQY7kSAIDQfdA/v/L3DrMgScBgpQ1Pb00Mz+Y+cdhphxmymGmHGbKYaYcZsphphxmymGmHGbKYaYcZsphphxmymGmfHhI5Tcl4Q6VloSmciUJV1RaEprKb0rCE4eZcpgph5ny4WVJeJPKHSp3JOEOlZaEO5LwJpU3HWbKYaYcZsqHL1O5Iwl3qLQk3KHSktBUrqi0JNyhckcSvukwUw4z5TBTPvxlVJ5QuZKEv9lhphxmymGmfPjLJOGKSkvCFZUrKi0J/2WHmXKYKYeZ8uHLkvAnSUJTuZKEpvKmJPxJDjPlMFMOM+XDy1T+JCotCVeS0FRaEprKHSp/ssNMOcyUw0wxP/gPU7mShKbSknBF5UoS/iaHmXKYKYeZ8uEhlZaEpvKmJLQkXFFpSbii8iaVNyXhmw4z5TBTDjPF/OBFKi0JTaUl4QmVloQrKi0JV1RaEprKlSQ0lZaEO1RaEt50mCmHmXKYKeYHD6i0JNyh0pLQVFoSnlC5koSm8m9KQlO5koQnDjPlMFMOM8X84EUqV5LwTSp3JOFNKi0JTaUl4QmVloQnDjPlMFMOM+XDQypXkvCESktCU2lJaCp3qNyRhCsqV1RaEprKbzrMlMNMOcyUD79M5Y4kNJWWhDuS0FRaEu5QuZKEptKS0FRaEppKS8KbDjPlMFMOM+XDy5LQVO5IQlNpSWgqLQl3JOEOlTtUrqg8odKS8MRhphxmymGmfPiyJNyh0pLQVO5IwhWVloSm0pLQVK4koalcScKVJDSVNx1mymGmHGbKhy9TeUKlJaGpNJWWhDtUWhKeUHlCpSWhJeFNh5lymCmHmWJ+8B+m0pLwhEpLQlO5koQ7VK4k4TcdZsphphxmyoeHVH5TEloSmkpLQlO5Q6UloalcUWlJuJKEpnJHEp44zJTDTDnMlA8vS8KbVK6otCTckYRvSsIdKi0JV1TedJgph5lymCkfvkzljiS8SeWKyptUnkhCU2lJaEl402GmHGbKYaZ8+D+ThKbSknBFpSXhikpLQlNpKldUriThicNMOcyUw0z58JdRaUm4koQ7ktBUWhJaEq4koalcSUJTedNhphxmymGmfPiyJHxTEq6otCQ0lZaEpnKHSktCU7kjCb/pMFMOM+UwUz68TOU3qbQkXFG5onIlCb9J5TcdZsphphxmivnBzD8OM+UwUw4z5TBTDjPlMFMOM+UwUw4z5TBTDjPlMFMOM+UwUw4z5X/4mZEvHggbagAAAABJRU5ErkJggg=='

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		qrPlaceholder: {
			insertQrPlaceholder: () => ReturnType
			setQrData: (data: string) => ReturnType
		}
	}
}

export const QrPlaceholder = Image.extend<QrPlaceholderOptions>({
	name: 'image',
	draggable: true,
	addOptions() {
		return {
			...this.parent?.(),
			initialData: undefined,
		}
	},

	addAttributes() {
		return {
			...this.parent?.(),
			'data-type': {
				default: 'qr-placeholder',
			},
			src: {
				default: this.options.initialData || PLACEHOLDER_QR,
			},
		}
	},

	addCommands() {
		const parentCommands = this.parent?.() || {}

		return {
			...parentCommands,
			insertQrPlaceholder:
				() =>
				({chain, state}: CommandProps) => {
					const {$from} = state.selection
					const pos = $from.before()

					return chain()
						.command(({tr}) => {
							tr.delete(pos, pos + $from.node().nodeSize)
							return true
						})
						.insertContent([
							{
								type: this.name,
								attrs: {
									src: this.options.initialData || PLACEHOLDER_QR,
									'data-type': 'qr-placeholder',
									alt: 'QR Code',
								},
							},
							{type: 'paragraph'},
						])
						.run()
				},

			setQrData:
				(data: string) =>
				({tr, state}: CommandProps) => {
					const {doc} = state
					let pos = -1

					doc.descendants((node, position) => {
						if (
							node.type.name === this.name &&
							node.attrs['data-type'] === 'qr-placeholder'
						) {
							pos = position
							return false
						}
					})

					if (pos >= 0) {
						tr.setNodeMarkup(pos, undefined, {
							src: data,
							'data-type': 'qr-placeholder',
							alt: 'QR Code',
						})
					}

					return true
				},
		}
	},
}) as Extension
