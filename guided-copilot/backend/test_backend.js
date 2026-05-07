// Test Suite — Guided Copilot Backend
// Testing & QA Lead: Siri (Role 6)

const BASE_URL = 'http://localhost:3000';

async function runTests() {
  console.log('🧪 Running Guided Copilot Backend Tests\n');
  let passed = 0;
  let failed = 0;

  // Test 1: Health check
  try {
    const res = await fetch(`${BASE_URL}/api/test`);
    const data = await res.json();
    if (data.success) {
      console.log('✅ Test 1 PASSED: /api/test — Groq API connected');
      passed++;
    } else {
      console.log('❌ Test 1 FAILED: /api/test — API not connected');
      failed++;
    }
  } catch (e) {
    console.log('❌ Test 1 FAILED: Server not running —', e.message);
    failed++;
  }

  // Test 2: Intents endpoint
  try {
    const res = await fetch(`${BASE_URL}/api/intents`);
    const data = await res.json();
    if (Array.isArray(data) && data.length === 4) {
      console.log('✅ Test 2 PASSED: /api/intents — Returns 4 intents:', data.map(d => d.id).join(', '));
      passed++;
    } else {
      console.log('❌ Test 2 FAILED: /api/intents — Expected 4 intents');
      failed++;
    }
  } catch (e) {
    console.log('❌ Test 2 FAILED:', e.message);
    failed++;
  }

  // Test 3: Chat endpoint
  try {
    const res = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'student',
        category: 'Study Tips & Techniques',
        userQuestion: 'How do I study effectively?',
        conversationHistory: []
      })
    });
    const data = await res.json();
    if (data.response && data.response.length > 50) {
      console.log('✅ Test 3 PASSED: /api/chat — AI response received');
      passed++;
    } else {
      console.log('❌ Test 3 FAILED: /api/chat — Empty or short response');
      failed++;
    }
  } catch (e) {
    console.log('❌ Test 3 FAILED:', e.message);
    failed++;
  }

  // Test 4: Follow-up endpoint
  try {
    const res = await fetch(`${BASE_URL}/api/followup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'student',
        category: 'Study Tips & Techniques',
        lastQuestion: 'How do I study effectively?',
        lastAnswer: 'Use the Pomodoro technique: 25 min study, 5 min break. Review notes within 24 hours.'
      })
    });
    const data = await res.json();
    if (data.followup && data.followup.length === 4) {
      console.log('✅ Test 4 PASSED: /api/followup — Returns 4 follow-up questions');
      passed++;
    } else {
      console.log('❌ Test 4 FAILED: /api/followup — Expected 4 follow-up questions');
      failed++;
    }
  } catch (e) {
    console.log('❌ Test 4 FAILED:', e.message);
    failed++;
  }

  // Test 5: Invalid intent validation
  try {
    const res = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ intent: 'invalid', category: 'test', userQuestion: 'test' })
    });
    if (res.status === 400) {
      console.log('✅ Test 5 PASSED: Invalid intent returns 400 error');
      passed++;
    } else {
      console.log('❌ Test 5 FAILED: Expected 400 for invalid intent');
      failed++;
    }
  } catch (e) {
    console.log('❌ Test 5 FAILED:', e.message);
    failed++;
  }

  console.log(`\n📊 Results: ${passed} passed, ${failed} failed out of ${passed + failed} tests`);
  if (failed === 0) console.log('🎉 All tests passed!');
}

runTests();
