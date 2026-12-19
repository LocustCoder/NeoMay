package com.neomay.app.data.db.dao

import androidx.room.Dao
import androidx.room.Query
import androidx.room.Upsert
import com.neomay.app.data.db.entity.CanvasEntity

@Dao
interface CanvasDao {

    @Query("SELECT * FROM canvases WHERE projectId = :projectId ORDER BY orderIndex ASC")
    suspend fun getByProject(projectId: String): List<CanvasEntity>

    @Query("SELECT * FROM canvases WHERE id = :id")
    suspend fun getById(id: String): CanvasEntity?

    @Upsert
    suspend fun upsertAll(canvases: List<CanvasEntity>)

    @Query("DELETE FROM canvases WHERE projectId = :projectId")
    suspend fun deleteByProject(projectId: String)
}
