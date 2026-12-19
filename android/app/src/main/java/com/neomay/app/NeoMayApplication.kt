package com.neomay.app

import android.app.Application
import android.content.Context
import com.neomay.app.data.db.NeoMayDatabase
import com.neomay.app.data.repository.AssetRepository
import com.neomay.app.data.repository.ProjectRepository

class AppContainer(context: Context) {
    private val database: NeoMayDatabase = NeoMayDatabase.build(context.applicationContext)

    val assetRepository: AssetRepository = AssetRepository(context.applicationContext, database.assetDao())

    val projectRepository: ProjectRepository = ProjectRepository(database, assetRepository)
}

class NeoMayApplication : Application() {

    val container: AppContainer by lazy { AppContainer(this) }

    override fun onCreate() {
        super.onCreate()
        instance = this
    }

    companion object {
        lateinit var instance: NeoMayApplication
            private set
    }
}
