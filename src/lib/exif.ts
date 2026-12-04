// Re-encodes uploaded images through an offscreen canvas to strip EXIF metadata
// (GPS location, camera serial, device model, original timestamps) before storage upload.

export async function stripImageMetadata(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) {
    return file;
  }
  if (typeof createImageBitmap !== 'function' && typeof Image === 'undefined') {
    return file;
  }

  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Invalid image file.'));
      element.src = dataUrl;
    });

    const maxDim = 1920;
    let targetW = img.naturalWidth || img.width;
    let targetH = img.naturalHeight || img.height;
    if (targetW > maxDim || targetH > maxDim) {
      const ratio = Math.min(maxDim / targetW, maxDim / targetH);
      targetW = Math.round(targetW * ratio);
      targetH = Math.round(targetH * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputType = file.type === 'image/png' ? 'image/png' : 'image/webp';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), outputType, 0.88),
    );
    if (!blob) return file;

    const ext = outputType === 'image/png' ? 'png' : 'webp';
    const cleanBase = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${cleanBase}.${ext}`, { type: outputType });
  } catch {
    return file;
  }
}
