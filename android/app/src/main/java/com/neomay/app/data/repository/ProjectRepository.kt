package com.neomay.app.data.repository

import androidx.room.withTransaction
import com.neomay.app.bridge.dto.BackgroundDto
import com.neomay.app.bridge.dto.CanvasDto
import com.neomay.app.bridge.dto.ElementDto
import com.neomay.app.bridge.dto.GradientSpecDto
import com.neomay.app.bridge.dto.ProjectDocumentDto
import com.neomay.app.bridge.dto.ProjectMetaDto
import com.neomay.app.bridge.dto.SaveResultDto
import com.neomay.app.bridge.dto.ShadowSpecDto
import com.neomay.app.bridge.dto.TextStyleDto
import com.neomay.app.bridge.dto.ViewportDto
import com.neomay.app.data.db.NeoMayDatabase
import com.neomay.app.data.db.entity.CanvasEntity
import com.neomay.app.data.db.entity.ElementEntity
import com.neomay.app.data.db.entity.ProjectEntity
import com.neomay.app.data.db.entity.SnapshotEntity
import com.neomay.app.util.AppJson
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.float
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.util.UUID

class ProjectRepository(
    private val database: NeoMayDatabase,
    private val assets: AssetRepository,
) {

    fun observeProjects(): Flow<List<ProjectEntity>> = database.projectDao().observeAll()

    suspend fun getProject(id: String): ProjectEntity? = database.projectDao().getById(id)

    suspend fun markOpened(id: String) {
        database.projectDao().markOpened(id, System.currentTimeMillis())
    }

    suspend fun createProject(
        name: String,
        workspaceType: String,
        frameWidth: Int?,
        frameHeight: Int?,
    ): ProjectEntity = database.withTransaction {
        val now = System.currentTimeMillis()
        val projectId = "prj-${UUID.randomUUID()}"
        val canvasId = "cv-${UUID.randomUUID()}"
        val isFrame = workspaceType == WORKSPACE_FRAME

        val project = ProjectEntity(
            id = projectId,
            name = name.trim().ifBlank { "Новый проект" },
            workspaceType = workspaceType,
            frameWidth = if (isFrame) frameWidth else null,
            frameHeight = if (isFrame) frameHeight else null,
            thumbnailPath = null,
            canvasCount = 1,
            revision = 0,
            createdAt = now,
            updatedAt = now,
            lastOpenedAt = now,
            deletedAt = null,
        )

        val canvas = CanvasEntity(
            id = canvasId,
            projectId = projectId,
            name = "Холст 1",
            orderIndex = 0,
            workspaceType = workspaceType,
            width = if (isFrame) frameWidth ?: 360 else null,
            height = if (isFrame) frameHeight ?: 800 else null,
            backgroundType = "solid",
            backgroundColor = "#FFFBFE",
            backgroundGradient = null,
            backgroundAssetId = null,
            viewportX = 0f,
            viewportY = 0f,
            viewportScale = 1f,
            createdAt = now,
            updatedAt = now,
        )

        database.projectDao().upsert(project)
        database.canvasDao().upsertAll(listOf(canvas))
        project
    }

    suspend fun loadDocument(projectId: String): ProjectDocumentDto? {
        val project = database.projectDao().getById(projectId) ?: return null
        val canvases = database.canvasDao().getByProject(projectId)
        val elementsByCanvas = database.elementDao().getByProject(projectId).groupBy { it.canvasId }

        return ProjectDocumentDto(
            schemaVersion = 1,
            project = ProjectMetaDto(
                id = project.id,
                name = project.name,
                workspaceType = project.workspaceType,
                frameWidth = project.frameWidth,
                frameHeight = project.frameHeight,
                createdAt = project.createdAt,
                updatedAt = project.updatedAt,
                revision = project.revision,
            ),
            canvases = canvases.map { canvas ->
                canvas.toDto(elementsByCanvas[canvas.id].orEmpty().map { it.toDto() })
            },
        )
    }

    suspend fun saveDocument(document: ProjectDocumentDto): SaveResultDto = database.withTransaction {
        val now = System.currentTimeMillis()
        val projectId = document.project.id
        val existing = database.projectDao().getById(projectId)
        val revision = (existing?.revision ?: document.project.revision) + 1

        val project = ProjectEntity(
            id = projectId,
            name = document.project.name.trim().ifBlank { "Проект" },
            workspaceType = document.project.workspaceType,
            frameWidth = document.project.frameWidth,
            frameHeight = document.project.frameHeight,
            thumbnailPath = existing?.thumbnailPath,
            canvasCount = document.canvases.size,
            revision = revision,
            createdAt = existing?.createdAt
                ?: document.project.createdAt.takeIf { it > 0L }
                ?: now,
            updatedAt = now,
            lastOpenedAt = existing?.lastOpenedAt ?: now,
            deletedAt = null,
        )

        database.projectDao().upsert(project)
        database.canvasDao().deleteByProject(projectId)
        database.canvasDao().upsertAll(document.canvases.map { it.toEntity(projectId, now) })
        database.elementDao().deleteByProject(projectId)
        database.elementDao().upsertAll(
            document.canvases.flatMap { canvas ->
                canvas.elements.map { element -> element.toEntity(canvas.id, projectId, now) }
            },
        )

        database.snapshotDao().insert(
            SnapshotEntity(
                projectId = projectId,
                revision = revision,
                reason = "autosave",
                payload = AppJson.instance.encodeToString(ProjectDocumentDto.serializer(), document),
                createdAt = now,
            ),
        )
        database.snapshotDao().prune(projectId, SNAPSHOT_LIMIT)

        SaveResultDto(revision = revision, savedAt = now)
    }

    suspend fun deleteProject(projectId: String) {
        database.projectDao().softDelete(projectId, System.currentTimeMillis())
    }

    suspend fun setThumbnail(projectId: String, relativePath: String?) {
        database.projectDao().setThumbnail(projectId, relativePath)
    }

    private fun CanvasDto.toEntity(projectId: String, now: Long): CanvasEntity = CanvasEntity(
        id = id,
        projectId = projectId,
        name = name,
        orderIndex = orderIndex,
        workspaceType = workspaceType,
        width = width,
        height = height,
        backgroundType = background.type,
        backgroundColor = background.color,
        backgroundGradient = background.gradient?.let {
            AppJson.instance.encodeToString(GradientSpecDto.serializer(), it)
        },
        backgroundAssetId = background.assetId,
        viewportX = viewport.x,
        viewportY = viewport.y,
        viewportScale = viewport.scale,
        createdAt = now,
        updatedAt = now,
    )

    private fun ElementDto.toEntity(
        canvasId: String,
        projectId: String,
        now: Long,
    ): ElementEntity = ElementEntity(
        id = id,
        canvasId = canvasId,
        parentId = parentId,
        projectId = projectId,
        type = type,
        name = name,
        orderIndex = orderIndex,
        x = x,
        y = y,
        width = width,
        height = height,
        rotation = rotation,
        scaleX = scaleX,
        scaleY = scaleY,
        opacity = opacity,
        cornerRadius = cornerRadius,
        cornerRadii = cornerRadii?.let { encodeFloats(it) },
        fillType = fillType,
        fillColor = fillColor,
        fillGradient = fillGradient?.let {
            AppJson.instance.encodeToString(GradientSpecDto.serializer(), it)
        },
        strokeColor = strokeColor,
        strokeWidth = strokeWidth,
        shadow = shadow?.let {
            AppJson.instance.encodeToString(ShadowSpecDto.serializer(), it)
        },
        textContent = textContent,
        textStyle = textStyle?.let {
            AppJson.instance.encodeToString(TextStyleDto.serializer(), it)
        },
        imageAssetId = imageAssetId,
        imageFit = imageFit,
        componentKey = componentKey,
        props = props.takeIf { it.isNotEmpty() }?.toString(),
        locked = locked,
        visible = visible,
        createdAt = now,
        updatedAt = now,
    )

    private fun CanvasEntity.toDto(elements: List<ElementDto>): CanvasDto = CanvasDto(
        id = id,
        name = name,
        orderIndex = orderIndex,
        workspaceType = workspaceType,
        width = width,
        height = height,
        background = BackgroundDto(
            type = backgroundType,
            color = backgroundColor ?: "#FFFBFE",
            gradient = backgroundGradient?.let {
                AppJson.instance.decodeFromString(GradientSpecDto.serializer(), it)
            },
            assetId = backgroundAssetId,
        ),
        viewport = ViewportDto(x = viewportX, y = viewportY, scale = viewportScale),
        elements = elements,
    )

    private fun ElementEntity.toDto(): ElementDto = ElementDto(
        id = id,
        canvasId = canvasId,
        parentId = parentId,
        type = type,
        name = name,
        orderIndex = orderIndex,
        x = x,
        y = y,
        width = width,
        height = height,
        rotation = rotation,
        scaleX = scaleX,
        scaleY = scaleY,
        opacity = opacity,
        cornerRadius = cornerRadius,
        cornerRadii = cornerRadii?.let { decodeFloats(it) },
        fillType = fillType,
        fillColor = fillColor ?: "#EADDFF",
        fillGradient = fillGradient?.let {
            AppJson.instance.decodeFromString(GradientSpecDto.serializer(), it)
        },
        strokeColor = strokeColor,
        strokeWidth = strokeWidth,
        shadow = shadow?.let {
            AppJson.instance.decodeFromString(ShadowSpecDto.serializer(), it)
        },
        textContent = textContent,
        textStyle = textStyle?.let {
            AppJson.instance.decodeFromString(TextStyleDto.serializer(), it)
        },
        imageAssetId = imageAssetId,
        imageUrl = imageAssetId?.let { assets.urlFor(it) },
        imageFit = imageFit,
        componentKey = componentKey,
        props = props?.let {
            runCatching { AppJson.instance.parseToJsonElement(it).jsonObject }
                .getOrElse { JsonObject(emptyMap()) }
        } ?: JsonObject(emptyMap()),
        locked = locked,
        visible = visible,
    )

    companion object {
        const val WORKSPACE_FRAME = "frame"
        const val WORKSPACE_INFINITE = "infinite"
        private const val SNAPSHOT_LIMIT = 20

        private fun encodeFloats(values: List<Float>): String =
            JsonArray(values.map { JsonPrimitive(it) }).toString()

        private fun decodeFloats(raw: String): List<Float> = runCatching {
            AppJson.instance.parseToJsonElement(raw).jsonArray.map { it.jsonPrimitive.float }
        }.getOrDefault(emptyList())
    }
}
