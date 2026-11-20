package tech.corelink.pacify.ui.screen

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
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
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.OnboardingOption
import tech.corelink.pacify.data.OnboardingOptions
import tech.corelink.pacify.data.friendlyError

/** Pick faculty, department and level (POST /api/mobile/onboarding). */
@Composable
fun OnboardingScreen(api: MobileApiClient?, onDone: () -> Unit) {
    var options by remember { mutableStateOf<OnboardingOptions?>(null) }
    var faculty by remember { mutableStateOf<OnboardingOption?>(null) }
    var department by remember { mutableStateOf<OnboardingOption?>(null) }
    var level by remember { mutableStateOf<OnboardingOption?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(api) {
        if (api == null) return@LaunchedEffect
        try { options = api.onboardingOptions() } catch (e: Exception) { error = friendlyError(e) }
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Set up your profile", style = MaterialTheme.typography.headlineSmall)
        val o = options
        if (o == null && error == null) Text("Loading...")
        if (o != null) {
            Text("Faculty", style = MaterialTheme.typography.titleSmall)
            o.faculties.forEach { f ->
                FilterChip(selected = faculty?.id == f.id, onClick = { faculty = f; department = null }, label = { Text(f.name) })
            }
            if (faculty != null) {
                Text("Department", style = MaterialTheme.typography.titleSmall)
                o.departments.filter { it.facultyId == faculty?.id }.forEach { d ->
                    FilterChip(selected = department?.id == d.id, onClick = { department = d }, label = { Text(d.name) })
                }
            }
            Text("Level", style = MaterialTheme.typography.titleSmall)
            o.levels.forEach { l ->
                FilterChip(selected = level?.id == l.id, onClick = { level = l }, label = { Text(l.name) })
            }
            Button(
                enabled = !busy && faculty != null && department != null && level != null,
                modifier = Modifier.fillMaxWidth(),
                onClick = {
                    busy = true; error = null
                    scope.launch {
                        try {
                            api?.completeOnboarding(JsonObject(mapOf(
                                "facultyId" to JsonPrimitive(faculty!!.id),
                                "departmentId" to JsonPrimitive(department!!.id),
                                "levelId" to JsonPrimitive(level!!.id)
                            )))
                            onDone()
                        } catch (e: Exception) {
                            error = friendlyError(e)
                        } finally { busy = false }
                    }
                }
            ) { Text(if (busy) "Saving..." else "Continue") }
        }
        error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
    }
}
