import { NextRequest } from "next/server";
import { requireOrgAuth, apiSuccess, apiBadRequest, apiError } from "@/lib/tenant";
import {
  extractContractFromDocument,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/ai/contractExtractor";

export const dynamic = "force-dynamic";

/**
 * POST /api/contracts/extract
 * Multimodal AI document parsing endpoint for PDF, PNG, and JPEG agreements
 */
export async function POST(req: NextRequest) {
  try {
    const authResult = await requireOrgAuth(req, ["ADMIN", "MEMBER"]);
    if ("errorResponse" in authResult) {
      return authResult.errorResponse;
    }

    const contentType = req.headers.get("content-type") || "";

    let fileBuffer: Buffer | null = null;
    let mimeType: string = "";
    let fileName: string = "contract.pdf";

    // 1. Handle Multipart Form-Data
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;

      if (!file) {
        return apiBadRequest("No file uploaded in form data. Expected 'file' field.");
      }

      mimeType = file.type || "application/pdf";
      fileName = file.name || "contract.pdf";

      const arrayBuffer = await file.arrayBuffer();
      fileBuffer = Buffer.from(arrayBuffer);
    }
    // 2. Handle JSON Payload with Base64
    else if (contentType.includes("application/json")) {
      const body = await req.json();
      if (!body.fileBase64) {
        return apiBadRequest("Missing 'fileBase64' string in JSON body.");
      }

      mimeType = body.mimeType || "application/pdf";
      fileName = body.fileName || "contract.pdf";

      // Strip potential base64 prefix e.g. data:application/pdf;base64,
      const cleanBase64 = body.fileBase64.replace(/^data:[^;]+;base64,/, "");
      fileBuffer = Buffer.from(cleanBase64, "base64");
    } else {
      return apiBadRequest("Unsupported Content-Type. Please use multipart/form-data or application/json.");
    }

    // 3. Validate File Constraints
    if (!fileBuffer || fileBuffer.length === 0) {
      return apiBadRequest("Uploaded file is empty.");
    }

    if (fileBuffer.length > MAX_FILE_SIZE_BYTES) {
      return apiBadRequest(
        `File size (${(fileBuffer.length / (1024 * 1024)).toFixed(2)}MB) exceeds maximum allowed limit of 10MB.`
      );
    }

    if (!ALLOWED_MIME_TYPES.includes(mimeType.toLowerCase())) {
      return apiBadRequest(
        `Invalid file type '${mimeType}'. Allowed formats: PDF (.pdf), PNG (.png), JPEG (.jpg, .jpeg), WebP (.webp).`
      );
    }

    // 4. Run Multimodal AI Extraction Pipeline
    const extractionResult = await extractContractFromDocument(fileBuffer, mimeType, fileName);

    if (!extractionResult.success || !extractionResult.data) {
      return apiError(
        extractionResult.error || "Contract extraction pipeline failed",
        500
      );
    }

    return apiSuccess({
      extracted: extractionResult.data,
      fileMetadata: {
        fileName,
        mimeType,
        sizeBytes: fileBuffer.length,
      },
    });
  } catch (error: any) {
    console.error("POST /api/contracts/extract error:", error);
    return apiError("Internal server error during contract extraction", 500, error.message);
  }
}
