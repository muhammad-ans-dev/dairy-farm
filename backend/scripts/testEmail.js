const path = require('path');
const dotenv = require('dotenv');
const { getEmailServiceStatus, sendEmail } = require('../utils/emailService');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const run = async () => {
  const to = process.argv[2] || process.env.SMTP_TEST_TO || process.env.SMTP_USER;

  if (!to) {
    console.error('Usage: node scripts/testEmail.js you@example.com');
    process.exit(1);
  }

  const status = await getEmailServiceStatus();
  console.log('SMTP status:', status);

  if (!status.verified) {
    process.exit(1);
  }

  const info = await sendEmail({
    to,
    subject: 'Abdullah Dairy Farm SMTP Test',
    text: `SMTP test sent at ${new Date().toISOString()}`,
    html: `<p>SMTP test sent at <strong>${new Date().toISOString()}</strong></p>`,
  });

  if (!info) {
    process.exit(1);
  }
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
