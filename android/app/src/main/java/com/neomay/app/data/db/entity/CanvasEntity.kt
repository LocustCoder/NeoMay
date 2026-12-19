package com.neomay.app.data.db.entity

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "canvases",
    foreignKeys = [
        ForeignKey(
            entity = ProjectEntity::class,
            parentColumns = ["id"],
            childColumns = ["projectId"],
            onDelete = ForeignKey.CASCADE,
        ),
    ],
    indices = [Index(value = ["projectId", "orderIndex"])],
)
data class CanvasEntity(
    @PrimaryKey val id: String,
    val projectId: String,
    val name: String,
    val orderIndex: Int,
    val workspaceType: String,
    val width: Int?,
    val height: Int?,
    val backgroundType: String,
    val backgroundColor: String?,
    val backgroundGradient: String?,
    val backgroundAssetId: String?,
    val viewportX: Float,
    val viewportY: Float,
    val viewportScale: Float,
    val createdAt: Long,
    val updatedAt: Long,
)
