class FileModel {
    /**
     * Validate file upload parameters
     * @param {Object} params 
     */
    static validateUpload(params) {
        const { filename, contentType } = params
        if (!filename || !contentType) {
            throw new Error("filename and contentType required")
        }
        return true
    }

    /**
     * Format file metadata for DynamoDB
     */
    static formatMetadata(tenantId, userId, fileId, s3Key, filename, contentType, size, projectId = 'default') {
        return {
            tenant_id: tenantId,
            file_id: fileId,
            filename,
            s3_key: s3Key,
            content_type: contentType,
            size,
            project_id: projectId,
            uploaded_by: userId,
            status: "pending",
            created_at: new Date().toISOString()
        }
    }
}

module.exports = FileModel
