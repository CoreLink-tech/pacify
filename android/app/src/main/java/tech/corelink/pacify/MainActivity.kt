package tech.corelink.pacify

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import androidx.lifecycle.lifecycleScope
import com.clerk.api.Clerk
import kotlinx.coroutines.launch
import tech.corelink.pacify.data.ProgressStore
import tech.corelink.pacify.ui.PacifyNavHost
import tech.corelink.pacify.ui.theme.PacifyTheme

class MainActivity : ComponentActivity() {
    private lateinit var progressStore: ProgressStore

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        progressStore = ProgressStore(applicationContext)
        handleClerkDeepLink(intent)
        setContent {
            PacifyTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    PacifyNavHost(
                        progressStore = progressStore,
                        // Session store; Clerk is initialized in PacifyApplication.
                        sessionStore = (application as PacifyApplication).sessionStore(),
                        api = (application as PacifyApplication).apiClient()
                    )
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleClerkDeepLink(intent)
    }

    /** Forwards the Clerk hosted-auth callback (clerk://...) to the SDK. */
    private fun handleClerkDeepLink(intent: Intent?) {
        val uri = intent?.data ?: return
        if (uri.scheme != "clerk") return
        lifecycleScope.launch {
            runCatching { Clerk.auth.handle(uri) }
        }
    }
}
