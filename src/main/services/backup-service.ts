import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { getDatabasePath, closeDatabase, getDatabase } from '../database/connection';
import { ScreenshotManager } from '../storage/screenshot-manager';

export class BackupService {
  static async exportBackup(targetZipPath: string): Promise<{ success: boolean; path: string; size: number }> {
    const dbPath = getDatabasePath();
    const screenshotsDir = ScreenshotManager.getStorageDirectory();
    
    const zip = new JSZip();

    // 1. Read SQLite DB file (flush WAL if needed)
    const db = getDatabase();
    db.pragma('wal_checkpoint(TRUNCATE)');

    const dbBuffer = fs.readFileSync(dbPath);
    zip.file('sids_trading_journal.db', dbBuffer);

    // 2. Read all screenshots
    const screenshotFiles = fs.existsSync(screenshotsDir) ? fs.readdirSync(screenshotsDir) : [];
    const screenshotsFolder = zip.folder('screenshots');
    
    if (screenshotsFolder) {
      for (const file of screenshotFiles) {
        const fullFilePath = path.join(screenshotsDir, file);
        if (fs.statSync(fullFilePath).isFile()) {
          const fileData = fs.readFileSync(fullFilePath);
          screenshotsFolder.file(file, fileData);
        }
      }
    }

    // 3. Add metadata manifest
    const metadata = {
      appName: "Sid's Trading Journal",
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      screenshotCount: screenshotFiles.length
    };
    zip.file('metadata.json', JSON.stringify(metadata, null, 2));

    // 4. Generate zip content and write to target path
    const content = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    fs.writeFileSync(targetZipPath, content);

    return {
      success: true,
      path: targetZipPath,
      size: content.length
    };
  }

  static async importBackup(sourceZipPath: string): Promise<{ success: boolean; message: string }> {
    if (!fs.existsSync(sourceZipPath)) {
      throw new Error(`Backup file not found: ${sourceZipPath}`);
    }

    const zipData = fs.readFileSync(sourceZipPath);
    const zip = await JSZip.loadAsync(zipData);

    const metaFile = zip.file('metadata.json');
    if (!metaFile) {
      throw new Error('Invalid backup file: metadata.json missing.');
    }

    const metaContent = await metaFile.async('string');
    const metadata = JSON.parse(metaContent);

    // Close active DB before replacing
    closeDatabase();

    const dbPath = getDatabasePath();
    const dbFileInZip = zip.file('sids_trading_journal.db');
    if (!dbFileInZip) {
      throw new Error('Invalid backup archive: SQLite database missing.');
    }

    const dbBuffer = await dbFileInZip.async('nodebuffer');
    fs.writeFileSync(dbPath, dbBuffer);

    // Restore screenshots
    const screenshotsDir = ScreenshotManager.getStorageDirectory();
    const screenshotEntries = zip.folder('screenshots');
    if (screenshotEntries) {
      for (const relativePath of Object.keys(zip.files)) {
        if (relativePath.startsWith('screenshots/') && !relativePath.endsWith('/')) {
          const fileName = path.basename(relativePath);
          const fileData = await zip.file(relativePath)!.async('nodebuffer');
          fs.writeFileSync(path.join(screenshotsDir, fileName), fileData);
        }
      }
    }

    // Reopen DB to verify integrity
    getDatabase();

    return {
      success: true,
      message: `Backup imported successfully. Restored database and ${metadata.screenshotCount || 0} screenshots.`
    };
  }
}
