package com.neomay.app.data.repository

import android.content.Context
import android.net.Uri
import com.neomay.app.data.db.dao.AssetDao
import com.neomay.app.data.db.entity.AssetEntity
import com.neomay.app.util.ImageProcessor
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.security.MessageDigest
import java.util.UUID

class AssetRepository(
    private val context: Context,
    private val assetDao: AssetDao,
) {

    private val importedDir: File
        get() = File(context.filesDir, IMPORTED_DIR).apply { mkdirs() }

    private val thumbnailsDir: File
        get() = File(context.filesDir, THUMBNAIL_DIR).apply { mkdirs() }

    fun fileFor(assetId: String): File = File(importedDir, "$assetId.webp")

    fun urlFor(assetId: String): String = "$ASSET_HOST/$IMPORTED_DIR/$assetId.webp"

    fun thumbnailFile(projectId: String): File = File(thumbnailsDir, "$projectId.jpg")

    suspend fun importFromUri(uri: Uri, projectId: String?): Result<AssetEntity> =
        withContext(Dispatchers.IO) {
            runCatching {
                val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                    ?: error("Не удалось прочитать изображение")

                val decoded = ImageProcessor.decodeSampled(bytes, MAX_DIMENSION)
                    ?: error("Не удалось декодировать изображение")

                val oriented = ImageProcessor.applyExifRotation(bytes, decoded)
                val webp = ImageProcessor.toWebp(oriented)
                val hash = sha256(webp)

                assetDao.findByHash(hash)?.let { existing ->
                    oriented.recycle()
                    return@runCatching existing
                }

                val id = "asset-${UUID.randomUUID()}"
                val file = fileFor(id)
                file.writeBytes(webp)

                val entity = AssetEntity(
                    id = id,
                    projectId = projectId,
                    kind = "image",
                    mime = "image/webp",
                    width = oriented.width,
                    height = oriented.height,
                    byteSize = webp.size.toLong(),
                    filePath = "$IMPORTED_DIR/${file.name}",
                    sha256 = hash,
                    createdAt = System.currentTimeMillis(),
                )
                assetDao.insert(entity)
                oriented.recycle()
                entity
            }
        }

    suspend fun saveThumbnail(projectId: String, jpegBytes: ByteArray): Result<String> =
        withContext(Dispatchers.IO) {
            runCatching {
                val file = thumbnailFile(projectId)
                file.writeBytes(jpegBytes)
                "$THUMBNAIL_DIR/${file.name}"
            }
        }

    suspend fun findByHash(hash: String): AssetEntity? = assetDao.findByHash(hash)

    suspend fun findById(id: String): AssetEntity? = assetDao.getById(id)

    fun resolveFile(relativePath: String): File = File(context.filesDir, relativePath)

    private fun sha256(bytes: ByteArray): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
        return digest.joinToString("") { "%02x".format(it) }
    }

    companion object {
        const val ASSET_HOST = "https://appassets.androidplatform.net"
        const val IMPORTED_DIR = "imported"
        const val THUMBNAIL_DIR = "thumbnails"
        private const val MAX_DIMENSION = 4096
    }
}
