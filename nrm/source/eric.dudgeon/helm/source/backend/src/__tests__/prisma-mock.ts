import { vi } from 'vitest';

// Create a deep mock of PrismaClient methods
function createMockPrismaModel() {
  return {
    findMany: vi.fn().mockResolvedValue([]),
    findUnique: vi.fn().mockResolvedValue(null),
    findFirst: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
    createMany: vi.fn().mockResolvedValue({ count: 0 }),
    update: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
    delete: vi.fn().mockResolvedValue({}),
    count: vi.fn().mockResolvedValue(0),
    aggregate: vi.fn().mockResolvedValue({}),
    groupBy: vi.fn().mockResolvedValue([]),
    upsert: vi.fn().mockImplementation(({ create }: any) => Promise.resolve({ id: 1, ...create })),
    updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
  };
}

export const mockPrisma = new Proxy({} as Record<string, any>, {
  get(target, prop: string) {
    if (prop === '$transaction') {
      return vi.fn().mockImplementation(async (fn: any) => {
        if (typeof fn === 'function') {
          return fn(mockPrisma);
        }
        return Promise.all(fn);
      });
    }
    if (prop === '$connect' || prop === '$disconnect') {
      return vi.fn().mockResolvedValue(undefined);
    }
    if (prop.startsWith('$') || prop === 'then') {
      return undefined;
    }
    if (!target[prop]) {
      target[prop] = createMockPrismaModel();
    }
    return target[prop];
  },
});

// Mock the @prisma/client module
vi.mock('@prisma/client', () => {
  // Use a regular function (not arrow) so it can be called with `new`
  function MockPrismaClient() {
    return mockPrisma;
  }

  return {
    PrismaClient: MockPrismaClient,
    Prisma: {
      Decimal: class MockDecimal {
        private value: string;
        constructor(val: string | number) {
          this.value = String(val);
        }
        toString() {
          return this.value;
        }
        toNumber() {
          return Number(this.value);
        }
      },
    },
  };
});
