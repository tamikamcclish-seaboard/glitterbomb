import path from 'node:path';

interface OneDriveResult {
  isOneDrive: boolean;
  localPath: string;
  linkType: 'local' | 'onedrive';
}

export class OneDriveResolver {
  private oneDrivePaths: string[] = [];

  constructor() {
    this.detectOneDrivePaths();
  }

  private detectOneDrivePaths(): void {
    const candidates = [
      process.env.OneDriveCommercial,
      process.env.OneDriveConsumer,
      process.env.OneDrive,
    ];

    for (const candidate of candidates) {
      if (candidate) {
        this.oneDrivePaths.push(path.normalize(candidate).toLowerCase());
      }
    }
  }

  resolve(filePath: string): OneDriveResult {
    const normalized = path.normalize(filePath).toLowerCase();
    const isOneDrive = this.oneDrivePaths.some((odPath) => normalized.startsWith(odPath));

    return {
      isOneDrive,
      localPath: filePath,
      linkType: isOneDrive ? 'onedrive' : 'local',
    };
  }
}
