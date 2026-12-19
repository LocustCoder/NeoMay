package com.neomay.app.ui.editor

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.net.Uri
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import androidx.webkit.WebViewAssetLoader
import com.neomay.app.BuildConfig
import com.neomay.app.bridge.AndroidBridgeImpl
import com.neomay.app.data.db.entity.ProjectEntity
import com.neomay.app.data.repository.AssetRepository
import java.io.File
import java.io.FileInputStream

private const val TAG = "NeoMayWebView"

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun EditorWebView(
    project: ProjectEntity,
    bridge: AndroidBridgeImpl,
    modifier: Modifier = Modifier,
    onReady: () -> Unit,
    onError: (String) -> Unit,
) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val currentOnReady by rememberUpdatedState(onReady)
    val currentOnError by rememberUpdatedState(onError)

    val webView = remember(project.id) {
        buildWebView(
            context = context,
            project = project,
            bridge = bridge,
            onReady = { currentOnReady() },
            onError = { message -> currentOnError(message) },
        )
    }

    DisposableEffect(webView) {
        onDispose {
            runCatching {
                webView.stopLoading()
                webView.loadUrl("about:blank")
                webView.destroy()
            }
        }
    }

    AndroidView(
        factory = { webView },
        modifier = modifier,
    )
}

private fun buildWebView(
    context: Context,
    project: ProjectEntity,
    bridge: AndroidBridgeImpl,
    onReady: () -> Unit,
    onError: (String) -> Unit,
): WebView {
    val webView = WebView(context).apply {
        layoutParams = ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT,
        )
        setBackgroundColor(android.graphics.Color.TRANSPARENT)
        isVerticalScrollBarEnabled = false
        isHorizontalScrollBarEnabled = false
        overScrollMode = View.OVER_SCROLL_NEVER
        isLongClickable = false
        setOnLongClickListener { true }
        isHapticFeedbackEnabled = false
        setLayerType(View.LAYER_TYPE_HARDWARE, null)
    }

    webView.settings.apply {
        javaScriptEnabled = true
        domStorageEnabled = true
        allowFileAccess = false
        allowContentAccess = false
        setSupportZoom(false)
        builtInZoomControls = false
        displayZoomControls = false
        mediaPlaybackRequiresUserGesture = false
        mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        textZoom = 100
        userAgentString = "$userAgentString NeoMay/${BuildConfig.VERSION_NAME}"
    }

    if (BuildConfig.DEBUG) {
        WebView.setWebContentsDebuggingEnabled(true)
    }

    val assetLoader = WebViewAssetLoader.Builder()
        .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(context))
        .addPathHandler("/imported/", importedPathHandler(context))
        .build()

    webView.webViewClient = object : WebViewClient() {
        override fun shouldInterceptRequest(
            view: WebView,
            request: WebResourceRequest,
        ): WebResourceResponse? = assetLoader.shouldInterceptRequest(request.url)

        override fun shouldOverrideUrlLoading(
            view: WebView,
            request: WebResourceRequest,
        ): Boolean {
            val url = request.url
            if (url.host == "appassets.androidplatform.net") return false
            if (BuildConfig.DEBUG && BuildConfig.DEV_SERVER_URL.isNotBlank()) return false
            runCatching {
                context.startActivity(Intent(Intent.ACTION_VIEW, url))
            }
            return true
        }

        override fun onPageFinished(view: WebView, url: String) {
            super.onPageFinished(view, url)
            if (url != "about:blank") onReady()
        }

        override fun onReceivedError(
            view: WebView,
            request: WebResourceRequest,
            error: WebResourceError,
        ) {
            super.onReceivedError(view, request, error)
            if (request.isForMainFrame) {
                onError(error.description?.toString() ?: "Не удалось загрузить редактор")
            }
        }

        override fun onRenderProcessGone(
            view: WebView,
            detail: android.webkit.RenderProcessGoneDetail,
        ): Boolean {
            Log.e(TAG, "render process gone, didCrash=${detail.didCrash()}")
            onError("Редактор остановлен системой. Откройте проект заново.")
            return true
        }
    }

    webView.webChromeClient = object : WebChromeClient() {
        override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
            Log.d(
                TAG,
                "${consoleMessage.message()} (${consoleMessage.sourceId()}:${consoleMessage.lineNumber()})",
            )
            return true
        }

        override fun getDefaultVideoPoster(): Bitmap? = null
    }

    webView.addJavascriptInterface(bridge, "AndroidBridge")
    bridge.attach(webView)

    webView.loadUrl(buildEditorUrl(context, project))
    return webView
}

private fun importedPathHandler(context: Context): WebViewAssetLoader.PathHandler =
    object : WebViewAssetLoader.PathHandler {
        override fun handle(path: String): WebResourceResponse? {
            val directory = File(context.filesDir, AssetRepository.IMPORTED_DIR)
            val file = File(directory, path)
            if (!file.exists() || !file.isFile) return null
            if (!file.canonicalPath.startsWith(directory.canonicalPath)) return null
            return WebResourceResponse("image/webp", null, FileInputStream(file))
        }
    }

private fun buildEditorUrl(context: Context, project: ProjectEntity): String {
    val useDevServer = BuildConfig.DEBUG && BuildConfig.DEV_SERVER_URL.isNotBlank()
    val base = if (useDevServer) {
        "${BuildConfig.DEV_SERVER_URL.trimEnd('/')}/index.html"
    } else {
        "${AssetRepository.ASSET_HOST}/assets/editor/index.html"
    }

    val isDark = (context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
        Configuration.UI_MODE_NIGHT_YES

    val builder = Uri.parse(base).buildUpon()
        .appendQueryParameter("projectId", project.id)
        .appendQueryParameter("projectName", project.name)
        .appendQueryParameter("workspaceType", project.workspaceType)
        .appendQueryParameter("theme", if (isDark) "dark" else "light")

    project.frameWidth?.let { builder.appendQueryParameter("frameWidth", it.toString()) }
    project.frameHeight?.let { builder.appendQueryParameter("frameHeight", it.toString()) }

    return builder.build().toString()
}
