package com.neomay.app.data.db.entity

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "elements",
    foreignKeys = [
        ForeignKey(
            entity = CanvasEntity::class,
            parentColumns = ["id"],
            childColumns = ["canvasId"],
            onDelete = ForeignKey.CASCADE,
        ),
    ],
    indices = [
        Index(value = ["canvasId", "orderIndex"]),
        Index(value = ["parentId"]),
        Index(value = ["imageAssetId"]),
    ],
)
data class ElementEntity(
    @PrimaryKey val id: String,
    val canvasId: String,
    val parentId: String?,
    val projectId: String,
    val type: String,
    val name: String,
    val orderIndex: Int,
    val x: Float,
    val y: Float,
    val width: Float,
    val height: Float,
    val rotation: Float,
    val scaleX: Float,
    val scaleY: Float,
    val opacity: Float,
    val cornerRadius: Float,
    val cornerRadii: String?,
    val fillType: String,
    val fillColor: String?,
    val fillGradient: String?,
    val strokeColor: String?,
    val strokeWidth: Float,
    val shadow: String?,
    val textContent: String?,
    val textStyle: String?,
    val imageAssetId: String?,
    val imageFit: String,
    val componentKey: String?,
    val props: String?,
    val locked: Boolean,
    val visible: Boolean,
    val createdAt: Long,
    val updatedAt: Long,
)
