import { compressReceiptImage } from "./compressImage";

export async function uploadReceiptToImgBB(file) {
  if (!file) return "";

  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!apiKey) {
    throw new Error("NEXT_PUBLIC_IMGBB_API_KEY .env.local-এ পাওয়া যায়নি");
  }

  // Compress first, then strip "data:image/jpeg;base64," prefix for ImgBB
  const compressedDataUrl = await compressReceiptImage(file, 1200, 300);
  const base64Image = compressedDataUrl.split(",")[1];

  const formData = new FormData();
  formData.append("image", base64Image);

  const res = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.data?.url) {
    throw new Error(data?.error?.message || "রশিদের ছবি ImgBB-তে আপলোড হয়নি");
  }

  return data.data.url;
}