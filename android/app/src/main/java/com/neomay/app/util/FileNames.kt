package com.neomay.app.util

object FileNames {

    private val forbidden = Regex("[\\\\/:*?\"<>|\\r\\n\\t]")

    fun sanitize(input: String, fallback: String = "NeoMay"): String {
        val cleaned = forbidden.replace(input, "_").trim().trim('.').take(64)
        return cleaned.ifBlank { fallback }
    }

    fun withExtension(baseName: String, format: String): String {
        val extension = if (format.equals("jpeg", ignoreCase = true)) "jpg" else "png"
        return "${sanitize(baseName)}.$extension"
    }
}
