package com.neomay.app.ui.home

data class WorkspacePreset(
    val id: String,
    val label: String,
    val width: Int,
    val height: Int,
)

val WorkspacePresets: List<WorkspacePreset> = listOf(
    WorkspacePreset("mobile", "Mobile", 360, 800),
    WorkspacePreset("iphone", "iPhone", 390, 844),
    WorkspacePreset("tablet", "Планшет", 800, 1280),
    WorkspacePreset("desktop", "Desktop", 1440, 900),
)

const val CUSTOM_PRESET_ID = "custom"
