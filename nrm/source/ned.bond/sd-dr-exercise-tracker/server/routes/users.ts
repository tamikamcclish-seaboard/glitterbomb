import { Router, Request, Response } from 'express';
import { execFile } from 'node:child_process';

const router = Router();

interface ADUser {
  displayName: string;
  username: string;
  email: string;
}

function searchADUsers(query: string): Promise<ADUser[]> {
  return new Promise((resolve) => {
    const sanitized = query.replace(/['"\\]/g, '');
    const psScript =
      `$s=[adsisearcher]"(&(objectClass=user)(|(displayName=*${sanitized}*)(sAMAccountName=*${sanitized}*)(mail=*${sanitized}*)))";` +
      ' $s.PropertiesToLoad.AddRange(@("displayname","samaccountname","mail"));' +
      ' $s.SizeLimit=20;' +
      ' $r=$s.FindAll();' +
      ' $r | ForEach-Object { [PSCustomObject]@{displayName=$_.Properties["displayname"][0]; username=$_.Properties["samaccountname"][0]; email=if($_.Properties["mail"]){$_.Properties["mail"][0]}else{""}} } | ConvertTo-Json -Compress';

    const encoded = Buffer.from(psScript, 'utf16le').toString('base64');

    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
      { timeout: 10_000 },
      (error, stdout, stderr) => {
        if (error) {
          console.error('AD search failed:', stderr || error.message);
          resolve([]);
          return;
        }

        const trimmed = stdout.trim();
        if (!trimmed) {
          resolve([]);
          return;
        }

        try {
          const parsed = JSON.parse(trimmed);
          const users: ADUser[] = Array.isArray(parsed) ? parsed : [parsed];
          resolve(
            users.map((u) => ({
              displayName: u.displayName || '',
              username: u.username || '',
              email: u.email || '',
            }))
          );
        } catch {
          console.error('Failed to parse AD response:', trimmed);
          resolve([]);
        }
      }
    );
  });
}

router.get('/', async (req: Request, res: Response) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  if (query.length < 2) {
    res.json([]);
    return;
  }

  const users = await searchADUsers(query);
  res.json(users);
});

export default router;
