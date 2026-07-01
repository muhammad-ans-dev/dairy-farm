const { deleteCloudinaryAsset, uploadReceiptDataUrl } = require('./cloudinaryStorage');

const allowedReceiptTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const maxReceiptSize = 2 * 1024 * 1024;
const maxReceiptSizeLabel = '2 MB';

const cleanText = (value, maxLength = 300) => (
  typeof value === 'string' ? value.trim().slice(0, maxLength) : undefined
);

const getReceiptUrl = (receipt) => (
  receipt?.secureUrl || receipt?.url || receipt?.dataUrl || ''
);

const validateReceiptPayload = ({ fileName, mimeType, size, dataUrl } = {}) => {
  if (!fileName || !mimeType || !dataUrl) {
    return 'Receipt file is required.';
  }
  if (!allowedReceiptTypes.includes(mimeType)) {
    return 'Receipt must be a JPG, PNG, WEBP, or PDF file.';
  }
  const numericSize = Number(size || 0);
  if (!numericSize || numericSize > maxReceiptSize) {
    return `Receipt file must be ${maxReceiptSizeLabel} or smaller.`;
  }
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith(`data:${mimeType};base64,`)) {
    return 'Receipt file format is invalid.';
  }
  if (dataUrl.length > 3000000) {
    return 'Receipt file is too large.';
  }
  return '';
};

const storePaymentReceipt = async ({ payload, userId, hadReceipt = false }) => {
  const receiptError = validateReceiptPayload(payload);
  if (receiptError) {
    const error = new Error(receiptError);
    error.statusCode = 400;
    throw error;
  }

  const uploaded = await uploadReceiptDataUrl(payload);

  return {
    provider: uploaded.provider,
    publicId: uploaded.publicId,
    secureUrl: uploaded.secureUrl,
    resourceType: uploaded.resourceType,
    fileName: cleanText(payload.fileName, 180),
    mimeType: payload.mimeType,
    size: Number(payload.size),
    uploadedBy: userId,
    uploadedAt: new Date(),
    status: hadReceipt ? 'replaced' : 'submitted',
  };
};

const deleteStoredReceipt = async (receipt) => {
  if (receipt?.provider === 'cloudinary' && receipt?.publicId) {
    await deleteCloudinaryAsset({
      publicId: receipt.publicId,
      resourceType: receipt.resourceType || 'image',
    });
  }
};

module.exports = {
  allowedReceiptTypes,
  deleteStoredReceipt,
  getReceiptUrl,
  maxReceiptSize,
  maxReceiptSizeLabel,
  storePaymentReceipt,
  validateReceiptPayload,
};
