package com.neomay.app.ui.home

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.neomay.app.NeoMayApplication
import com.neomay.app.data.db.entity.ProjectEntity
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class HomeViewModel(application: Application) : AndroidViewModel(application) {

    private val repository = (application as NeoMayApplication).container.projectRepository

    val projects: StateFlow<List<ProjectEntity>> = repository.observeProjects()
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = emptyList(),
        )

    fun createProject(
        name: String,
        workspaceType: String,
        frameWidth: Int?,
        frameHeight: Int?,
        onCreated: (String) -> Unit,
    ) {
        viewModelScope.launch {
            val project = repository.createProject(
                name = name,
                workspaceType = workspaceType,
                frameWidth = frameWidth,
                frameHeight = frameHeight,
            )
            onCreated(project.id)
        }
    }

    fun deleteProject(projectId: String) {
        viewModelScope.launch {
            repository.deleteProject(projectId)
        }
    }
}
