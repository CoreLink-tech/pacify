package tech.corelink.pacify.data

import kotlinx.coroutines.flow.StateFlow

/** Contract shared by the SharedPreferences store and the in-memory test fake. */
interface ProgressStoreDelegate {
    val completedTopicIds: StateFlow<Set<String>>
    val lastAccessedTopicId: StateFlow<String?>

    fun markAccessed(topicId: String)
    fun setCompleted(topicId: String, completed: Boolean)
    fun isCompleted(topicId: String): Boolean
}
