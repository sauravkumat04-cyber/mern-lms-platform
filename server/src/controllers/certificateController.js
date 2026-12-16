import * as certificateService from "../services/certificateService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const claimCertificate = asyncHandler(async (req, res) => {
  const certificate = await certificateService.issueOrGetCertificate(
    req.params.courseId,
    req.user
  );
  res.status(201).json({ success: true, data: { certificate } });
});

export const getMyCertificates = asyncHandler(async (req, res) => {
  const certificates = await certificateService.getStudentCertificates(req.user._id);
  res.status(200).json({ success: true, data: { certificates } });
});

export const downloadCertificatePdf = asyncHandler(async (req, res) => {
  const cert = await certificateService.getCertificateByCertificateId(
    req.params.certificateId
  );
  const pdfBuffer = await certificateService.renderCertificatePdfBuffer(cert);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${cert.certificateId}.pdf"`
  );
  res.status(200).send(pdfBuffer);
});

export const verifyCertificate = asyncHandler(async (req, res) => {
  const cert = await certificateService.getCertificateByCertificateId(
    req.params.certificateId
  );
  res.status(200).json({
    success: true,
    data: {
      verified: true,
      certificate: {
        certificateId: cert.certificateId,
        studentName: cert.studentName,
        courseTitle: cert.courseTitle,
        instructorName: cert.instructorName,
        issuedAt: cert.issuedAt,
        verificationHash: cert.verificationHash
      }
    }
  });
});
