package tech.corelink.pacify.data

import android.content.Context
import android.content.SharedPreferences
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Local topic progress store (offline equivalent of topicProgress table:
 * userId + topicId -> isCompleted / lastAccessedAt in src/database/schema).
 *
 * Web records access + completion server-side via recordTopicAccess /
 * markTopicComplete. Android has no backend yet, so progress is kept on
 * device and surfaced through a StateFlow so the UI reacts to changes.
 */
class ProgressStore(context: Context) : ProgressStoreDelegate {
    private val prefs: SharedPreferences =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private val _completedTopicIds = MutableStateFlow(readCompleted())
    override val completedTopicIds: StateFlow<Set<String>> = _completedTopicIds.asStateFlow()

    private val _lastAccessedTopicId = MutableStateFlow(prefs.getString(KEY_LAST_ACCESSED, null))
    override val lastAccessedTopicId: StateFlow<String?> = _lastAccessedTopicId.asStateFlow()

    override fun markAccessed(topicId: String) {
        prefs.edit().putString(KEY_LAST_ACCESSED, topicId).apply()
        _lastAccessedTopicId.value = topicId
    }

    override fun setCompleted(topicId: String, completed: Boolean) {
        val next = _completedTopicIds.value.toMutableSet()
        if (completed) next.add(topicId) else next.remove(topicId)
        prefs.edit().putStringSet(KEY_COMPLETED, next).apply()
        _completedTopicIds.value = next.toSet()
    }

    override fun isCompleted(topicId: String): Boolean = topicId in _completedTopicIds.value

    private fun readCompleted(): Set<String> =
        prefs.getStringSet(KEY_COMPLETED, emptySet())?.toSet() ?: emptySet()

    companion object {
        const val PREFS_NAME = "pacify_progress"
        const val KEY_COMPLETED = "completed_topic_ids"
        const val KEY_LAST_ACCESSED = "last_accessed_topic_id"
    }
}
