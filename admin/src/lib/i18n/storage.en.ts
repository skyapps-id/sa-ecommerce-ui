import type { storageId } from './storage.id';

export const storageEn: typeof storageId = {
	tab: 'File Storage',
	description: 'Choose where store images and copies of backups are kept. Owner only.',

	providersTitle: 'Storage Accounts',
	providersHelp: 'Connect the store’s cloud accounts. More than one is fine.',
	savedToast: (name: string) => `${name} is connected.`,
	testOk: 'The account works: a test file was written, read and deleted.',
	disconnectBody:
		'Its keys are deleted from the store, the files there are not. Move the images that are still there first, so the store keeps showing them.',
	guideTitle: 'What you need',
	guides: {
		s3: [
			'Create a bucket in the AWS console and note its region.',
			'Create an access key for an IAM user that may read, write, delete and list the files in that bucket.',
			'Public image address: a CloudFront domain, or the bucket’s own address once it is open to the public.'
		],
		gcs: [
			'Create a bucket in Google Cloud Storage.',
			'Open Settings > Interoperability and create an HMAC key for a service account. Enter its access key and secret here.',
			'Public image address: https://storage.googleapis.com/bucket-name, if the bucket is open to the public.'
		],
		wasabi: [
			'Create a bucket in the Wasabi console and note its region.',
			'Create an access key under Access Keys.',
			'Wasabi restricts public access; you have to ask their support for it. Without it, leave the public image address empty.'
		],
		r2: [
			'Create a bucket under R2 in Cloudflare. The account ID is on the same page.',
			'Create an R2 API token with Object Read & Write permission.',
			'Public image address: connect your own domain to the bucket. An r2.dev address is rate limited and only for testing.'
		],
		s3compatible: [
			'For other providers with an S3 API, such as MinIO or DigitalOcean Spaces.',
			'Enter the endpoint, region and access key from the provider’s dashboard.'
		]
	},
	refused: {
		NoSuchBucket: (b: string) => `Bucket ${b} was not found. Check its name and region.`,
		AccessDenied: (b: string) =>
			`This key lacks permissions in bucket ${b}: it must read, write, delete and list files.`,
		InvalidAccessKeyId: () => 'The access key ID is unknown.',
		SignatureDoesNotMatch: () => 'The secret access key is wrong.',
		IMAGE_URL: (status: string) =>
			`Images do not open at the public address${status ? ` (status ${status})` : ''}. Check the address, and that the image bucket is open to the public.`,
		BACKUP_PUBLIC: (b: string) =>
			`Anyone can read bucket ${b}, and backups hold customer data. Make it private first.`
	},
	refusedOther: (reason: string) => `Refused: ${reason}`,

	routesTitle: 'Where Files Go',
	routesHelp: 'For new files. Existing images stay where they are until you move them.',
	images: 'Store images',
	imagesHere: 'This server',
	imagesHereHelp: 'Images are included in backup files.',
	imagesCloudHelp: 'Images in the cloud are not included in backup files.',
	backups: 'Backup copies',
	backupsNone: 'No copies',
	backupsNoneHelp: 'Backups are only on this server. If its disk fails, they are lost with it.',
	backupsCloudHelp: 'Every backup is copied automatically and kept by the same rules.',
	routesSaved: 'File destinations saved.',

	moveTitle: 'Existing images',
	moveHelp: (to: string) =>
		`Copy all images to ${to} and update their links. The old files are not deleted.`,
	move: 'Move images',
	moveConfirmTitle: (to: string) => `Move the images to ${to}?`,
	moveConfirmBody:
		'The store stays open while this runs. If it fails halfway, the old links still work.',
	moving: (done: string, total: string) => `Copying images: ${done} of ${total}`,
	moved: (n: string) => `${n} images are in their new place.`,
	moveMissing: (n: string) => `${n} images were not found anywhere, so the store cannot show them.`,
	moveFailed: 'The move stopped. The old links still work, so it is safe to try again.'
};
