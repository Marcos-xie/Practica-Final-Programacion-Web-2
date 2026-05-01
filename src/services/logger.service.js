import { config } from '../config/index.js';

export const logToSlack = async (error, req) => {
  if (!config.slack.webhookUrl) {
    console.error('[SLACK] No webhook URL configured, skipping notification');
    return;
  }

  const payload = {
    text: ':rotating_light: *Error 5XX en BildyApp*',
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: '🚨 Error 5XX detectado'
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Timestamp:*\n${new Date().toISOString()}`
          },
          {
            type: 'mrkdwn',
            text: `*Método:*\n${req.method}`
          },
          {
            type: 'mrkdwn',
            text: `*Ruta:*\n${req.originalUrl}`
          },
          {
            type: 'mrkdwn',
            text: `*Status:*\n${error.statusCode || 500}`
          }
        ]
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Mensaje:*\n\`\`\`${error.message}\`\`\``
        }
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Stack Trace:*\n\`\`\`${error.stack ? error.stack.substring(0, 500) : 'No stack trace'}\`\`\``
        }
      }
    ]
  };

  try {
    await fetch(config.slack.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.error('[SLACK] Failed to send notification:', err.message);
  }
};
