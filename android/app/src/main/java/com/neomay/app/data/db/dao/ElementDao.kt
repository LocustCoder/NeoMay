package com.neomay.app.data.db.dao

import androidx.room.Dao
import androidx.room.Query
import androidx.room.Upsert
import com.neomay.app.data.db.entity.ElementEntity

@Dao
interface ElementDao {

    @Query("SELECT * FROM elements WHERE projectId = :projectId ORDER BY orderIndex ASC")
    suspend fun getByProject(projectId: String): List<ElementEntity>

    @Upsert
    suspend fun upsertAll(elements: List<ElementEntity>)

    @Query("DELETE FROM elements WHERE projectId = :projectId")
    suspend fun deleteByProject(projectId: String)

    @Query("DELETE FROM elements WHERE canvasId = :canvasId")
    suspend fun deleteByCanvas(canvasId: String)
}
