package com.neomay.app.ui.editor

import android.view.HapticFeedbackConstants
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.viewmodel.compose.viewModel
import com.neomay.app.bridge.BridgeHost
import com.neomay.app.bridge.ImagePickRequestDto

@Composable
fun EditorScreen(
    projectId: String,
    onExit: () -> Unit,
) {
    val viewModel: EditorViewModel = viewModel(factory = EditorViewModel.factory(projectId))
    val project = viewModel.project
    val webState = viewModel.webState

    val context = LocalContext.current
    val localView = LocalView.current
    var pendingRequestId by remember { mutableStateOf<String?>(null) }

    val pickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia(),
    ) { uri ->
        val requestId = pendingRequestId
        pendingRequestId = null
        if (requestId == null) return@rememberLauncherForActivityResult
        if (uri == null) {
            viewModel.cancelImagePick(requestId)
        } else {
            viewModel.importImage(uri, requestId)
        }
    }

    DisposableEffect(Unit) {
        viewModel.bridge.host = object : BridgeHost {
            override fun launchImagePicker(request: ImagePickRequestDto) {
                pendingRequestId = request.requestId
                pickerLauncher.launch(
                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly),
                )
            }

            override fun showToast(message: String) {
                Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
            }

            override fun haptic(kind: String) {
                localView.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
            }

            override fun requestExit() {
                onExit()
            }
        }
        onDispose {
            viewModel.bridge.host = null
        }
    }

    BackHandler {
        viewModel.requestExit(onExit)
    }

    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_PAUSE) viewModel.notifyPause()
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.surfaceContainerLow)
            .windowInsetsPadding(
                WindowInsets.systemBars.union(WindowInsets.displayCutout),
            ),
    ) {
        if (project == null) {
            CircularProgressIndicator(modifier = Modifier.align(Alignment.Center))
        } else {
            EditorWebView(
                project = project,
                bridge = viewModel.bridge,
                modifier = Modifier.fillMaxSize(),
                onReady = viewModel::onWebReady,
                onError = viewModel::onWebError,
            )

            when (val state = webState) {
                is WebState.Loading -> CircularProgressIndicator(
                    modifier = Modifier.align(Alignment.Center),
                )

                is WebState.Error -> ErrorOverlay(
                    message = state.message,
                    onBack = onExit,
                )

                WebState.Ready -> Unit
            }
        }
    }
}

@Composable
private fun ErrorOverlay(message: String, onBack: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.surfaceContainerLow),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier.padding(32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Text(
                text = "Не удалось открыть редактор",
                style = MaterialTheme.typography.titleMedium,
            )
            Text(
                text = message,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
            )
            Button(onClick = onBack) {
                Text("Вернуться в меню")
            }
        }
    }
}
