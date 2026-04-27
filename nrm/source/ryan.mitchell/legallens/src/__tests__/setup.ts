/**
 * Jest setup file - global mocks for Office.js
 */

// Mock Office.js globals
(global as any).Office = {
  onReady: jest.fn().mockResolvedValue({ host: 'Word', platform: 'PC' }),
  context: {
    document: {},
  },
};

(global as any).Word = {
  run: jest.fn().mockImplementation(async (callback: any) => {
    // Provide a minimal mock context
    const mockContext = {
      document: {
        body: {
          getRange: jest.fn().mockReturnValue({
            load: jest.fn(),
            text: '',
          }),
          search: jest.fn().mockReturnValue({
            load: jest.fn(),
            items: [],
          }),
          contentControls: {
            load: jest.fn(),
            items: [],
          },
          insertOoxml: jest.fn(),
        },
        getSelection: jest.fn().mockReturnValue({
          load: jest.fn(),
          text: '',
        }),
      },
      sync: jest.fn().mockResolvedValue(undefined),
    };
    return callback(mockContext);
  }),
};
