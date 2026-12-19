package com.neomay.app.ui.home

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AllInclusive
import androidx.compose.material.icons.rounded.CropFree
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp

@Composable
fun NewProjectDialog(
    onDismiss: () -> Unit,
    onCreate: (name: String, workspaceType: String, frameWidth: Int?, frameHeight: Int?) -> Unit,
) {
    var name by remember { mutableStateOf("") }
    var isFrame by remember { mutableStateOf(true) }
    var presetId by remember { mutableStateOf(WorkspacePresets.first().id) }
    var customWidth by remember { mutableStateOf("360") }
    var customHeight by remember { mutableStateOf("800") }

    val custom = presetId == CUSTOM_PRESET_ID
    val preset = WorkspacePresets.firstOrNull { it.id == presetId }

    val width = if (custom) customWidth.toIntOrNull() else preset?.width
    val height = if (custom) customHeight.toIntOrNull() else preset?.height
    val canCreate = !isFrame || (width != null && height != null && width > 0 && height > 0)

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Новый проект") },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Название проекта") },
                    placeholder = { Text("Мой интерфейс") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )

                Text(
                    text = "Рабочая область",
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = !isFrame,
                        onClick = { isFrame = false },
                        label = { Text("Бесконечный") },
                        leadingIcon = {
                            Icon(Icons.Rounded.AllInclusive, contentDescription = null)
                        },
                    )
                    FilterChip(
                        selected = isFrame,
                        onClick = { isFrame = true },
                        label = { Text("Фрейм") },
                        leadingIcon = {
                            Icon(Icons.Rounded.CropFree, contentDescription = null)
                        },
                    )
                }

                if (isFrame) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        WorkspacePresets.forEach { item ->
                            FilterChip(
                                selected = presetId == item.id,
                                onClick = { presetId = item.id },
                                label = { Text("${item.label} ${item.width}×${item.height}") },
                            )
                        }
                        FilterChip(
                            selected = custom,
                            onClick = { presetId = CUSTOM_PRESET_ID },
                            label = { Text("Свой размер") },
                        )
                    }

                    if (custom) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            OutlinedTextField(
                                value = customWidth,
                                onValueChange = { customWidth = it.filter(Char::isDigit).take(5) },
                                label = { Text("Ширина") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(1f),
                            )
                            OutlinedTextField(
                                value = customHeight,
                                onValueChange = { customHeight = it.filter(Char::isDigit).take(5) },
                                label = { Text("Высота") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(1f),
                            )
                        }
                    }
                }

                Text(
                    text = if (isFrame) {
                        "Фрейм ограничивает рабочую область и используется при экспорте."
                    } else {
                        "Бесконечный холст без границ — удобен для схем и свободных макетов."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 4.dp),
                )
            }
        },
        confirmButton = {
            TextButton(
                onClick = {
                    onCreate(
                        name,
                        if (isFrame) "frame" else "infinite",
                        if (isFrame) width else null,
                        if (isFrame) height else null,
                    )
                },
                enabled = canCreate,
            ) {
                Text("Создать")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Отмена")
            }
        },
    )
}
