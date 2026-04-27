import { Router } from 'express';
import { execFile } from 'node:child_process';

const router = Router();

interface SendRequest {
  to: string;
  subject: string;
  body: string;
}

/** Escape a string for safe embedding inside a PowerShell double-quoted string. */
function sanitizeForPS(value: string): string {
  return value
    .replace(/`/g, '``')
    .replace(/"/g, '`"')
    .replace(/\$/g, '`$');
}

function sendViaOutlook(to: string, subject: string, body: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const safeTo = sanitizeForPS(to);
    const safeSubject = sanitizeForPS(subject);
    const safeBody = sanitizeForPS(body);

    const psScript =
      `$ol = New-Object -ComObject Outlook.Application;` +
      ` $mail = $ol.CreateItem(0);` +
      ` $mail.To = "${safeTo}";` +
      ` $mail.Subject = "${safeSubject}";` +
      ` $mail.Body = "${safeBody}";` +
      ` $mail.Send();` +
      ` Write-Output "OK"`;

    const encoded = Buffer.from(psScript, 'utf16le').toString('base64');

    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
      { timeout: 30_000 },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(stderr?.trim() || error.message));
          return;
        }
        if (stdout.trim() === 'OK') {
          resolve();
        } else {
          reject(new Error(stderr?.trim() || 'Outlook send returned unexpected output'));
        }
      }
    );
  });
}

router.post('/send-dr-request', async (req, res) => {
  const { to, subject, body } = req.body as SendRequest;

  if (!to || !subject || !body) {
    res.status(400).json({ error: 'Missing required fields: to, subject, body' });
    return;
  }

  try {
    await sendViaOutlook(to, subject, body);
    res.json({ ok: true });
  } catch (err: any) {
    console.error('send-dr-request failed:', err.message);
    res.status(500).json({ error: 'Failed to send email', details: err.message });
  }
});

export default router;
