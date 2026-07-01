const crypto = require('crypto');

const getCloudinaryConfig = () => ({
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
  receiptFolder: process.env.CLOUDINARY_RECEIPT_FOLDER || 'dairy-farm/payment-receipts',
});

const isCloudinaryConfigured = () => {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  return Boolean(cloudName && apiKey && apiSecret);
};

const signParams = (params, apiSecret) => {
  const payload = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto.createHash('sha1').update(`${payload}${apiSecret}`).digest('hex');
};

const safePublicId = (fileName = 'receipt') => {
  const baseName = String(fileName)
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  return `${Date.now()}-${baseName || 'receipt'}`;
};

const uploadReceiptDataUrl = async ({ dataUrl, fileName }) => {
  if (!isCloudinaryConfigured()) {
    const error = new Error('Cloudinary receipt storage is not configured. Please add Cloudinary credentials in backend .env.');
    error.statusCode = 503;
    throw error;
  }
  if (typeof fetch !== 'function' || typeof FormData !== 'function') {
    const error = new Error('Receipt upload requires Node.js 18 or newer for secure server-side upload.');
    error.statusCode = 500;
    throw error;
  }

  const { cloudName, apiKey, apiSecret, receiptFolder } = getCloudinaryConfig();
  const uploadParams = {
    folder: receiptFolder,
    public_id: safePublicId(fileName),
    timestamp: Math.floor(Date.now() / 1000),
  };
  const signature = signParams(uploadParams, apiSecret);
  const body = new FormData();
  Object.entries(uploadParams).forEach(([key, value]) => body.append(key, String(value)));
  body.append('api_key', apiKey);
  body.append('signature', signature);
  body.append('file', dataUrl);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
    method: 'POST',
    body,
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(result?.error?.message || 'Could not upload receipt to Cloudinary.');
    error.statusCode = response.status >= 500 ? 502 : 400;
    throw error;
  }

  return {
    provider: 'cloudinary',
    publicId: result.public_id,
    secureUrl: result.secure_url,
    resourceType: result.resource_type,
  };
};

const deleteCloudinaryAsset = async ({ publicId, resourceType = 'image' }) => {
  if (!publicId || !isCloudinaryConfigured() || typeof fetch !== 'function') return;

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const destroyParams = {
    public_id: publicId,
    timestamp,
  };
  const signature = signParams(destroyParams, apiSecret);
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: apiKey,
    signature,
  });

  await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`, {
    method: 'POST',
    body,
  }).catch(() => {});
};

module.exports = {
  deleteCloudinaryAsset,
  isCloudinaryConfigured,
  uploadReceiptDataUrl,
};
