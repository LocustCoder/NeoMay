package com.neomay.app.ui.editor

import android.app.Application
import android.net.Uri
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.ViewModelProvider.AndroidViewModelFactory.Companion.APPLICATION_KEY
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.neomay.app.NeoMayApplication
import com.neomay.app.bridge.AndroidBridgeImpl
import com.neomay.app.bridge.BridgeError
import com.neomay.app.bridge.HostEvent
import com.neomay.app.bridge.ImageSelectedEventDto
import com.neomay.app.data.db.entity.ProjectEntity
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

sealed interface WebState {
    data object Loading : WebState
    data object Ready : WebState
    data class Error(val message: String) : WebState
}

class EditorViewModel(
    application: Application,
    private val projectId: String,
) : AndroidViewModel(application) {

    private val container = (application as NeoMayApplication).container

    val bridge = AndroidBridgeImpl(
        context = application,
        projectRepository = container.projectRepository,
        assetRepository = container.assetRepository,
        scope = viewModelScope,
    )

    var project by mutableStateOf<ProjectEntity?>(null)
        private set

    var webState by mutableStateOf<WebState>(WebState.Loading)
        private set

    private var exitRequested = false

    init {
        bridge.currentProjectId = projectId
        viewModelScope.launch {
            project = container.projectRepository.getProject(projectId)
        }
    }

    fun onWebReady() {
        if (webState is WebState.Error) return
        webState = WebState.Ready
    }

    fun onWebError(message: String) {
        webState = WebState.Error(message)
    }

    fun importImage(uri: Uri, requestId: String) {
        viewModelScope.launch {
            container.assetRepository.importFromUri(uri, projectId).fold(
                onSuccess = { asset ->
                    bridge.emitImageSelected(
                        ImageSelectedEventDto(
                            requestId = requestId,
                            assetId = asset.id,
                            url = container.assetRepository.urlFor(asset.id),
                            mime = asset.mime,
                            width = asset.width,
                            height = asset.height,
                        ),
                    )
                },
                onFailure = { error ->
                    bridge.emitImageSelected(
                        ImageSelectedEventDto(
                            requestId = requestId,
                            error = BridgeError(
                                code = "IMPORT_FAILED",
                                message = error.message ?: "Не удалось импортировать изображение",
                            ),
                        ),
                    )
                },
            )
        }
    }

    fun cancelImagePick(requestId: String) {
        bridge.emitImageSelected(
            ImageSelectedEventDto(
                requestId = requestId,
                error = BridgeError("CANCELLED", "Выбор отменён"),
            ),
        )
    }

    fun requestExit(onExit: () -> Unit) {
        if (exitRequested) return
        exitRequested = true
        bridge.dispatch(HostEvent(type = "hostBack"))
        viewModelScope.launch {
            delay(EXIT_FALLBACK_MS)
            onExit()
        }
    }

    fun notifyPause() {
        bridge.dispatch(HostEvent(type = "hostPause"))
    }

    companion object {
        private const val EXIT_FALLBACK_MS = 900L

        fun factory(projectId: String): ViewModelProvider.Factory = viewModelFactory {
            initializer {
                val application = this[APPLICATION_KEY] as Application
                EditorViewModel(application, projectId)
            }
        }
    }
}
