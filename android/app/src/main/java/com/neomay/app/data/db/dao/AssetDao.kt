package com.neomay.app.data.db.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.neomay.app.data.db.entity.AssetEntity

@Dao
interface AssetDao {

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insert(asset: AssetEntity): Long

    @Query("SELECT * FROM assets WHERE id = :id")
    suspend fun getById(id: String): AssetEntity?

    @Query("SELECT * FROM assets WHERE sha256 = :hash LIMIT 1")
    suspend fun findByHash(hash: String): AssetEntity?

    @Query("SELECT * FROM assets WHERE projectId = :projectId")
    suspend fun getByProject(projectId: String): List<AssetEntity>
}
