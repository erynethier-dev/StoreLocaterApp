import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import crypto from "crypto";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "logos");
const MAX_FILE_SIZE = 3 * 1024 * 1024;
const ALLOWED_TYPES = ["image/gif", "image/jpeg", "image/png", "image/svg+xml"];

export async function action({ request }: ActionFunctionArgs) {
  const { admin, session } = await authenticate.admin(request);

  try {
    const formData = await request.formData();
    const action = formData.get("action");

    if (action !== "upload-logo") {
      return { error: "Invalid action", status: 400 };
    }

    const file = formData.get("logo") as File;

    if (!file || file.size === 0) {
      return { error: "No file provided", status: 400 };
    }

    if (file.size > MAX_FILE_SIZE) {
      return { error: "File size exceeds 3MB limit", status: 400 };
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return { error: "Invalid file type. Only .gif, .jpg, .png, and .svg are allowed", status: 400 };
    }

    if (!existsSync(UPLOAD_DIR)) {
      await mkdir(UPLOAD_DIR, { recursive: true });
    }

    const fileExtension = path.extname(file.name);
    const uniqueId = crypto.randomUUID();
    const fileName = `${uniqueId}${fileExtension}`;
    const filePath = path.join(UPLOAD_DIR, fileName);

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    await writeFile(filePath, buffer);

    const publicPath = `/uploads/logos/${fileName}`;

    return {
      success: true,
      filePath: publicPath,
      fileName: fileName
    };

  } catch (error) {
    console.error("Upload error:", error);
    return { error: "Upload failed", status: 500 };
  }
}

export async function loader() {
  return { error: "Method not allowed", status: 405 };
}