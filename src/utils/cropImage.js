import { shrinkImage } from './imageUtils';

// Banner crops are capped at 1600px wide (16:9 -> 1600x900), plenty for the
// widest banner on screen, and saved as JPEG at 82% quality.
const MAX_BANNER_SIZE = 1600;

export default async function getCroppedImg(imageSrc, pixelCrop) {
    const image = await createImage(imageSrc);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;

    ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        pixelCrop.width,
        pixelCrop.height
    );

    const cropped = await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                console.error('Canvas is empty');
                reject(new Error('Canvas is empty'));
                return;
            }
            resolve(blob);
        }, 'image/jpeg', 0.92);
    });

    return shrinkImage(cropped, { maxSize: MAX_BANNER_SIZE, quality: 0.82, fileName: 'banner' });
}

function createImage(url) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.addEventListener('load', () => resolve(image));
        image.addEventListener('error', (error) => reject(error));
        image.setAttribute('crossOrigin', 'anonymous'); // To avoid CORS issues
        image.src = url;
    });
}
