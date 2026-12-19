package com.neomay.app.data.db.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import com.neomay.app.data.db.entity.SnapshotEntity

@Dao
interface SnapshotDao {

    @Insert
    suspend fun insert(snapshot: SnapshotEntity)

    @Query("SELECT * FROM project_snapshots WHERE projectId = :projectId ORDER BY createdAt DESC LIMIT 1")
    suspend fun latest(projectId: String): SnapshotEntity?

    @Query(
        "DELETE FROM project_snapshots WHERE projectId = :projectId AND id NOT IN " +
            "(SELECT id FROM project_snapshots WHERE projectId = :projectId ORDER BY createdAt DESC LIMIT :keep)",
    )
    suspend fun prune(projectId: String, keep: Int)
}
