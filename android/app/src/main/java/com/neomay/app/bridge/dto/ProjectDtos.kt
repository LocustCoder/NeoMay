package com.neomay.app.bridge.dto

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

@Serializable
data class GradientStopDto(
    val offset: Float = 0f,
    val color: String = "#FFFFFF",
)

@Serializable
data class GradientSpecDto(
    val type: String = "linear",
    val angle: Float = 0f,
    val stops: List<GradientStopDto> = emptyList(),
    val cx: Float? = null,
    val cy: Float? = null,
    val radius: Float? = null,
)

@Serializable
data class ShadowSpecDto(
    val offsetX: Float = 0f,
    val offsetY: Float = 0f,
    val blur: Float = 0f,
    val color: String = "#1D1B20",
    val enabled: Boolean = true,
)

@Serializable
data class TextStyleDto(
    val fontSize: Float = 16f,
    val fontFamily: String = "Roboto",
    val fontWeight: Int = 400,
    val align: String = "left",
    val lineHeight: Float = 1.3f,
    val letterSpacing: Float = 0f,
    val color: String = "#1D1B20",
)

@Serializable
data class BackgroundDto(
    val type: String = "solid",
    val color: String = "#FFFBFE",
    val gradient: GradientSpecDto? = null,
    val assetId: String? = null,
)

@Serializable
data class ViewportDto(
    val x: Float = 0f,
    val y: Float = 0f,
    val scale: Float = 1f,
)

@Serializable
data class ElementDto(
    val id: String,
    val canvasId: String = "",
    val parentId: String? = null,
    val type: String = "rect",
    val name: String = "Элемент",
    val orderIndex: Int = 0,
    val x: Float = 0f,
    val y: Float = 0f,
    val width: Float = 100f,
    val height: Float = 100f,
    val rotation: Float = 0f,
    val scaleX: Float = 1f,
    val scaleY: Float = 1f,
    val opacity: Float = 1f,
    val cornerRadius: Float = 0f,
    val cornerRadii: List<Float>? = null,
    val fillType: String = "solid",
    val fillColor: String = "#EADDFF",
    val fillGradient: GradientSpecDto? = null,
    val strokeColor: String? = null,
    val strokeWidth: Float = 0f,
    val shadow: ShadowSpecDto? = null,
    val textContent: String? = null,
    val textStyle: TextStyleDto? = null,
    val imageAssetId: String? = null,
    val imageUrl: String? = null,
    val imageFit: String = "cover",
    val componentKey: String? = null,
    val props: JsonObject = JsonObject(emptyMap()),
    val locked: Boolean = false,
    val visible: Boolean = true,
)

@Serializable
data class CanvasDto(
    val id: String,
    val name: String = "Холст",
    val orderIndex: Int = 0,
    val workspaceType: String = "frame",
    val width: Int? = null,
    val height: Int? = null,
    val background: BackgroundDto = BackgroundDto(),
    val viewport: ViewportDto = ViewportDto(),
    val elements: List<ElementDto> = emptyList(),
)

@Serializable
data class ProjectMetaDto(
    val id: String,
    val name: String,
    val workspaceType: String = "frame",
    val frameWidth: Int? = null,
    val frameHeight: Int? = null,
    val createdAt: Long = 0L,
    val updatedAt: Long = 0L,
    val revision: Int = 0,
)

@Serializable
data class ProjectDocumentDto(
    val schemaVersion: Int = 1,
    val project: ProjectMetaDto,
    val canvases: List<CanvasDto> = emptyList(),
)

@Serializable
data class SaveResultDto(
    val revision: Int,
    val savedAt: Long,
)
