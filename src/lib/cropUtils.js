// src/lib/cropUtils.js

/**
 * Membuat gambar dari URL
 * @param {string} url - URL gambar
 * @returns {Promise<HTMLImageElement>}
 */
const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous'); // diperlukan untuk gambar dari URL
    image.src = url;
  });

/**
 * Mendapatkan gambar yang sudah di-crop dalam bentuk file blob.
 * @param {string} imageSrc - URL sumber gambar
 * @param {object} pixelCrop - Objek { x, y, width, height } dari cropper
 * @returns {Promise<Blob>}
 */
export async function getCroppedImg(imageSrc, pixelCrop) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return null;
  }

  // Atur ukuran canvas
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  // Gambar gambar ke canvas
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

  // Dapatkan sebagai blob
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Canvas is empty'));
        return;
      }
      blob.name = 'cropped.jpeg';
      resolve(blob);
    }, 'image/jpeg');
  });
}