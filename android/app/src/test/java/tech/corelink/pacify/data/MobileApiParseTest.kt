package tech.corelink.pacify.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MobileApiParseTest {

    @Test
    fun meParsed() {
        val r = parseMe("""{"user":{"id":"u1","email":"a@b.c","firstName":"A","entitled":false,"onboardingCompleted":false},"entitled":false,"semester":{"id":"s1","name":"2026/1","priceNaira":5000,"code":"S1"},"subscription":null}""")
        assertEquals("u1", r.user.id); assertEquals("a@b.c", r.user.email)
        assertFalse(r.entitled); assertEquals("S1", r.semester?.code); assertNull(r.subscription)
    }

    @Test
    fun onboardingOptionsParsed() {
        val o = parseOnboardingOptions("""{"faculties":[{"id":"f1","name":"Medical"}],"departments":[{"id":"d1","name":"Physio","facultyId":"f1"}],"levels":[{"id":"l1","name":"400","code":"L4"}]}""")
        assertEquals(1, o.faculties.size); assertEquals("f1", o.departments[0].facultyId)
    }

    @Test
    fun dashboardParsed() {
        val d = parseDashboard("""{"profile":{"faculty":"Medical","department":"Physio","level":"400"},"entitled":true,"courses":[{"id":"c1","code":"BIO101","title":"Bio","creditUnits":3}],"recentProgress":[{"topicId":"t1","topicTitle":"Cell","courseId":"c1","courseCode":"BIO101","isCompleted":true,"lastAccessedAt":"2026-11-01T00:00:00.000Z"}]}""")
        assertTrue(d.entitled); assertEquals("BIO101", d.courses[0].code); assertTrue(d.recent[0].isCompleted)
    }

    @Test
    fun coursesParsed() {
        val list = parseCourses("""{"courses":[{"id":"c1","code":"BIO101","title":"Bio","description":"d","creditUnits":3,"facultyName":"Med","departmentName":"Physio","levelName":"400"}]}""")
        assertEquals("BIO101", list[0].code); assertEquals(3, list[0].creditUnits)
    }

    @Test
    fun courseDetailParsed() {
        val d = parseCourseDetail("""{"course":{"id":"c1","code":"BIO101","title":"Bio"},"topics":[{"id":"t1","title":"Cell","order":1,"isCompleted":true}],"progress":{"total":2,"completed":1,"percent":50}}""")
        assertEquals("c1", d.course.id); assertEquals(1, d.topics.size); assertEquals(50, d.percent)
    }

    @Test
    fun topicParsed() {
        val t = parseTopic("""{"topic":{"id":"t1","title":"Cell","order":1},"material":{"id":"m1","title":"Lec","content":"x","contentFormat":"TEXT","version":1},"progress":{"isCompleted":false},"prev":null,"next":{"id":"t2","title":"Next"}}""")
        assertEquals("Cell", t.topic.title); assertEquals("x", t.material?.content); assertNull(t.prev); assertEquals("t2", t.next?.id)
    }

    @Test
    fun examsParsed() {
        val e = parseExams("""{"exams":[{"id":"e1","title":"Mid","status":"PUBLISHED","durationMinutes":60,"totalQuestions":20,"attemptsUsed":1,"inProgressAttemptId":null}]}""")
        assertEquals("Mid", e[0].title); assertEquals(60, e[0].durationMinutes)
    }

    @Test
    fun examStartParsed() {
        val s = parseExamStart("""{"attempt":{"id":"a1","startedAt":"2026-11-19T00:00:00.000Z","deadlineAt":"2026-11-19T01:00:00.000Z","totalQuestions":1},"questions":[{"id":"q1","questionText":"2+2?","difficulty":"EASY","order":1,"options":[{"id":"o1","optionText":"4","order":1}]}]}""")
        assertEquals("a1", s.attempt.id); assertEquals("4", s.questions[0].options[0].text)
    }

    @Test
    fun examResultParsed() {
        val r = parseExamResult("""{"result":{"attemptId":"a1","status":"SUBMITTED","percentage":90.0,"correctCount":9,"totalQuestions":10}}""")
        assertEquals(90.0, r.percentage ?: -1.0, 0.01); assertEquals(9, r.correctCount)
    }

    @Test
    fun examResultParsedFromRealServerShape() {
        val r = parseExamResult("""{"result":{"attempt":{"id":"a1","status":"SUBMITTED","percentage":"72.5","correctCount":29,"totalQuestions":40},"exam":{"passingScore":50}}}""")
        assertEquals("a1", r.attemptId); assertEquals(72.5, r.percentage ?: -1.0, 0.01)
        assertEquals(29, r.correctCount); assertEquals(true, r.passed)
    }

    @Test
    fun practiceCheckParsed() {
        val c = parsePracticeCheck("""{"isCorrect":true,"correctOptionId":"o2","explanation":"Because."}""")
        assertEquals(true, c.isCorrect); assertEquals("o2", c.correctOptionId); assertEquals("Because.", c.explanation)
    }

    @Test
    fun practiceParsed() {
        val p = parsePractice("""{"topic":{"id":"t1","title":"Cell"},"questions":[{"id":"q1","questionText":"?","difficulty":"EASY","options":[{"id":"o1","optionText":"a","order":1}]}]}""")
        assertEquals("t1", p.topicId); assertEquals("a", p.questions[0].options[0].text)
    }

    @Test
    fun historyAndSubscriptionParsed() {
        val h = parseExamHistory("""{"history":[{"attemptId":"a1","examId":"e1","examTitle":"Mid","status":"SUBMITTED","percentage":80.0,"correctCount":8,"totalQuestions":10,"submittedAt":"2026-11-19T00:00:00.000Z"}]}""")
        assertEquals("a1", h[0].attemptId); assertEquals(80.0, h[0].percentage ?: -1.0, 0.01)
        val s = parseSubscription("""{"entitled":false,"semester":{"id":"s1","name":"2025/26"},"subscription":null}""")
        assertFalse(s.entitled); assertEquals("s1", s.semester?.id)
    }

    @Test
    fun apiExceptionCarriesStatusAndCode() {
        val ex = ApiException(403, "SUBSCRIPTION_REQUIRED", "Activate semester access.")
        assertEquals(403, ex.status); assertEquals("SUBSCRIPTION_REQUIRED", ex.code)
    }
}
