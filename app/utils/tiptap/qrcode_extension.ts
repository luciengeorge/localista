import {type CommandProps, Node} from '@tiptap/core'
import {type Node as ProseMirrorNode} from 'prosemirror-model'
import {type Transaction} from 'prosemirror-state'

interface QrPlaceholderOptions {
	HTMLAttributes: Record<string, any>
}

interface QrPlaceholderStorage {
	options: QrPlaceholderOptions
}

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		qrPlaceholder: {
			insertQrPlaceholder: (id: string) => ReturnType
			setQrData: (id: string, data: string) => ReturnType
		}
	}
}

type NodeViewProps = {
	node: ProseMirrorNode
	HTMLAttributes: Record<string, any>
}

export const QrPlaceholder = Node.create<
	QrPlaceholderOptions,
	QrPlaceholderStorage
>({
	name: 'qrPlaceholder',

	group: 'block',

	atom: true,

	addOptions() {
		return {
			HTMLAttributes: {},
		}
	},

	addAttributes() {
		return {
			id: {
				default: null,
				parseHTML: element => element.getAttribute('data-qr-id'),
				renderHTML: attributes => ({
					'data-qr-id': attributes.id,
				}),
			},
			data: {
				default: null,
				parseHTML: element => element.getAttribute('data-qr-value'),
				renderHTML: attributes => ({
					'data-qr-value': attributes.data,
				}),
			},
		}
	},

	parseHTML() {
		return [
			{
				tag: 'div[data-type="qr-placeholder"]',
			},
		]
	},

	renderHTML({HTMLAttributes}) {
		const container: [string, Record<string, any>, ...any[]] = [
			'div',
			{
				'data-type': 'qr-placeholder',
				class: 'qr-placeholder',
				...HTMLAttributes,
			},
		]

		if (HTMLAttributes['data-qr-value']) {
			container.push([
				'div',
				{class: 'qr-actual'},
				HTMLAttributes['data-qr-value'],
			])
		} else {
			container.push([
				'div',
				{class: 'qr-placeholder-content'},
				['span', {}, '[[QR Code Placeholder]]'],
				['br'],
				[
					'span',
					{class: 'qr-id'},
					`ID: ${HTMLAttributes['data-qr-id'] || 'undefined'}`,
				],
			])
		}

		return container
	},

	addNodeView() {
		return ({node, HTMLAttributes}: NodeViewProps) => {
			const container = document.createElement('div')
			container.setAttribute('data-type', 'qr-placeholder')

			const update = (node: ProseMirrorNode) => {
				const value = node.attrs.data
				container.innerHTML = ''

				if (value) {
					const qrDiv = document.createElement('div')
					qrDiv.className = 'qr-actual'
					qrDiv.textContent = value
					container.appendChild(qrDiv)
				} else {
					const placeholder = document.createElement('div')
					placeholder.className = 'qr-placeholder-content'
					placeholder.innerHTML = `
            <span>[[QR Code Placeholder]]</span><br>
            <span class="qr-id">ID: ${node.attrs.id || 'undefined'}</span>
          `
					container.appendChild(placeholder)
				}
			}

			update(node)

			return {
				dom: container,
				update: (node: ProseMirrorNode) => {
					update(node)
					return true
				},
			}
		}
	},

	addCommands() {
		return {
			insertQrPlaceholder:
				(id: string) =>
				({commands}: CommandProps) => {
					return commands.insertContent({
						type: this.name,
						attrs: {id},
					})
				},

			setQrData:
				(id: string, data: string) =>
				({tr, state}: {tr: Transaction; state: any}) => {
					const {doc} = state
					let pos = -1

					doc.descendants((node: ProseMirrorNode, position: number) => {
						if (node.type.name === this.name && node.attrs.id === id) {
							pos = position
							return false
						}
					})

					if (pos >= 0) {
						tr.setNodeMarkup(pos, undefined, {
							...doc.nodeAt(pos)?.attrs,
							data,
						})
						return true
					}

					return false
				},
		}
	},
})
