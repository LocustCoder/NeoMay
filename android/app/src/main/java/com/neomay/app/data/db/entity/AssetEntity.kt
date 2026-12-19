package com.neomay.app.data.db.entity

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "assets",
    indices = [
        Index(value = ["sha256"]),
        Index(value = ["projectId"]),
    ],
)
data class AssetEntity(
    @PrimaryKey val id: String,
    val projectId: String?,
    val kind: String,
    val mime: String,
    val width: Int,
    val height: Int,
    val byteSize: Long,
    val filePath: String,
    val sha256: String,
    val createdAt: Long,
)
