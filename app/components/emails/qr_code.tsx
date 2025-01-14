export function QrCode({qrCodeUrl}: {qrCodeUrl: string}) {
	return (
		<div style={{display: 'flex', justifyContent: 'center'}}>
			<img
				src={qrCodeUrl}
				alt="qr code"
				width={200}
				height={200}
				style={{margin: '0 auto'}}
			/>
		</div>
	)
}
