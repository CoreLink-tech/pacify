package tech.corelink.pacify.ui.screen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import tech.corelink.pacify.data.MeResponse
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.SessionStore
import tech.corelink.pacify.data.friendlyError
import tech.corelink.pacify.ui.theme.PacifyMutedForeground

/** Profile summary, access status and sign-out. */
@Composable
fun AccountScreen(api: MobileApiClient?, sessionStore: SessionStore, onRedeem: () -> Unit) {
    var me by remember { mutableStateOf<MeResponse?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(api) {
        if (api == null) return@LaunchedEffect
        try { me = api.me() } catch (e: Exception) { error = friendlyError(e) }
    }

    Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Account", fontSize = 24.sp, fontWeight = FontWeight.Bold)
        val m = me
        if (m != null) {
            val name = listOfNotNull(m.user.firstName, m.user.lastName).joinToString(" ")
            if (name.isNotBlank()) Text(name, fontSize = 18.sp, fontWeight = FontWeight.Medium)
            Text(m.user.email, color = PacifyMutedForeground)
            Text(
                if (m.entitled) "Semester access: active${m.semester?.name?.let { " ($it)" } ?: ""}"
                else "Semester access: not active",
                color = PacifyMutedForeground
            )
            if (!m.entitled) Button(onClick = onRedeem, modifier = Modifier.fillMaxWidth()) { Text("Enter activation code") }
        }
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        OutlinedButton(
            modifier = Modifier.fillMaxWidth(),
            onClick = { scope.launch { error = sessionStore.signOut() } }
        ) { Text("Sign out") }
    }
}
