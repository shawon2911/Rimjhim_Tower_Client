export async function compressReceiptImage(file, maxWidth = 1200, maxKB = 300) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("সঠিক ছবি ফাইল নির্বাচন করুন");
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("ছবি পড়া যায়নি"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("ছবি লোড করা যায়নি"));
    el.src = dataUrl;
  });

  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);

  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  let quality = 0.8;
  let output = canvas.toDataURL("image/jpeg", quality);

  // Reduce quality step-by-step if still larger than maxKB
  while (output.length * 0.75 > maxKB * 1024 && quality > 0.3) {
    quality -= 0.1;
    output = canvas.toDataURL("image/jpeg", quality);
  }

  return output;
}