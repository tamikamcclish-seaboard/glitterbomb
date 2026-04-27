import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { DataService } from '../services/data-service';
import { createSeedData } from '../data/seed-data';
import type { LinkerData } from '../../shared/types';

describe('DataService', () => {
  let tmpDir: string;
  let filePath: string;
  let service: DataService;

  beforeEach(async () => {
    tmpDir = path.join(os.tmpdir(), `linker-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    await fs.mkdir(tmpDir, { recursive: true });
    filePath = path.join(tmpDir, 'linker-data.json');
    service = new DataService(filePath);
  });

  afterEach(async () => {
    service.stopWatching();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  describe('load', () => {
    it('should return seed data when file does not exist', async () => {
      const data = await service.load();
      expect(data.version).toBe(1);
      expect(data.tree).toBeDefined();
      expect(data.tree.length).toBeGreaterThan(0);
    });

    it('should create JSON file with seed data when file missing', async () => {
      await service.load();
      const exists = await fs.access(filePath).then(() => true).catch(() => false);
      expect(exists).toBe(true);
    });

    it('should return saved data when file exists', async () => {
      const testData: LinkerData = {
        version: 1,
        lastModified: new Date().toISOString(),
        tree: [{
          id: 'test-1',
          type: 'group',
          name: 'Test Group',
          children: [],
          expanded: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }],
      };
      await fs.writeFile(filePath, JSON.stringify(testData, null, 2), 'utf-8');
      const loaded = await service.load();
      expect(loaded.tree.length).toBe(1);
      expect(loaded.tree[0].name).toBe('Test Group');
    });
  });

  describe('save', () => {
    it('should write valid JSON to file', async () => {
      const data = createSeedData();
      await service.save(data);
      const raw = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      expect(parsed.version).toBe(1);
      expect(parsed.tree.length).toBeGreaterThan(0);
    });

    it('should update lastModified on save', async () => {
      const data = createSeedData();
      const before = data.lastModified;
      await service.save(data);
      const raw = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(raw) as LinkerData;
      expect(parsed.lastModified).not.toBe(before);
    });

    it('should use atomic write (no corrupted file on successful save)', async () => {
      const data = createSeedData();
      await service.save(data);
      const raw = await fs.readFile(filePath, 'utf-8');
      // Should be valid JSON (atomic write prevents partial writes)
      expect(() => JSON.parse(raw)).not.toThrow();
    });

    it('should create directory if it does not exist', async () => {
      const deepPath = path.join(tmpDir, 'sub', 'dir', 'linker-data.json');
      const deepService = new DataService(deepPath);
      await deepService.save(createSeedData());
      const exists = await fs.access(deepPath).then(() => true).catch(() => false);
      expect(exists).toBe(true);
    });
  });

  describe('getFilePath / setFilePath', () => {
    it('should return the configured file path', () => {
      expect(service.getFilePath()).toBe(filePath);
    });

    it('should update the file path', () => {
      const newPath = path.join(tmpDir, 'new-data.json');
      service.setFilePath(newPath);
      expect(service.getFilePath()).toBe(newPath);
    });
  });
});

describe('createSeedData', () => {
  it('should return valid LinkerData', () => {
    const data = createSeedData();
    expect(data.version).toBe(1);
    expect(data.lastModified).toBeDefined();
    expect(Array.isArray(data.tree)).toBe(true);
  });

  it('should contain Work, Personal, and Quick Links groups', () => {
    const data = createSeedData();
    const names = data.tree.map((n) => n.name);
    expect(names).toContain('Work');
    expect(names).toContain('Personal');
    expect(names).toContain('Quick Links');
  });

  it('should have nested groups (Current Projects under Work)', () => {
    const data = createSeedData();
    const work = data.tree.find((n) => n.name === 'Work');
    expect(work?.children?.some((c) => c.name === 'Current Projects')).toBe(true);
  });

  it('should have links with URLs', () => {
    const data = createSeedData();
    const work = data.tree.find((n) => n.name === 'Work');
    const currentProjects = work?.children?.find((c) => c.name === 'Current Projects');
    const projectPlan = currentProjects?.children?.find((c) => c.name === 'Project Plan');
    expect(projectPlan?.url).toContain('sharepoint.com');
    expect(projectPlan?.linkType).toBe('web');
  });

  it('should have tags on some links', () => {
    const data = createSeedData();
    const work = data.tree.find((n) => n.name === 'Work');
    const currentProjects = work?.children?.find((c) => c.name === 'Current Projects');
    const projectPlan = currentProjects?.children?.find((c) => c.name === 'Project Plan');
    expect(projectPlan?.tags).toContain('project');
  });

  it('should have all node IDs unique', () => {
    const data = createSeedData();
    const ids = new Set<string>();
    function collectIds(nodes: typeof data.tree) {
      for (const node of nodes) {
        ids.add(node.id);
        if (node.children) collectIds(node.children);
      }
    }
    collectIds(data.tree);
    let count = 0;
    function countNodes(nodes: typeof data.tree) {
      for (const node of nodes) {
        count++;
        if (node.children) countNodes(node.children);
      }
    }
    countNodes(data.tree);
    expect(ids.size).toBe(count);
  });
});
