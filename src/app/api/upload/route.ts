import { NextResponse } from "next/server";

const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel body limit safe)
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

type TImgBBResponse = {
  success?: boolean;
  data?: {
    url?: string;
    display_url?: string;
  };
  error?: {
    message?: string;
  };
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.IMGBB_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { message: "IMGBB_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    const incomingFormData = await request.formData();
    const file = incomingFormData.get("image");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Please attach an image file." },
        { status: 400 }
      );
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return NextResponse.json(
        { message: "Only JPG, PNG, WebP, and GIF images are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return NextResponse.json(
        { message: "Image size must be 4 MB or less." },
        { status: 400 }
      );
    }

    const imgbbFormData = new FormData();
    imgbbFormData.append("image", file, file.name);

    const imgbbResponse = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: imgbbFormData,
      }
    );

    const result = (await imgbbResponse.json().catch(() => ({}))) as TImgBBResponse;
    const uploadedUrl = result.data?.url || result.data?.display_url;

    if (!imgbbResponse.ok || !result.success || !uploadedUrl) {
      return NextResponse.json(
        {
          message:
            result.error?.message || "ImgBB upload failed. Please try again.",
        },
        { status: imgbbResponse.status >= 400 ? imgbbResponse.status : 502 }
      );
    }

    return NextResponse.json({ url: uploadedUrl });
  } catch (error) {
    console.error("Image upload error:", error);
    return NextResponse.json(
      { message: "Unexpected error while uploading image." },
      { status: 500 }
    );
  }
}