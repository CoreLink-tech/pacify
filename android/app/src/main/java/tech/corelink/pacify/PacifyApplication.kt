package tech.corelink.pacify

import android.app.Application
import com.clerk.api.Clerk
import tech.corelink.pacify.data.ClerkSessionStore
import tech.corelink.pacify.data.MobileApiClient
import tech.corelink.pacify.data.SessionStore

/**
 * Pacify Android app.
 *
 * Mirrors the web app at the repo root (Next.js, src/app/globals.css):
 * deep forest green primary (#14532d), slate foreground (#0f172a),
 * light slate background (#f8fafc). See android/README.md.
 *
 * Auth: Clerk, the same provider as the web app (@clerk/nextjs). The
 * publishable key is the same pk_test_ key the web app ships in
 * src/middleware.ts / src/app/layout.tsx. The session/token work is
 * delegated to the SDK; this class only wires it once at startup so the
 * session survives process death and the deep-link callback has a
 * configured SDK.
 */
class PacifyApplication : Application() {

    private var store: SessionStore? = null

    /** The app-wide session store, created lazily. */
    fun sessionStore(): SessionStore =
        store ?: ClerkSessionStore(
            context = this,
            publishableKey = BuildConfig.CLERK_PUBLISHABLE_KEY
        ).also { store = it }

    private var client: MobileApiClient? = null

    /** The one shared API client (Bearer Clerk token from the session store). */
    fun apiClient(): MobileApiClient =
        client ?: MobileApiClient(sessionStore()).also { client = it }

    override fun onCreate() {
        super.onCreate()
        if (BuildConfig.CLERK_PUBLISHABLE_KEY.isNotBlank()) {
            Clerk.initialize(this, BuildConfig.CLERK_PUBLISHABLE_KEY)
        }
    }
}
