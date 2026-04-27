// Verifies: SPEC.md F21 — timezone selection persisted in UI state
// Verifies: SPEC.md F24 — date range preset selection
// Verifies: SPEC.md F25 — top-N count filter

import { describe, it, expect, beforeEach } from 'vitest';
import { useUiStore } from '../store/uiStore';

const fixedDateRange = { start: '2025-03-01', end: '2025-03-31', preset: '30d' as const };

beforeEach(() => {
  useUiStore.setState({
    activeTab: 'overview',
    timezone: 'America/Chicago',
    dateRange: fixedDateRange,
    selectedKeys: [],
    selectedGroup: null,
    topNCount: 10,
  });
});

describe('uiStore', () => {
  // ── initial state ───────────────────────────────────────────────────────────

  it('has correct initial state', () => {
    const state = useUiStore.getState();
    expect(state.activeTab).toBe('overview');
    expect(state.timezone).toBe('America/Chicago');
    expect(state.topNCount).toBe(10);
    expect(state.selectedKeys).toEqual([]);
    expect(state.selectedGroup).toBeNull();
  });

  // ── setActiveTab() ──────────────────────────────────────────────────────────

  it('setActiveTab("by-key") updates activeTab', () => {
    // Act
    useUiStore.getState().setActiveTab('by-key');
    // Assert
    expect(useUiStore.getState().activeTab).toBe('by-key');
  });

  it('setActiveTab("groups") updates activeTab', () => {
    useUiStore.getState().setActiveTab('groups');
    expect(useUiStore.getState().activeTab).toBe('groups');
  });

  it('setActiveTab("key-management") updates activeTab', () => {
    useUiStore.getState().setActiveTab('key-management');
    expect(useUiStore.getState().activeTab).toBe('key-management');
  });

  // ── setTimezone() ───────────────────────────────────────────────────────────

  it('setTimezone("UTC") updates timezone', () => {
    // Act
    useUiStore.getState().setTimezone('UTC');
    // Assert
    expect(useUiStore.getState().timezone).toBe('UTC');
  });

  it('setTimezone("America/Chicago") keeps timezone unchanged when already set', () => {
    useUiStore.getState().setTimezone('America/Chicago');
    expect(useUiStore.getState().timezone).toBe('America/Chicago');
  });

  // ── setDateRange() ──────────────────────────────────────────────────────────

  it('setDateRange updates dateRange', () => {
    // Arrange
    const range = { start: '2025-01-01', end: '2025-01-31', preset: '30d' as const };
    // Act
    useUiStore.getState().setDateRange(range);
    // Assert
    expect(useUiStore.getState().dateRange).toEqual(range);
  });

  it('setDateRange with custom preset stores preset correctly', () => {
    const range = { start: '2025-01-15', end: '2025-02-15', preset: 'custom' as const };
    useUiStore.getState().setDateRange(range);
    expect(useUiStore.getState().dateRange.preset).toBe('custom');
    expect(useUiStore.getState().dateRange.start).toBe('2025-01-15');
  });

  // ── setSelectedKeys() ───────────────────────────────────────────────────────

  it('setSelectedKeys(["key1", "key2"]) updates selectedKeys', () => {
    // Act
    useUiStore.getState().setSelectedKeys(['key1', 'key2']);
    // Assert
    expect(useUiStore.getState().selectedKeys).toEqual(['key1', 'key2']);
  });

  it('setSelectedKeys([]) clears selectedKeys', () => {
    useUiStore.setState({ selectedKeys: ['key1'] });
    useUiStore.getState().setSelectedKeys([]);
    expect(useUiStore.getState().selectedKeys).toEqual([]);
  });

  // ── setSelectedGroup() ──────────────────────────────────────────────────────

  it('setSelectedGroup("group-id") updates selectedGroup', () => {
    // Act
    useUiStore.getState().setSelectedGroup('group-id');
    // Assert
    expect(useUiStore.getState().selectedGroup).toBe('group-id');
  });

  it('setSelectedGroup(null) clears selectedGroup', () => {
    useUiStore.setState({ selectedGroup: 'some-group' });
    useUiStore.getState().setSelectedGroup(null);
    expect(useUiStore.getState().selectedGroup).toBeNull();
  });

  // ── setTopNCount() ──────────────────────────────────────────────────────────

  it('setTopNCount(5) updates topNCount', () => {
    // Act
    useUiStore.getState().setTopNCount(5);
    // Assert
    expect(useUiStore.getState().topNCount).toBe(5);
  });

  it('setTopNCount(20) updates topNCount to 20', () => {
    useUiStore.getState().setTopNCount(20);
    expect(useUiStore.getState().topNCount).toBe(20);
  });
});
