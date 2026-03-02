const AWS = require('aws-sdk');
const sharp = require('sharp');
const logger = require('../utils/logger');

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

class S3Service {
  async uploadImage(file, folder = 'events') {
    try {
      const optimized = await sharp(file.buffer)
        .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer();

      const key = `${folder}/${Date.now()}-${file.originalname}`;
      
      const params = {
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
        Body: optimized,
        ContentType: 'image/jpeg',
        ACL: 'public-read'
      };

      const result = await s3.upload(params).promise();
      return result.Location;
    } catch (err) {
      logger.error('S3 upload error:', err);
      throw new Error('Failed to upload image');
    }
  }

  async deleteImage(url) {
    try {
      const key = url.split('.com/')[1];
      await s3.deleteObject({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key
      }).promise();
      return true;
    } catch (err) {
      logger.error('S3 delete error:', err);
      return false;
    }
  }
}

module.exports = new S3Service();
