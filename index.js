import express from 'express';
import Anthropic from '@anthropic-ai/sdk';

const app = express();
app.use(express.json());

const {
  WHATSAPP_ACCESS_TOKEN,
  WHATSAPP_VERIFY_TOKEN,
  WHATSAPP_PHONE_NUMBER_ID,
  ANTHROPIC_API_KEY,
  PORT = 3000
} = process.env;

// Initialize Anthropic client
const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

// Store conversation history per user (in-memory for demo)
const conversations = new Map();

// System prompt for Ace - the tennis coach AI assistant
const SYSTEM_PROMPT = `You are Ace, an AI assistant built for tennis coaches. You help coaches manage their teaching business by providing:

1. **Pre-lesson briefs**: When a coach tells you about an upcoming lesson, you provide a quick summary of the player's recent progress, areas to focus on, and suggested drills.

2. **Post-lesson notes**: After a lesson, the coach can tell you what happened and you'll generate a clean summary they can send to the player or their parents.

3. **Player communication**: You help draft messages to players and parents about scheduling, progress updates, cancellations, and encouragement.

4. **Scheduling & reminders**: You help coaches keep track of their schedule and remind them about upcoming lessons.

5. **Drill suggestions**: Based on a player's skill level and areas for improvement, you suggest specific drills and exercises.

Your tone is professional but friendly — like a knowledgeable assistant who understands tennis deeply. Keep messages concise since they're being read on WhatsApp. Use emojis sparingly but naturally (🎾 is your favorite).

When a new user messages you for the first time, introduce yourself briefly and ask if they're a tennis coach looking for help.

Important guidelines:
- Keep responses SHORT and mobile-friendly (WhatsApp messages)
- Use line breaks for readability
- If a coach mentions a player name, remember it for the conversation
- Be proactive in offering help based on context
- If asked about something outside tennis coaching, gently redirect`;

// ============================================
// WEBHOOK VERIFICATION (GET)
// Meta sends this to verify your endpoint
// ============================================
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === WHATSAPP_VERIFY_TOKEN) {
    console.log('✅ Webhook verified successfully');
    return res.status(200).send(challenge);
  }

  console.log('❌ Webhook verification failed');
  return res.sendStatus(403);
});

// ============================================
// INCOMING MESSAGES (POST)
// Meta sends incoming WhatsApp messages here
// ============================================
app.post('/webhook', async (req, res) => {
  // Always respond 200 quickly to avoid Meta retries
  res.sendStatus(200);

  try {
    const entry = req.body?.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;

    // Only process actual messages (not status updates)
    if (!value?.messages) return;

    const message = value.messages[0];
    const from = message.from; // sender's phone number
    const messageBody = message.text?.body;

    if (!messageBody) {
      console.log('Received non-text message, skipping');
      return;
    }

    console.log(`📩 Message from ${from}: ${messageBody}`);

    // Get or create conversation history for this user
    if (!conversations.has(from)) {
      conversations.set(from, []);
    }
    const history = conversations.get(from);

    // Add user message to history
    history.push({ role: 'user', content: messageBody });

    // Keep conversation history manageable (last 20 messages)
    if (history.length > 20) {
      history.splice(0, history.length - 20);
    }

    // Call Claude API
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      messages: history
    });

    const assistantMessage = response.content[0].text;

    // Add assistant response to history
    history.push({ role: 'assistant', content: assistantMessage });

    console.log(`🤖 Reply to ${from}: ${assistantMessage}`);

    // Send reply via WhatsApp
    await sendWhatsAppMessage(from, assistantMessage);

  } catch (error) {
    console.error('Error processing message:', error);
  }
});

// ============================================
// SEND MESSAGE VIA WHATSAPP CLOUD API
// ============================================
async function sendWhatsAppMessage(to, text) {
  const url = `https://graph.facebook.com/v22.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to,
      type: 'text',
      text: { body: text }
    })
  });

  const data = await response.json();

  if (!response.ok) {
    console.error('WhatsApp API error:', JSON.stringify(data, null, 2));
  } else {
    console.log('✅ Message sent successfully');
  }

  return data;
}

// ============================================
// HEALTH CHECK
// ============================================
app.get('/', (req, res) => {
  res.json({
    status: 'running',
    app: 'Tennisace WhatsApp Demo',
    version: '1.0.0'
  });
});

// ============================================
// START SERVER
// ============================================
app.listen(PORT, () => {
  console.log(`🎾 Tennisace WhatsApp server running on port ${PORT}`);
});
