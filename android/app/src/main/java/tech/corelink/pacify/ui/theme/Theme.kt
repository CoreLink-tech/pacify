package tech.corelink.pacify.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val LightColors = lightColorScheme(
    primary = PacifyPrimary,
    onPrimary = Color.White,
    background = PacifyBackground,
    onBackground = PacifyForeground,
    surface = PacifyCard,
    onSurface = PacifyForeground,
    surfaceVariant = PacifyPrimarySubtle,
    onSurfaceVariant = PacifyMutedForeground,
    outline = PacifyBorder,
    error = PacifyDestructive,
    secondary = PacifyPrimaryHover
)

/** PACIFY theme: deep forest green on slate surfaces, matching the web app. */
@Composable
fun PacifyTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = LightColors, content = content)
}
