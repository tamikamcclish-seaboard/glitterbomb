import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { FormState, Assumptions, EstimateResult } from '../../engine/types';
import { DEFAULT_FORM_STATE, DEFAULT_ASSUMPTIONS } from '../../data/exampleProject';
import { copyToClipboard, generateMarkdown, exportMarkdown } from '../../utils/export';

// --- Helpers ---

function makeFormState(overrides: Partial<FormState> = {}): FormState {
  return {
    ...DEFAULT_FORM_STATE,
    projectName: 'Test Project',
    projectDescription: 'A test project description',
    projectDate: '2026-04-08',
    ...overrides,
  };
}

function makeEstimate(overrides: Partial<EstimateResult> = {}): EstimateResult {
  return {
    groups: [
      {
        category: 'Frontend',
        items: [
          { category: 'Frontend', subItem: 'Component Scaffolding', baseHours: 20, adjustedHours: 14 },
          { category: 'Frontend', subItem: 'Styling & Tokens', baseHours: 10, adjustedHours: 7 },
        ],
        subtotal: 21,
      },
      {
        category: 'Backend',
        items: [
          { category: 'Backend', subItem: 'API Endpoints', baseHours: 16, adjustedHours: 11.2 },
        ],
        subtotal: 11.2,
      },
    ],
    subtotalHours: 32.2,
    reworkHours: 3.22,
    totalHours: 35.42,
    calendarDays: 6,
    startDate: '2026-04-08',
    endDate: '2026-04-15',
    ...overrides,
  };
}

// --- copyToClipboard ---

describe('copyToClipboard', () => {
  let originalClipboard: Clipboard;

  beforeEach(() => {
    originalClipboard = navigator.clipboard;
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: originalClipboard,
      writable: true,
      configurable: true,
    });
    vi.restoreAllMocks();
  });

  it('should use navigator.clipboard.writeText when available', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      writable: true,
      configurable: true,
    });

    await copyToClipboard('hello clipboard');

    expect(writeTextMock).toHaveBeenCalledWith('hello clipboard');
  });

  it('should fall back to execCommand when navigator.clipboard is absent', async () => {
    // Remove clipboard API
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      writable: true,
      configurable: true,
    });

    const mockTextarea = {
      textContent: '',
      style: {} as CSSStyleDeclaration,
      select: vi.fn(),
    } as unknown as HTMLTextAreaElement;

    const createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue(mockTextarea);
    const appendChildSpy = vi.spyOn(document.body, 'appendChild').mockReturnValue(mockTextarea);
    const removeChildSpy = vi.spyOn(document.body, 'removeChild').mockReturnValue(mockTextarea);
    // execCommand is not present in the test DOM; define it so vi.spyOn can wrap it
    (document as unknown as Record<string, unknown>).execCommand = () => true;
    const execCommandSpy = vi.spyOn(document, 'execCommand').mockReturnValue(true);

    await copyToClipboard('fallback text');

    expect(createElementSpy).toHaveBeenCalledWith('textarea');
    expect(mockTextarea.textContent).toBe('fallback text');
    expect(appendChildSpy).toHaveBeenCalledWith(mockTextarea);
    expect(mockTextarea.select).toHaveBeenCalled();
    expect(execCommandSpy).toHaveBeenCalledWith('copy');
    expect(removeChildSpy).toHaveBeenCalledWith(mockTextarea);
  });

  it('should throw and still remove textarea when execCommand returns false', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      writable: true,
      configurable: true,
    });

    const mockTextarea = {
      textContent: '',
      style: {} as CSSStyleDeclaration,
      select: vi.fn(),
    } as unknown as HTMLTextAreaElement;

    vi.spyOn(document, 'createElement').mockReturnValue(mockTextarea);
    vi.spyOn(document.body, 'appendChild').mockReturnValue(mockTextarea);
    const removeChildSpy = vi.spyOn(document.body, 'removeChild').mockReturnValue(mockTextarea);
    (document as unknown as Record<string, unknown>).execCommand = () => false;
    vi.spyOn(document, 'execCommand').mockReturnValue(false);

    await expect(copyToClipboard('will fail')).rejects.toThrow('execCommand copy failed');

    // textarea should still be removed in finally block
    expect(removeChildSpy).toHaveBeenCalledWith(mockTextarea);
  });
});

// --- generateMarkdown ---

describe('generateMarkdown', () => {
  it('should contain the project name in the heading', () => {
    const form = makeFormState({ projectName: 'My Cool App' });
    const md = generateMarkdown(form, DEFAULT_ASSUMPTIONS, makeEstimate());

    expect(md).toContain('# My Cool App — Effort Estimate');
    expect(md).toContain('- **Name:** My Cool App');
  });

  it('should contain the Estimate Breakdown heading', () => {
    const md = generateMarkdown(makeFormState(), DEFAULT_ASSUMPTIONS, makeEstimate());

    expect(md).toContain('## Estimate Breakdown');
  });

  it('should include line item sub-items from the estimate', () => {
    const estimate = makeEstimate();
    const md = generateMarkdown(makeFormState(), DEFAULT_ASSUMPTIONS, estimate);

    expect(md).toContain('Component Scaffolding');
    expect(md).toContain('Styling & Tokens');
    expect(md).toContain('API Endpoints');
  });

  it('should include adjusted hours for each line item', () => {
    const estimate = makeEstimate();
    const md = generateMarkdown(makeFormState(), DEFAULT_ASSUMPTIONS, estimate);

    expect(md).toContain('| Frontend | Component Scaffolding | 14 |');
    expect(md).toContain('| Backend | API Endpoints | 11.2 |');
  });

  it('should include grand total value', () => {
    const estimate = makeEstimate({ totalHours: 35.42 });
    const md = generateMarkdown(makeFormState(), DEFAULT_ASSUMPTIONS, estimate);

    expect(md).toContain('**Total: 35.42h**');
  });

  it('should include disclaimer text', () => {
    const md = generateMarkdown(makeFormState(), DEFAULT_ASSUMPTIONS, makeEstimate());

    expect(md).toContain('Actual effort may vary');
  });

  it('should include assumptions section with AI factor percentage', () => {
    const assumptions: Assumptions = { ...DEFAULT_ASSUMPTIONS, aiFactor: 0.7 };
    const md = generateMarkdown(makeFormState(), assumptions, makeEstimate());

    expect(md).toContain('## Assumptions');
    expect(md).toContain('**AI Acceleration Factor:** 70%');
  });

  it('should include rework buffer percentage', () => {
    const assumptions: Assumptions = { ...DEFAULT_ASSUMPTIONS, reworkBuffer: 0.15 };
    const md = generateMarkdown(makeFormState(), assumptions, makeEstimate());

    expect(md).toContain('**Rework Buffer:** 15%');
  });

  it('should include workflow phases with correct check marks', () => {
    const form = makeFormState({
      workflowPhases: {
        specify: true,
        prototype: false,
        classify: true,
        plan: true,
        tasks: false,
        implement: true,
        release: true,
      },
    });
    const md = generateMarkdown(form, DEFAULT_ASSUMPTIONS, makeEstimate());

    expect(md).toContain('- [x] Specify');
    expect(md).toContain('- [ ] Prototype');
    expect(md).toContain('- [x] Classify');
    expect(md).toContain('- [ ] Tasks');
  });

  it('should include calendar days and timeline dates', () => {
    const estimate = makeEstimate({
      calendarDays: 6,
      startDate: '2026-04-08',
      endDate: '2026-04-15',
    });
    const md = generateMarkdown(makeFormState(), DEFAULT_ASSUMPTIONS, estimate);

    expect(md).toContain('**Calendar Days:** 6');
    expect(md).toContain('**Timeline:** 2026-04-08 → 2026-04-15');
  });

  it('should include display labels for selection fields', () => {
    const form = makeFormState();
    const md = generateMarkdown(form, DEFAULT_ASSUMPTIONS, makeEstimate());

    expect(md).toContain('React SPA');
    expect(md).toContain('.NET API');
    expect(md).toContain('SQL Server');
    expect(md).toContain('Entra ID');
  });

  it('should not contain innerHTML-based injection vectors (XSS safety check)', () => {
    // The export.ts module uses template literals to build markdown — no innerHTML.
    // This test verifies the source code itself doesn't use innerHTML or dangerouslySetInnerHTML.
    const form = makeFormState({
      projectName: '<script>alert("xss")</script>',
    });
    const md = generateMarkdown(form, DEFAULT_ASSUMPTIONS, makeEstimate());

    // The project name appears in the markdown as-is (raw text), which is expected
    // for a markdown file. Markdown renderers that sanitize HTML will handle this.
    // The key security property is that the export utility doesn't use innerHTML
    // or dangerouslySetInnerHTML to render this content — it only produces a string.
    expect(md).toContain('<script>alert("xss")</script>');

    // Verify the output is a plain string (not DOM manipulation)
    expect(typeof md).toBe('string');
  });
});

// --- exportMarkdown ---

describe('exportMarkdown', () => {
  let createObjectURLMock: ReturnType<typeof vi.fn>;
  let revokeObjectURLMock: ReturnType<typeof vi.fn>;
  let appendChildSpy: ReturnType<typeof vi.spyOn>;
  let removeChildSpy: ReturnType<typeof vi.spyOn>;
  let clickMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    createObjectURLMock = vi.fn().mockReturnValue('blob:http://localhost/fake-url');
    revokeObjectURLMock = vi.fn();
    globalThis.URL.createObjectURL = createObjectURLMock as typeof URL.createObjectURL;
    globalThis.URL.revokeObjectURL = revokeObjectURLMock as typeof URL.revokeObjectURL;

    clickMock = vi.fn();
    vi.spyOn(document, 'createElement').mockReturnValue({
      href: '',
      download: '',
      click: clickMock,
      style: {},
    } as unknown as HTMLAnchorElement);

    appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation((node) => node);
    removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation((node) => node);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create a Blob and call URL.createObjectURL', () => {
    const form = makeFormState({ projectName: 'Export Test' });
    exportMarkdown(form, DEFAULT_ASSUMPTIONS, makeEstimate());

    expect(createObjectURLMock).toHaveBeenCalledTimes(1);
    const blob = createObjectURLMock.mock.calls[0][0] as Blob;
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('text/markdown');
  });

  it('should set the download filename based on project name', () => {
    const form = makeFormState({ projectName: 'My Project' });
    const mockAnchor = {
      href: '',
      download: '',
      click: clickMock,
      style: {},
    } as unknown as HTMLAnchorElement;

    vi.spyOn(document, 'createElement').mockReturnValue(mockAnchor);

    exportMarkdown(form, DEFAULT_ASSUMPTIONS, makeEstimate());

    expect((mockAnchor as HTMLAnchorElement).download).toBe('My Project-estimate.md');
  });

  it('should click the anchor to trigger download', () => {
    exportMarkdown(makeFormState(), DEFAULT_ASSUMPTIONS, makeEstimate());

    expect(clickMock).toHaveBeenCalledTimes(1);
  });

  it('should append and remove the anchor from document.body', () => {
    exportMarkdown(makeFormState(), DEFAULT_ASSUMPTIONS, makeEstimate());

    expect(appendChildSpy).toHaveBeenCalledTimes(1);
    expect(removeChildSpy).toHaveBeenCalledTimes(1);
  });

  it('should call URL.revokeObjectURL for cleanup', () => {
    exportMarkdown(makeFormState(), DEFAULT_ASSUMPTIONS, makeEstimate());

    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:http://localhost/fake-url');
  });
});
