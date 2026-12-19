package com.neomay.app.bridge

import kotlinx.serialization.Serializable

@Serializable
data class BridgeError(
    val code: String,
    val message: String,
)

@Serializable
data class BridgeEnvelope<T>(
    val ok: Boolean,
    val requestId: String? = null,
    val data: T? = null,
    val error: BridgeError? = null,
) {
    companion object {
        fun <T> ok(data: T? = null, requestId: String? = null): BridgeEnvelope<T> =
            BridgeEnvelope(ok = true, requestId = requestId, data = data)

        fun <T> error(code: String, message: String, requestId: String? = null): BridgeEnvelope<T> =
            BridgeEnvelope(
                ok = false,
                requestId = requestId,
                error = BridgeError(code = code, message = message),
            )
    }
}

@Serializable
data class DeviceInfoDto(
    val platform: String = "android",
    val appVersion: String,
    val bridgeVersion: Int = 1,
    val density: Float,
    val maxImageBytes: Int,
    val apiLevel: Int,
)

@Serializable
data class ImagePickRequestDto(
    val requestId: String,
    val maxWidth: Int = 4096,
    val maxHeight: Int = 4096,
)

@Serializable
data class ImageSelectedEventDto(
    val requestId: String,
    val assetId: String? = null,
    val url: String? = null,
    val mime: String? = null,
    val width: Int? = null,
    val height: Int? = null,
    val error: BridgeError? = null,
)

@Serializable
data class ProjectLoadedEventDto(
    val projectId: String,
    val ok: Boolean,
    val document: com.neomay.app.bridge.dto.ProjectDocumentDto? = null,
    val error: BridgeError? = null,
)

@Serializable
data class ExportFinishedEventDto(
    val requestId: String,
    val ok: Boolean,
    val uri: String? = null,
    val savedPath: String? = null,
    val error: BridgeError? = null,
)

@Serializable
data class HostEvent(
    val type: String,
    val data: kotlinx.serialization.json.JsonElement? = null,
)

@Serializable
data class AssetUrlDto(
    val url: String,
)

@Serializable
data class ExportStartRequestDto(
    val requestId: String,
    val format: String = "png",
    val fileName: String = "NeoMay",
    val expectedBytes: Int = 0,
)
