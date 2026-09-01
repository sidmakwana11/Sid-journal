import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { app } from 'electron';
import { ScreenshotRepository, TradeScreenshot } from '../database/repositories/screenshot-repo';

const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

export class ScreenshotManager {
  static getStorageDirectory(): string {
    let baseDir: string;
    try {
      if (app && typeof app.getPath === 'function') {
        baseDir = app.getPath('userData');
      } else {
        baseDir = path.join(process.cwd(), '.data');
      }
    } catch {
      baseDir = path.join(process.cwd(), '.data');
    }

    const screenshotsDir = path.join(baseDir, 'screenshots');
    if (!fs.existsSync(screenshotsDir)) {
      fs.mkdirSync(screenshotsDir, { recursive: true });
    }
    return screenshotsDir;
  }

  static getScreenshotsData(tradeId: string): (TradeScreenshot & { dataUrl: string })[] {
    const records = ScreenshotRepository.getAllScreenshots(tradeId);
    const storageDir = this.getStorageDirectory();
    const results: (TradeScreenshot & { dataUrl: string })[] = [];

    for (const record of records) {
      const fullPath = path.join(storageDir, record.filename);
      if (fs.existsSync(fullPath)) {
        try {
          const buffer = fs.readFileSync(fullPath);
          const base64 = buffer.toString('base64');
          const dataUrl = `data:${record.mime_type};base64,${base64}`;
          results.push({
            ...record,
            dataUrl
          });
        } catch (e) {
          console.error(`Error reading screenshot file ${record.filename}:`, e);
        }
      }
    }

    return results;
  }

  static getScreenshotData(tradeId: string, timeframeTag?: string): (TradeScreenshot & { dataUrl: string }) | null {
    const record = ScreenshotRepository.getScreenshot(tradeId, timeframeTag);
    if (!record) return null;

    const fullPath = path.join(this.getStorageDirectory(), record.filename);
    if (!fs.existsSync(fullPath)) return null;

    try {
      const buffer = fs.readFileSync(fullPath);
      const base64 = buffer.toString('base64');
      const dataUrl = `data:${record.mime_type};base64,${base64}`;
      return {
        ...record,
        dataUrl
      };
    } catch (e) {
      console.error('Error reading screenshot file:', e);
      return null;
    }
  }

  static async saveScreenshot(
    tradeId: string, 
    fileBuffer: Buffer, 
    originalFilename: string, 
    mimeType: string,
    timeframeTag: string = 'entry',
    caption?: string
  ): Promise<TradeScreenshot> {
    // 1. Validation
    if (!ALLOWED_MIME_TYPES.includes(mimeType.toLowerCase())) {
      throw new Error(`Invalid file type: ${mimeType}. Allowed types: PNG, JPEG, WEBP.`);
    }

    if (fileBuffer.length > MAX_FILE_SIZE) {
      throw new Error(`File size exceeds limit (size: ${(fileBuffer.length / (1024 * 1024)).toFixed(1)}MB).`);
    }

    const storageDir = this.getStorageDirectory();

    // 2. If designated unique slot ('htf', 'entry', 'outcome'), clean up previous file from disk
    if (['htf', 'entry', 'outcome'].includes(timeframeTag)) {
      const existing = ScreenshotRepository.getScreenshot(tradeId, timeframeTag);
      if (existing) {
        const oldPath = path.join(storageDir, existing.filename);
        if (fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch (e) {
            console.warn('Could not remove old screenshot file:', e);
          }
        }
      }
    }

    // 3. Generate safe unique filename
    const ext = path.extname(originalFilename).toLowerCase() || (mimeType.includes('png') ? '.png' : '.jpg');
    const safeHash = crypto.randomBytes(6).toString('hex');
    const safeFilename = `trade_${tradeId.replace(/[^a-zA-Z0-9_-]/g, '_')}_${timeframeTag}_${Date.now()}_${safeHash}${ext}`;
    const destinationPath = path.join(storageDir, safeFilename);

    // 4. Write file safely to disk
    fs.writeFileSync(destinationPath, fileBuffer);

    // 5. Update Database Record
    return ScreenshotRepository.saveScreenshot(
      tradeId,
      safeFilename,
      path.relative(path.dirname(storageDir), destinationPath),
      fileBuffer.length,
      mimeType,
      timeframeTag,
      caption
    );
  }

  static async deleteScreenshotById(screenshotId: string): Promise<boolean> {
    const existing = ScreenshotRepository.getScreenshotById(screenshotId);
    if (existing) {
      const filePath = path.join(this.getStorageDirectory(), existing.filename);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {
          console.warn('Could not delete screenshot file from disk:', e);
        }
      }
    }
    return ScreenshotRepository.deleteScreenshotById(screenshotId);
  }

  static async deleteScreenshot(tradeId: string): Promise<boolean> {
    const all = ScreenshotRepository.getAllScreenshots(tradeId);
    const storageDir = this.getStorageDirectory();

    for (const record of all) {
      const filePath = path.join(storageDir, record.filename);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {
          console.warn('Could not delete screenshot file from disk:', e);
        }
      }
    }

    return ScreenshotRepository.deleteScreenshot(tradeId);
  }
}
