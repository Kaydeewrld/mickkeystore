import { generateUploadButton, generateUploadDropzone } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";

export const UploadButton = generateUploadButton<OurFileRouter>();
export const UploadDropzone = generateUploadDropzone<OurFileRouter>();

export interface UploadedFile {
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
}

/**
 * Upload a file using UploadThing
 * Uses a custom API route that handles UploadThing server SDK
 */
export async function uploadFile(file: File): Promise<UploadedFile> {
  try {
    // Validate file before upload
    if (!file || file.size === 0) {
      throw new Error("File is empty or invalid");
    }

    console.log("Uploading file:", file.name, "size:", file.size, "type:", file.type);

    const formData = new FormData();
    formData.append("file", file, file.name);

    const response = await fetch("/api/uploadthing/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: response.statusText }));
      console.error("Upload failed:", errorData);
      throw new Error(errorData.error || `Failed to upload file: ${response.statusText}`);
    }

    const result = await response.json();
    
    console.log("Upload successful:", result);
    
    return {
      fileName: result.fileName || file.name,
      fileUrl: result.fileUrl,
      fileType: result.fileType || file.type || "application/octet-stream",
      fileSize: result.fileSize || file.size,
    };
  } catch (error) {
    console.error("Upload error:", error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Unknown error occurred during file upload");
  }
}

/**
 * Upload multiple files
 */
export async function uploadFiles(files: File[]): Promise<UploadedFile[]> {
  return Promise.all(files.map(uploadFile));
}

