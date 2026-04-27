import type { LinkerData, TreeNode } from '../../shared/types';

function makeGroup(
  id: string,
  name: string,
  children: TreeNode[],
  expanded = true,
): TreeNode {
  const now = new Date().toISOString();
  return { id, type: 'group', name, expanded, children, createdAt: now, updatedAt: now };
}

function makeLink(
  id: string,
  name: string,
  linkType: 'web' | 'local' | 'onedrive',
  url: string,
  tags?: string,
  notes?: string,
): TreeNode {
  const now = new Date().toISOString();
  return { id, type: 'link', name, linkType, url, tags, notes, createdAt: now, updatedAt: now };
}

export function createSeedData(): LinkerData {
  return {
    version: 1,
    lastModified: new Date().toISOString(),
    tree: [
      makeGroup('a0000001-0000-0000-0000-000000000001', 'Work', [
        makeGroup('a0000001-0000-0000-0000-000000000002', 'Current Projects', [
          makeLink(
            'a0000001-0000-0000-0000-000000000003',
            'Project Plan',
            'web',
            'https://myorg.sharepoint.com/:w:/r/sites/projects/project-plan.docx',
            'project, planning',
            'Main project plan document',
          ),
          makeLink(
            'a0000001-0000-0000-0000-000000000004',
            'Sprint Board',
            'web',
            'https://dev.azure.com/org/project/_boards',
            'agile, tracking',
          ),
        ]),
        makeGroup('a0000001-0000-0000-0000-000000000005', 'Reference', [
          makeLink(
            'a0000001-0000-0000-0000-000000000006',
            'Company Wiki',
            'web',
            'https://wiki.example.com',
            'documentation',
          ),
        ]),
      ]),
      makeGroup('a0000001-0000-0000-0000-000000000010', 'Personal', [
        makeGroup('a0000001-0000-0000-0000-000000000011', 'Learning', [
          makeLink(
            'a0000001-0000-0000-0000-000000000012',
            'TypeScript Handbook',
            'web',
            'https://www.typescriptlang.org/docs/handbook/',
            'typescript, learning',
            'Good reference for generics and utility types',
          ),
          makeLink(
            'a0000001-0000-0000-0000-000000000013',
            'React Docs',
            'web',
            'https://react.dev',
            'react, learning',
          ),
        ]),
        makeLink(
          'a0000001-0000-0000-0000-000000000014',
          'Personal Budget',
          'onedrive',
          'https://myorg-my.sharepoint.com/:x:/r/personal/budget.xlsx',
          'finance, personal',
        ),
      ]),
      makeGroup('a0000001-0000-0000-0000-000000000020', 'Quick Links', [
        makeLink(
          'a0000001-0000-0000-0000-000000000021',
          'Google',
          'web',
          'https://www.google.com',
        ),
        makeLink(
          'a0000001-0000-0000-0000-000000000022',
          'ChatGPT',
          'web',
          'https://chat.openai.com',
        ),
      ]),
    ],
  };
}
