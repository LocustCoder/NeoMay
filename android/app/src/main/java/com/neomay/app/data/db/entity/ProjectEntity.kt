package com.neomay.app.data.db.entity

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "projects",
    indices = [Index(value = ["deletedAt", "updatedAt"])],
)
data class ProjectEntity(
    @PrimaryKey val id: String,
    val name: String,
    val workspaceType: String,
    val frameWidth: Int?,
    val frameHeight: Int?,
    val thumbnailPath: String?,
    val canvasCount: Int,
    val revision: Int,
    val createdAt: Long,
    val updatedAt: Long,
    val lastOpenedAt: Long?,
    val deletedAt: Long?,
)
