package com.neomay.app.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.neomay.app.data.db.dao.AssetDao
import com.neomay.app.data.db.dao.CanvasDao
import com.neomay.app.data.db.dao.ElementDao
import com.neomay.app.data.db.dao.ProjectDao
import com.neomay.app.data.db.dao.SnapshotDao
import com.neomay.app.data.db.entity.AssetEntity
import com.neomay.app.data.db.entity.CanvasEntity
import com.neomay.app.data.db.entity.ElementEntity
import com.neomay.app.data.db.entity.ProjectEntity
import com.neomay.app.data.db.entity.SnapshotEntity

@Database(
    entities = [
        ProjectEntity::class,
        CanvasEntity::class,
        ElementEntity::class,
        AssetEntity::class,
        SnapshotEntity::class,
    ],
    version = 1,
    exportSchema = true,
)
abstract class NeoMayDatabase : RoomDatabase() {

    abstract fun projectDao(): ProjectDao

    abstract fun canvasDao(): CanvasDao

    abstract fun elementDao(): ElementDao

    abstract fun assetDao(): AssetDao

    abstract fun snapshotDao(): SnapshotDao

    companion object {
        private const val DB_NAME = "neomay.db"

        fun build(context: Context): NeoMayDatabase =
            Room.databaseBuilder(context, NeoMayDatabase::class.java, DB_NAME)
                .build()
    }
}
