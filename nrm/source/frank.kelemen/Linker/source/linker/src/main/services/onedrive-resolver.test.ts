import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('OneDriveResolver', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should classify path inside OneDrive as onedrive', async () => {
    process.env.OneDrive = 'C:\\Users\\test\\OneDrive';
    process.env.OneDriveCommercial = '';
    process.env.OneDriveConsumer = '';
    // Re-import to pick up env change
    const { OneDriveResolver } = await import('./onedrive-resolver');
    const resolver = new OneDriveResolver();
    const result = resolver.resolve('C:\\Users\\test\\OneDrive\\Documents\\file.docx');
    expect(result.isOneDrive).toBe(true);
    expect(result.linkType).toBe('onedrive');
  });

  it('should classify path outside OneDrive as local', async () => {
    process.env.OneDrive = 'C:\\Users\\test\\OneDrive';
    process.env.OneDriveCommercial = '';
    process.env.OneDriveConsumer = '';
    const { OneDriveResolver } = await import('./onedrive-resolver');
    const resolver = new OneDriveResolver();
    const result = resolver.resolve('C:\\Users\\test\\Desktop\\file.txt');
    expect(result.isOneDrive).toBe(false);
    expect(result.linkType).toBe('local');
  });

  it('should detect OneDriveCommercial path', async () => {
    process.env.OneDriveCommercial = 'C:\\Users\\test\\OneDrive - Company';
    process.env.OneDrive = '';
    process.env.OneDriveConsumer = '';
    const { OneDriveResolver } = await import('./onedrive-resolver');
    const resolver = new OneDriveResolver();
    const result = resolver.resolve('C:\\Users\\test\\OneDrive - Company\\work\\file.xlsx');
    expect(result.isOneDrive).toBe(true);
    expect(result.linkType).toBe('onedrive');
  });

  it('should return local path in result', async () => {
    process.env.OneDrive = 'C:\\Users\\test\\OneDrive';
    const { OneDriveResolver } = await import('./onedrive-resolver');
    const resolver = new OneDriveResolver();
    const inputPath = 'C:\\Users\\test\\Desktop\\report.pdf';
    const result = resolver.resolve(inputPath);
    expect(result.localPath).toBe(inputPath);
  });

  it('should handle missing OneDrive env vars gracefully', async () => {
    process.env.OneDrive = '';
    process.env.OneDriveCommercial = '';
    process.env.OneDriveConsumer = '';
    const { OneDriveResolver } = await import('./onedrive-resolver');
    const resolver = new OneDriveResolver();
    const result = resolver.resolve('C:\\Users\\test\\Documents\\file.txt');
    expect(result.isOneDrive).toBe(false);
    expect(result.linkType).toBe('local');
  });
});
