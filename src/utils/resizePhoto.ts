/** Reads an image file and returns a small square JPEG data URL (small enough for localStorage). */
export async function resizePhoto(file: File, size = 320): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context || !side) throw new Error('The image could not be read.');
    context.fillStyle = '#fff'; // transparent areas would turn black in a JPEG
    context.fillRect(0, 0, size, size);
    // Centered, but keeping the top of tall photos, where the face usually is.
    context.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 4,
      side,
      side,
      0,
      0,
      size,
      size,
    );
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
