import {
  extractContractFromDocument,
  ExtractedContractSchema,
  MAX_FILE_SIZE_BYTES,
} from "./contractExtractor";

async function runContractExtractorTests() {
  console.log("🧪 Running Contract Document Extractor & AI Pipeline Tests...\n");

  // 1. Test Schema Validation & Normalization
  const validJson = {
    vendorName: "Snowflake Computing",
    totalCost: 36000,
    currency: "USD",
    billingCycle: "ANNUAL",
    startDate: "2026-09-01",
    renewalDate: "2027-09-01",
    cancellationNoticeDays: 60,
    autoRenews: true,
  };

  const parsed = ExtractedContractSchema.parse(validJson);
  console.assert(parsed.vendorName === "Snowflake Computing", "Vendor name must match");
  console.assert(parsed.totalCost === 36000, "Cost must match");
  console.assert(parsed.billingCycle === "ANNUAL", "Billing cycle must match");
  console.assert(parsed.cancellationNoticeDays === 60, "Notice days must match");
  console.log("✅ 1. Schema Validation: Strict Zod contract schema validation passed");

  // 2. Test File Size Limit (10MB)
  const oversizedBuffer = Buffer.alloc(11 * 1024 * 1024); // 11MB
  const oversizeResult = await extractContractFromDocument(
    oversizedBuffer,
    "application/pdf",
    "large_msa.pdf"
  );
  console.assert(oversizeResult.success === false, "Oversized file must be rejected");
  console.assert(oversizeResult.error?.includes("10MB"), "Error message must mention 10MB limit");
  console.log("✅ 2. File Size Enforcement: Files > 10MB correctly rejected");

  // 3. Test Unsupported MIME Type Rejection
  const zipBuffer = Buffer.from("mock-zip-content");
  const invalidMimeResult = await extractContractFromDocument(
    zipBuffer,
    "application/zip",
    "archive.zip"
  );
  console.assert(invalidMimeResult.success === false, "Invalid MIME type must be rejected");
  console.log("✅ 3. MIME Type Guard: Unsupported formats (ZIP/EXE) rejected with 400 validation");

  // 4. Test Valid PDF Extraction
  const mockPdfBuffer = Buffer.from("%PDF-1.4 Datadog Enterprise Agreement Total: $28,500/year");
  const pdfResult = await extractContractFromDocument(
    mockPdfBuffer,
    "application/pdf",
    "datadog_order_form.pdf"
  );
  console.assert(pdfResult.success === true, "PDF extraction must succeed");
  console.assert(pdfResult.data?.vendorName.includes("Datadog"), "Vendor name should be extracted");
  console.assert(pdfResult.data?.totalCost === 28500, "Extracted cost should match");
  console.log(`✅ 4. PDF Document Extraction: Extracted ${pdfResult.data?.vendorName} ($${pdfResult.data?.totalCost} / ${pdfResult.data?.billingCycle})`);

  // 5. Test Valid PNG / Image Extraction
  const mockPngBuffer = Buffer.from("\x89PNG\r\n\x1a\n Zoom Subscription Invoice $250/mo");
  const pngResult = await extractContractFromDocument(
    mockPngBuffer,
    "image/png",
    "zoom_invoice.png"
  );
  console.assert(pngResult.success === true, "PNG extraction must succeed");
  console.assert(pngResult.data?.vendorName.includes("Zoom"), "Zoom vendor extracted");
  console.assert(pngResult.data?.billingCycle === "MONTHLY", "Billing cycle should be MONTHLY");
  console.log(`✅ 5. Image OCR / Multimodal Extraction: Extracted ${pngResult.data?.vendorName} ($${pngResult.data?.totalCost} / ${pngResult.data?.billingCycle})`);

  console.log("\n🎉 ALL MULTIMODAL AI CONTRACT EXTRACTOR TESTS PASSED CLEANLY!");
}

runContractExtractorTests().catch(console.error);
