package tech.corelink.pacify.ui.screen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.SubscriptionState
import tech.corelink.pacify.data.friendlyError

/**
 * Semester access: shows current status and lets the student redeem an
 * activation code (POST /api/mobile/subscription/redeem).
 */
@Composable
fun SubscriptionScreen(api: MobileApiClient?, onActivated: () -> Unit = {}) {
    var state by remember { mutableStateOf<SubscriptionState?>(null) }
    var code by remember { mutableStateOf("") }
    var message by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(api) {
        if (api == null) return@LaunchedEffect
        try {
            state = api.subscription()
        } catch (e: Exception) {
            message = friendlyError(e)
        }
    }

    Column(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Semester access", style = MaterialTheme.typography.headlineSmall)
        val s = state
        when {
            s == null -> Text("Checking your access...")
            s.entitled -> Text("Your access is active${s.semester?.name?.let { " for $it" } ?: ""}.")
            else -> Text("Enter your activation code to unlock courses, exams and practice.")
        }
        if (s != null && !s.entitled) {
            OutlinedTextField(
                value = code,
                onValueChange = { code = it.trim().uppercase() },
                label = { Text("Activation code") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth()
            )
            Button(
                enabled = !busy && code.isNotBlank() && api != null,
                onClick = {
                    busy = true
                    message = null
                    scope.launch {
                        try {
                            api?.redeem(code)
                            state = api?.subscription()
                            if (state?.entitled == true) onActivated()
                        } catch (e: Exception) {
                            message = friendlyError(e)
                        } finally {
                            busy = false
                        }
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) { Text(if (busy) "Checking..." else "Activate") }
        }
        message?.let {
            Spacer(Modifier.height(4.dp))
            Text(it, color = MaterialTheme.colorScheme.error)
        }
    }
}
