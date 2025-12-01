import { NextRequest, NextResponse } from "next/server";
import { UTApi } from "uploadthing/server";

const utapi = new UTApi();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    console.log("Received file:", file.name, "size:", file.size, "type:", file.type);

    // Validate file size
    if (file.size === 0) {
      return NextResponse.json(
        { error: "File is empty" },
        { status: 400 }
      );
    }

    // Convert File to buffer for UploadThing
    // Read the file as arrayBuffer to ensure all data is available
    let arrayBuffer: ArrayBuffer;
    
    try {
      arrayBuffer = await file.arrayBuffer();
    } catch (error) {
      console.error("Error reading file arrayBuffer:", error);
      return NextResponse.json(
        { error: "Failed to read file data" },
        { status: 400 }
      );
    }
    
    if (arrayBuffer.byteLength === 0) {
      return NextResponse.json(
        { error: "File data is empty" },
        { status: 400 }
      );
    }
    
    const buffer = Buffer.from(arrayBuffer);

    // Upload to UploadThing - uploadFiles with single file returns UploadFileResult
    // Ensure the File has the correct type and name
    const fileToUpload = new File([buffer], file.name, { 
      type: file.type || "application/octet-stream",
      lastModified: Date.now(),
    });
    
    // Verify the file before uploading
    if (fileToUpload.size === 0) {
      return NextResponse.json(
        { error: "File size is zero after conversion" },
        { status: 400 }
      );
    }
    
    const uploadedFile = await utapi.uploadFiles(fileToUpload);

    if (!uploadedFile) {
      return NextResponse.json(
        { error: "Failed to upload file" },
        { status: 500 }
      );
    }
    
    // Check for errors
    if (uploadedFile.error) {
      return NextResponse.json(
        { error: uploadedFile.error.message || "Upload failed" },
        { status: 500 }
      );
    }

    // Extract data from the result
    const fileData = uploadedFile.data;

    return NextResponse.json({
      fileName: fileData.name || file.name,
      fileUrl: fileData.url,
      fileType: fileData.type || file.type || "application/octet-stream",
      fileSize: fileData.size || file.size,
    });
  } catch (error) {
    console.error("UploadThing upload error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unknown error occurred during file upload",
      },
      { status: 500 }
    );
  }
}

