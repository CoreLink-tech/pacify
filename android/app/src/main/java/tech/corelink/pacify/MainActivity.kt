package tech.corelink.pacify

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import tech.corelink.pacify.data.ProgressStore
import tech.corelink.pacify.ui.PacifyNavHost
import tech.corelink.pacify.ui.theme.PacifyTheme

class MainActivity : ComponentActivity() {
    private lateinit var progressStore: ProgressStore

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        progressStore = ProgressStore(applicationContext)
        setContent {
            PacifyTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    PacifyNavHost(progressStore = progressStore)
                }
            }
        }
    }
}
