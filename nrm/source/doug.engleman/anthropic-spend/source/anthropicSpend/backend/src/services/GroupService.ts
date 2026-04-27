import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { Group, GroupsConfig, GroupError } from '../types/index.js';

const DATA_DIR = path.join(__dirname, '../../data');
const CONFIG_PATH = path.join(DATA_DIR, 'groups.json');

function readConfig(): GroupsConfig {
  if (!fs.existsSync(CONFIG_PATH)) {
    const empty: GroupsConfig = { groups: [], keyAssignments: {} };
    writeConfig(empty);
    return empty;
  }
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) as GroupsConfig;
  } catch {
    return { groups: [], keyAssignments: {} };
  }
}

function writeConfig(config: GroupsConfig): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf8');
}

export const GroupService = {
  listGroups(): Group[] {
    return readConfig().groups;
  },

  createGroup(name: string): Group {
    const trimmed = name.trim();
    if (!trimmed) throw new GroupError('Group name cannot be empty', 'INVALID_GROUP_NAME');
    const config = readConfig();
    if (config.groups.some(g => g.name.toLowerCase() === trimmed.toLowerCase())) {
      throw new GroupError(`Group "${trimmed}" already exists`, 'DUPLICATE_GROUP_NAME');
    }
    const group: Group = { id: uuidv4(), name: trimmed, createdAt: new Date().toISOString() };
    config.groups.push(group);
    writeConfig(config);
    return group;
  },

  renameGroup(id: string, name: string): Group {
    const trimmed = name.trim();
    if (!trimmed) throw new GroupError('Group name cannot be empty', 'INVALID_GROUP_NAME');
    const config = readConfig();
    const group = config.groups.find(g => g.id === id);
    if (!group) throw new GroupError(`Group "${id}" not found`, 'GROUP_NOT_FOUND');
    if (config.groups.some(g => g.id !== id && g.name.toLowerCase() === trimmed.toLowerCase())) {
      throw new GroupError(`Group "${trimmed}" already exists`, 'DUPLICATE_GROUP_NAME');
    }
    group.name = trimmed;
    writeConfig(config);
    return group;
  },

  deleteGroup(id: string): void {
    const config = readConfig();
    const idx = config.groups.findIndex(g => g.id === id);
    if (idx === -1) throw new GroupError(`Group "${id}" not found`, 'GROUP_NOT_FOUND');
    config.groups.splice(idx, 1);
    // Reassign all keys in deleted group to null (Ungrouped)
    for (const keyId of Object.keys(config.keyAssignments)) {
      if (config.keyAssignments[keyId] === id) {
        config.keyAssignments[keyId] = null;
      }
    }
    writeConfig(config);
  },

  assignKey(keyId: string, groupId: string | null): void {
    if (groupId !== null) {
      const config = readConfig();
      if (!config.groups.some(g => g.id === groupId)) {
        throw new GroupError(`Group "${groupId}" not found`, 'GROUP_NOT_FOUND');
      }
    }
    const config = readConfig();
    config.keyAssignments[keyId] = groupId;
    writeConfig(config);
  },

  getAssignment(keyId: string): string | null {
    return readConfig().keyAssignments[keyId] ?? null;
  },
};
