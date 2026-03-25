module.exports = {
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
  s3: {
    filesBucket: process.env.FILES_BUCKET || 'flowdesk-files',
    tempBucket: process.env.TEMP_BUCKET || 'flowdesk-temp',
  },
  kinesis: {
    analyticsStream: process.env.ANALYTICS_STREAM || 'flowdesk-analytics',
  },
};
