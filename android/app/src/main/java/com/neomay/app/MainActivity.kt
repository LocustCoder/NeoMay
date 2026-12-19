package com.neomay.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.neomay.app.navigation.NeoMayNavHost
import com.neomay.app.ui.theme.NeoMayTheme

class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            NeoMayTheme {
                NeoMayNavHost()
            }
        }
    }
}
