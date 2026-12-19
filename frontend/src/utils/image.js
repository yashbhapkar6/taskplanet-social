const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];

/**
 * Reads an image file and compresses large photos to keep MongoDB documents
 * compact and uploads snappy on free-tier hosting (Render).
 */
export function processImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      reject(new Error('Please choose a PNG, JPG, WebP, or GIF image.'));
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Please choose an image smaller than 10 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));

    reader.onload = () => {
      const dataUrl = String(reader.result || '');

      // Preserve animated GIFs directly if already compact
      if (file.type === 'image/gif') {
        if (dataUrl.length > 5.5 * 1024 * 1024) {
          reject(new Error('GIF is too large. Please use a GIF under 4 MB.'));
          return;
        }
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const MAX_DIM = 1280;
        let { width, height } = img;

        if (width <= MAX_DIM && height <= MAX_DIM && file.size < 450 * 1024) {
          resolve(dataUrl);
          return;
        }

        if (width > height && width > MAX_DIM) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else if (height > MAX_DIM) {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const outputType = file.type === 'image/png' && file.size < 900 * 1024
          ? 'image/png'
          : 'image/jpeg';

        const compressed = canvas.toDataURL(outputType, 0.82);
        resolve(compressed);
      };
      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  });
}
