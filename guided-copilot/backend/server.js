import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Groq from 'groq-sdk';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const intents = {
  student: {
    name: "Student Assistant",
    dropdownOptions: [
      "Course Selection Advice",
      "Study Tips & Techniques",
      "Exam Preparation",
      "Career Guidance",
      "Scholarship Information",
      "Time Management"
    ],
    systemPrompt: "You are a professional student assistant. Provide practical, structured advice with specific details."
  },
  referrer: {
    name: "Referrer Assistant",
    dropdownOptions: [
      "Referral Program Details",
      "Commission Structure",
      "Marketing Materials",
      "Tracking Referrals",
      "Payment Process",
      "Best Practices"
    ],
    systemPrompt: "You are a professional referral program assistant. Provide structured, actionable guidance with specific details."
  },
  hr: {
    name: "HR Assistant",
    dropdownOptions: [
      "Recruitment Process",
      "Employee Onboarding",
      "Performance Reviews",
      "Leave Policy",
      "Training Programs",
      "Employee Relations"
    ],
    systemPrompt: "You are a professional HR assistant. Provide structured, compliant HR guidance with specific details."
  },
  college: {
    name: "College Administration",
    dropdownOptions: [
      "Admission Process",
      "Fee Structure",
      "Course Catalog",
      "Scholarship Programs",
      "Campus Facilities",
      "Placement Support"
    ],
    systemPrompt: "You are a professional college administrator. Provide structured, accurate information with specific details."
  }
};

app.get('/api/intents', (req, res) => {
  const intentsList = Object.keys(intents).map(key => ({
    id: key,
    name: intents[key].name,
    options: intents[key].dropdownOptions
  }));
  res.json(intentsList);
});

// Generate UNIQUE follow-up questions - COMPLETELY REWRITTEN
app.post('/api/followup', async (req, res) => {
  try {
    const { intent, category, lastQuestion, lastAnswer } = req.body;
    
    // Create a unique session ID to prevent caching
    const sessionId = Date.now() + Math.random();
    
    const prompt = `CONTEXT:
Category: ${category}
User Question: "${lastQuestion}"

AI's COMPLETE ANSWER:
"""
${lastAnswer}
"""

TASK: Create 4 COMPLETELY DIFFERENT follow-up questions based ONLY on the answer above.

CRITICAL RULES:
1. Each question MUST reference a SPECIFIC detail from the answer (a number, date, requirement, step, or example)
2. DO NOT use generic phrases like "tell me more" or "can you explain"
3. Questions should explore DIFFERENT aspects of the answer
4. Make questions that a real person would ask to get deeper understanding

Example format:
If answer says "The scholarship requires 3.5 GPA, 2 recommendation letters, and deadline is March 15"
Questions should be:
["What happens if my GPA is 3.4?", "Who should write the recommendation letters?", "Is March 15 the postmark or receipt deadline?", "Can I submit additional materials?"]

Return ONLY a JSON array of 4 strings.`;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: "You generate specific, contextual follow-up questions. Return ONLY valid JSON arrays. Each question must reference a specific detail from the answer." },
        { role: "user", content: prompt }
      ],
      model: "llama-3.1-8b-instant",
      temperature: 1.0, // Maximum creativity
      max_tokens: 600,
    });
    
    let followupQuestions = [];
    try {
      let responseText = completion.choices[0]?.message?.content || '[]';
      responseText = responseText.trim();
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      // Try to find JSON array in the response
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        responseText = jsonMatch[0];
      }
      
      followupQuestions = JSON.parse(responseText);
      if (!Array.isArray(followupQuestions)) followupQuestions = [];
    } catch (e) {
      console.error('Parse error:', e);
    }
    
    // If parsing failed or not enough questions, extract from answer
    if (followupQuestions.length < 4) {
      // Extract key phrases from answer to create questions
      const sentences = lastAnswer.split(/[.!?]+/).filter(s => s.length > 30);
      const keyPhrases = sentences.slice(0, 4).map(s => s.trim().substring(0, 50));
      
      followupQuestions = keyPhrases.map(phrase => 
        `You mentioned "${phrase}...", can you elaborate on that?`
      );
      
      while (followupQuestions.length < 4) {
        followupQuestions.push(`What specific requirements did you mention about ${category}?`);
      }
    }
    
    console.log('✅ Generated NEW follow-ups for:', lastQuestion.substring(0, 50));
    console.log('Questions:', followupQuestions);
    
    res.json({ followup: followupQuestions.slice(0, 4) });
  } catch (error) {
    console.error('Error:', error);
    // Create dynamic questions based on the answer content
    const lastAnswer = req.body.lastAnswer || '';
    const words = lastAnswer.split(' ').slice(0, 100).join(' ');
    res.json({ 
      followup: [
        `Regarding "${words.substring(0, 60)}...", can you provide more details?`,
        "What are the specific requirements or steps involved?",
        "Are there any important deadlines or considerations?",
        "What common mistakes should I avoid?"
      ]
    });
  }
});

app.get('/api/test', async (req, res) => {
  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: "user", content: "Say 'API is working!'" }],
      model: "llama-3.1-8b-instant",
      max_tokens: 50,
    });
    res.json({ success: true, response: completion.choices[0]?.message?.content });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { intent, category, userQuestion, conversationHistory } = req.body;
    
    const intentConfig = intents[intent];
    if (!intentConfig) {
      return res.status(400).json({ error: 'Invalid intent' });
    }
    
    const structuredPrompt = `${intentConfig.systemPrompt} 

Provide a DETAILED, SPECIFIC answer with concrete information.

FORMAT:
📌 Overview
[2-3 sentences introducing the topic]

🔹 Key Points
• Specific point 1 with details
• Specific point 2 with details
• Specific point 3 with details

📋 Important Details
• Include specific numbers, dates, requirements
• Mention any deadlines or qualifications

✅ Summary
[Brief conclusion]

Topic: ${category}`;
    
    const userMsg = userQuestion || `Please provide detailed information about ${category}. Include specific numbers, dates, and requirements.`;
    
    const messages = [
      { role: "system", content: structuredPrompt },
      { role: "user", content: userMsg }
    ];
    
    if (conversationHistory && conversationHistory.length > 0) {
      const recentHistory = conversationHistory.slice(-8);
      messages.splice(1, 0, ...recentHistory);
    }
    
    const completion = await groq.chat.completions.create({
      messages: messages,
      model: "llama-3.1-8b-instant",
      temperature: 0.7,
      max_tokens: 1000,
    });
    
    const aiResponse = completion.choices[0]?.message?.content;
    
    if (!aiResponse) {
      return res.status(500).json({ error: 'Empty response from AI' });
    }
    
    res.json({ response: aiResponse });
    
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      error: 'Failed to get response from AI',
      details: error.message
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});