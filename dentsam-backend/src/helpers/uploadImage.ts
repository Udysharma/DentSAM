import cloudinary from '../config/cloudinaryConfig';

/**
 * Uploads a file buffer to Cloudinary and resolves with the secure URL.
 * Rejects on any Cloudinary error *or* if the response contains neither
 * an error nor a result (edge case that previously left the Promise hanging).
 */
export const uploadToCloudinary = (
    fileBuffer: Buffer,
    resourceType: 'image' | 'video' | 'raw' | 'auto' = 'auto'
): Promise<string> => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: 'dentsam-xrays',
                resource_type: resourceType,
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }
                if (result) {
                    return resolve(result.secure_url);
                }
                // Guard against the edge case where Cloudinary returns neither
                reject(new Error('Cloudinary returned no result and no error.'));
            }
        );
        uploadStream.end(fileBuffer);
    });
};
