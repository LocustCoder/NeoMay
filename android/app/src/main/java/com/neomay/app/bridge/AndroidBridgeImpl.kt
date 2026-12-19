package com.neomay.app.bridge

import android.content.Context
import android.os.Build
import android.util.Base64
import android.util.Log
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.neomay.app.BuildConfig
import com.neomay.app.data.repository.AssetRepository
import com.neomay.app.data.repository.ProjectRepository
import com.neomay.app.util.AppJson
import com.neomay.app.util.FileNames
import com.neomay.app.util.MediaStoreExporter
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import java.io.ByteArrayOutputStream
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

interface BridgeHost {
    fun launchImagePicker(request: ImagePickRequestDto)
    fun showToast(message: String)
    fun haptic(kind: String)
    fun requestExit()
}

/**
 * Реализация контракта AndroidBridge.
 * Все методы возвращают JSON-envelope и никогда не бросают исключений наружу.
 */
class AndroidBridgeImpl(
    private val context: Context,
    private val projectRepository: ProjectRepository,
    private val assetRepository: AssetRepository,
    private val scope: CoroutineScope,
) {

    @Volatile
    private var webView: WebView? = null

    var host: BridgeHost? = null

    var currentProjectId: String? = null

    private val exportBuffers = ConcurrentHashMap<String, ExportBuffer>()

    private data class ExportBuffer(
        val format: String,
        val fileName: String,
        val stream: ByteArrayOutputStream = ByteArrayOutputStream(),
    )

    fun attach(webView: WebView) {
        this.webView = webView
    }

    // ---------------------------------------------------------------- events

    fun dispatch(event: HostEvent) {
        val payload = AppJson.instance.encodeToString(HostEvent.serializer(), event)
        dispatchRaw(payload)
    }

    fun dispatchRaw(json: String) {
        val view = webView ?: return
        val script = "window.AndroidBridgeHost && window.AndroidBridgeHost.dispatch(${quote(json)});"
        view.post {
            runCatching { view.evaluateJavascript(script, null) }
                .onFailure { Log.w(TAG, "dispatch failed", it) }
        }
    }

    fun emitImageSelected(payload: ImageSelectedEventDto) {
        dispatch(
            HostEvent(
                type = "onImageSelected",
                data = AppJson.instance.encodeToJsonElement(ImageSelectedEventDto.serializer(), payload),
            ),
        )
    }

    fun emitExportFinished(payload: ExportFinishedEventDto) {
        dispatch(
            HostEvent(
                type = "onExportFinished",
                data = AppJson.instance.encodeToJsonElement(ExportFinishedEventDto.serializer(), payload),
            ),
        )
    }

    // ---------------------------------------------------------------- commands

    @JavascriptInterface
    fun getDeviceInfo(): String = safeCall {
        val info = DeviceInfoDto(
            appVersion = BuildConfig.VERSION_NAME,
            density = context.resources.displayMetrics.density,
            maxImageBytes = MAX_IMAGE_BYTES,
            apiLevel = Build.VERSION.SDK_INT,
        )
        ok(AppJson.instance.encodeToJsonElement(DeviceInfoDto.serializer(), info))
    }

    @JavascriptInterface
    fun getProject(projectId: String): String = safeCall {
        scope.launch {
            val document = runCatching { projectRepository.loadDocument(projectId) }.getOrNull()
            runCatching { projectRepository.markOpened(projectId) }
            dispatch(
                HostEvent(
                    type = "onProjectLoaded",
                    data = AppJson.instance.encodeToJsonElement(
                        ProjectLoadedEventDto.serializer(),
                        ProjectLoadedEventDto(
                            projectId = projectId,
                            ok = document != null,
                            document = document,
                            error = if (document == null) {
                                BridgeError("NOT_FOUND", "Проект не найден")
                            } else {
                                null
                            },
                        ),
                    ),
                ),
            )
        }
        ok()
    }

    @JavascriptInterface
    fun saveProjectToSql(json: String): String = safeCall {
        val document = AppJson.instance.decodeFromString(
            com.neomay.app.bridge.dto.ProjectDocumentDto.serializer(),
            json,
        )
        runBlocking {
            runCatching { projectRepository.saveDocument(document) }
        }.fold(
            onSuccess = { saved ->
                dispatch(
                    HostEvent(
                        type = "onSaveAck",
                        data = AppJson.instance.encodeToJsonElement(
                            com.neomay.app.bridge.dto.SaveResultDto.serializer(),
                            saved,
                        ),
                    ),
                )
                ok(AppJson.instance.encodeToJsonElement(com.neomay.app.bridge.dto.SaveResultDto.serializer(), saved))
            },
            onFailure = { failure ->
                error("SAVE_FAILED", failure.message ?: "Ошибка сохранения")
            },
        )
    }

    @JavascriptInterface
    fun openImagePicker(requestJson: String): String = safeCall {
        val request = AppJson.instance.decodeFromString(ImagePickRequestDto.serializer(), requestJson)
        val bridgeHost = host ?: return@safeCall error("NO_HOST", "Редактор не готов")
        bridgeHost.launchImagePicker(request)
        ok(requestId = request.requestId)
    }

    @JavascriptInterface
    fun exportCanvas(base64: String, fileName: String, format: String): String = safeCall {
        val requestId = "exp-${UUID.randomUUID()}"
        startExport(requestId, decodeBase64(base64), fileName, format)
        ok(requestId = requestId)
    }

    @JavascriptInterface
    fun beginExport(requestJson: String): String = safeCall {
        val request = AppJson.instance.decodeFromString(
            ExportStartRequestDto.serializer(),
            requestJson,
        )
        exportBuffers[request.requestId] = ExportBuffer(
            format = request.format,
            fileName = request.fileName.ifBlank { "NeoMay" },
        )
        ok(requestId = request.requestId)
    }

    @JavascriptInterface
    fun appendExportChunk(requestId: String, chunk: String): String = safeCall {
        val buffer = exportBuffers[requestId] ?: return@safeCall error("NO_EXPORT", "Экспорт не начат")
        val bytes = Base64.decode(chunk, Base64.DEFAULT)
        synchronized(buffer) { buffer.stream.write(bytes) }
        ok(requestId = requestId)
    }

    @JavascriptInterface
    fun finishExport(requestId: String): String = safeCall {
        val buffer = exportBuffers.remove(requestId)
            ?: return@safeCall error("NO_EXPORT", "Экспорт не начат")
        val bytes = synchronized(buffer) { buffer.stream.toByteArray() }
        startExport(requestId, bytes, buffer.fileName, buffer.format)
        ok(requestId = requestId)
    }

    @JavascriptInterface
    fun loadAssetUrl(assetId: String): String = safeCall {
        val url = runBlocking { runCatching { assetRepository.findById(assetId) }.getOrNull() }
            ?.let { assetRepository.urlFor(it.id) }
            ?: assetRepository.urlFor(assetId)
        ok(buildJsonObject { put("url", url) })
    }

    @JavascriptInterface
    fun saveThumbnail(base64: String): String = safeCall {
        val projectId = currentProjectId ?: return@safeCall error("NO_PROJECT", "Проект не открыт")
        val bytes = decodeBase64(base64)
        if (bytes.isEmpty()) return@safeCall error("EMPTY", "Пустое превью")
        scope.launch {
            assetRepository.saveThumbnail(projectId, bytes).onSuccess { path ->
                projectRepository.setThumbnail(projectId, path)
            }
        }
        ok()
    }

    @JavascriptInterface
    fun showToast(message: String) {
        host?.showToast(message)
    }

    @JavascriptInterface
    fun hapticFeedback(kind: String) {
        host?.haptic(kind)
    }

    @JavascriptInterface
    fun requestExit() {
        host?.requestExit()
    }

    @JavascriptInterface
    fun log(level: String, message: String) {
        when (level) {
            "error" -> Log.e(TAG, message)
            "warn" -> Log.w(TAG, message)
            else -> Log.i(TAG, message)
        }
    }

    // ---------------------------------------------------------------- helpers

    private fun startExport(requestId: String, bytes: ByteArray, fileName: String, format: String) {
        scope.launch {
            if (bytes.isEmpty()) {
                emitExportFinished(
                    ExportFinishedEventDto(
                        requestId = requestId,
                        ok = false,
                        error = BridgeError("EMPTY", "Пустое изображение"),
                    ),
                )
                return@launch
            }
            val mime = if (format.equals("jpeg", ignoreCase = true)) "image/jpeg" else "image/png"
            val safeName = FileNames.withExtension(fileName, format)
            MediaStoreExporter.saveImage(context, bytes, safeName, mime).fold(
                onSuccess = { uri ->
                    emitExportFinished(
                        ExportFinishedEventDto(
                            requestId = requestId,
                            ok = true,
                            uri = uri.toString(),
                            savedPath = "Pictures/NeoMay/$safeName",
                        ),
                    )
                },
                onFailure = { error ->
                    emitExportFinished(
                        ExportFinishedEventDto(
                            requestId = requestId,
                            ok = false,
                            error = BridgeError("EXPORT_FAILED", error.message ?: "Ошибка экспорта"),
                        ),
                    )
                },
            )
        }
    }

    private fun decodeBase64(value: String): ByteArray {
        val clean = value.substringAfter(',', value)
        return runCatching { Base64.decode(clean, Base64.DEFAULT) }.getOrDefault(ByteArray(0))
    }

    private fun ok(data: JsonElement? = null, requestId: String? = null): String =
        buildJsonObject {
            put("ok", true)
            if (requestId != null) put("requestId", requestId)
            if (data != null) put("data", data)
        }.toString()

    private fun error(code: String, message: String, requestId: String? = null): String =
        buildJsonObject {
            put("ok", false)
            if (requestId != null) put("requestId", requestId)
            put(
                "error",
                buildJsonObject {
                    put("code", code)
                    put("message", message)
                },
            )
        }.toString()

    private inline fun safeCall(block: () -> String): String = try {
        block()
    } catch (error: Exception) {
        Log.e(TAG, "bridge call failed", error)
        error("BRIDGE_ERROR", error.message ?: "Неизвестная ошибка моста")
    }

    companion object {
        private const val TAG = "NeoMayBridge"
        private const val MAX_IMAGE_BYTES = 8 * 1024 * 1024

        fun quote(value: String): String = org.json.JSONObject.quote(value)
    }
}
